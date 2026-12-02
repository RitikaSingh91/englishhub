import { NextResponse } from 'next/server';
import { OrderStatus, PaymentGateway, PaymentStatus } from '@prisma/client';
import { getPrisma, isDatabaseConfigured } from '@/lib/db/prisma';
import { getPublishedProductsForCheckout } from '@/lib/products/catalog';
import { generateOrderNumber } from '@/lib/orders/fulfillment';
import { generateOpaqueToken, hashToken } from '@/lib/orders/tokens';
import {
  getRazorpayClient,
  getRazorpayPublicKeyId,
  isRazorpayTestMode,
} from '@/lib/razorpay/server';
import {
  validateAndResolveCheckoutItems,
  validateCustomerDetails,
} from '@/lib/validation/order';

function getSafeErrorMessage(error: unknown): string {
  let message = error instanceof Error ? error.message : 'Unknown error';
  const secretNames = [
    'DATABASE_URL',
    'DIRECT_URL',
    'RAZORPAY_KEY_SECRET',
    'RAZORPAY_WEBHOOK_SECRET',
    'AUTH_SECRET',
    'DOWNLOAD_TOKEN_SECRET',
  ];

  for (const name of secretNames) {
    const secret = process.env[name];
    if (secret) message = message.split(secret).join('[redacted]');
  }

  return message.replace(
    /postgres(?:ql)?:\/\/[^\s"'<>]+/gi,
    '[database URL redacted]'
  );
}

export async function POST(request: Request) {
  try {
    const keyId = getRazorpayPublicKeyId();
    const missingConfiguration = [
      ...(!isDatabaseConfigured() ? ['DATABASE_URL'] : []),
      ...(!keyId ? ['RAZORPAY_KEY_ID'] : []),
      ...(!process.env.RAZORPAY_KEY_SECRET?.trim()
        ? ['RAZORPAY_KEY_SECRET']
        : []),
    ];
    if (missingConfiguration.length || !isRazorpayTestMode()) {
      return NextResponse.json(
        {
          error: missingConfiguration.length
            ? `Checkout is not configured. Missing ${missingConfiguration.join(', ')} in the server environment.`
            : 'Razorpay test mode is not configured. Set RAZORPAY_KEY_ID to a test-mode key.',
        },
        { status: 503 }
      );
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json(
        { error: 'Invalid request payload.' },
        { status: 400 }
      );
    }

    const customerCheck = validateCustomerDetails(
      (body as Record<string, unknown>).customer
    );
    if (!customerCheck.valid || !customerCheck.data) {
      return NextResponse.json(
        { error: customerCheck.error || 'Invalid customer details.' },
        { status: 400 }
      );
    }

    const rawItems = (body as Record<string, unknown>).items;
    const requestedSlugs = Array.isArray(rawItems)
      ? rawItems.flatMap((item) => {
        if (!item || typeof item !== 'object') return [];
        const slug = (item as { slug?: unknown }).slug;
        return typeof slug === 'string' ? [slug.trim()] : [];
      })
      : [];
    const databaseProducts = await getPublishedProductsForCheckout(requestedSlugs);
    const itemsCheck = validateAndResolveCheckoutItems(rawItems, databaseProducts);
    if (!itemsCheck.valid || !itemsCheck.resolved) {
      return NextResponse.json(
        { error: itemsCheck.error || 'Invalid cart items.' },
        { status: 400 }
      );
    }

    const resolvedItems = itemsCheck.resolved;
    const customer = customerCheck.data;

    // Authoritative server-side pricing in INR (no shipping fee for digital PDFs).
    const subtotalInr = resolvedItems.reduce(
      (sum, item) => sum + item.product.priceInr * item.quantity,
      0
    );
    const amountPaise = Math.round(subtotalInr * 100);

    if (amountPaise <= 0) {
      return NextResponse.json(
        { error: 'Invalid order total.' },
        { status: 400 }
      );
    }

    const description = resolvedItems
      .map((item) =>
        item.quantity > 1
          ? `${item.product.shortTitle} x${item.quantity}`
          : item.product.shortTitle
      )
      .join(', ')
      .slice(0, 250);

    const razorpay = getRazorpayClient();
    const orderNumber = generateOrderNumber();

    const rzpOrder = await razorpay.orders.create({
      amount: amountPaise,
      currency: 'INR',
      receipt: orderNumber,
      notes: {
        brand: 'EnglishHub',
        customer_email: customer.email,
        products: resolvedItems
          .map((item) => `${item.product.slug}:${item.quantity}`)
          .join(','),
      },
    });

    const claimToken = generateOpaqueToken();
    const claimTokenHash = hashToken(claimToken);
    const prisma = getPrisma();

    await prisma.$transaction(async (tx) => {
      const dbProducts = new Map<string, string>();
      for (const item of resolvedItems) {
        dbProducts.set(item.product.slug, item.product.id);
      }

      const order = await tx.order.create({
        data: {
          orderNumber,
          customerEmail: customer.email,
          customerName: customer.name,
          customerPhone: customer.phone ?? null,
          claimTokenHash,
          subtotal: subtotalInr.toFixed(2),
          discountAmount: '0.00',
          taxAmount: '0.00',
          totalAmount: subtotalInr.toFixed(2),
          currency: 'INR',
          orderStatus: OrderStatus.PENDING,
          paymentStatus: PaymentStatus.PENDING,
        },
      });

      await tx.orderItem.createMany({
        data: resolvedItems.map((item) => ({
          orderId: order.id,
          productId: dbProducts.get(item.product.slug)!,
          productName: item.product.title,
          quantity: item.quantity,
          unitPrice: item.product.priceInr.toFixed(2),
          totalPrice: (item.product.priceInr * item.quantity).toFixed(2),
        })),
      });

      await tx.payment.create({
        data: {
          orderId: order.id,
          paymentGateway: PaymentGateway.RAZORPAY,
          gatewayOrderId: rzpOrder.id,
          amount: subtotalInr.toFixed(2),
          currency: 'INR',
          paymentStatus: PaymentStatus.PENDING,
        },
      });
    });

    return NextResponse.json({
      orderId: rzpOrder.id,
      amount: amountPaise,
      currency: 'INR',
      keyId,
      claimToken,
      description,
      customer,
    });
  } catch (error) {
    const safeMessage = getSafeErrorMessage(error);
    console.error('Checkout creation error:', safeMessage);
    return NextResponse.json(
      {
        error:
          process.env.NODE_ENV === 'development'
            ? `Could not initialize payment: ${safeMessage}`
            : 'Could not initialize payment. Please try again.',
      },
      { status: 500 }
    );
  }
}
