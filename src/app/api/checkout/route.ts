import { NextResponse } from 'next/server';
import {
  OrderStatus,
  PaymentGateway,
  PaymentStatus,
  ProductStatus,
  ProductType,
} from '@prisma/client';
import { getPrisma, isDatabaseConfigured } from '@/lib/db/prisma';
import { getPublishedProductsForCheckout } from '@/lib/products/catalog';
import { areBundleComponentsPublished } from '@/lib/products/lifecycle';
import { getProductPdfMappings } from '@/lib/products/pdf-mapping';
import { isAvailablePriceInr, toPaise } from '@/lib/products/pricing';
import { generateOrderNumber } from '@/lib/orders/fulfillment';
import { generateOpaqueToken, hashToken } from '@/lib/orders/tokens';
import {
  verifyWorkbookPdfAccessible,
  WorkbookPdfNotFoundError,
  WorkbookStorageAccessError,
  WorkbookStorageConfigurationError,
} from '@/lib/storage/workbook-pdfs';
import {
  getRazorpayClient,
  getRazorpayPublicKeyId,
} from '@/lib/razorpay/server';
import {
  validateAndResolveCheckoutItems,
  validateCustomerDetails,
} from '@/lib/validation/order';

class UnavailableCheckoutProductError extends Error {}

type CheckoutStorageProduct = {
  id: string;
  slug: string;
  productName: string;
  productType: ProductType;
  pdfFileKey: string;
  bundleComponents: {
    product: {
      id: string;
      productName: string;
      slug: string;
      pdfFileKey: string;
      status: ProductStatus;
    };
  }[];
};

function getProductStorageSignature(product: CheckoutStorageProduct): string {
  return JSON.stringify({
    productType: product.productType,
    pdfFileKey: product.pdfFileKey,
    bundleComponents: product.bundleComponents
      .map(({ product: component }) => [
        component.id,
        component.status,
        component.pdfFileKey,
      ])
      .sort(([firstId], [secondId]) => firstId.localeCompare(secondId)),
  });
}

function getSafeErrorMessage(error: unknown): string {
  let message = error instanceof Error ? error.message : 'Unknown error';
  const secretNames = [
    'DATABASE_URL',
    'DIRECT_URL',
    'RAZORPAY_KEY_SECRET',
    'RAZORPAY_SECRET_KEY_ID',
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
    const keySecret =
      process.env.RAZORPAY_SECRET_KEY_ID?.trim() ||
      process.env.RAZORPAY_KEY_SECRET?.trim() ||
      '';
    const missingConfiguration = [
      ...(!isDatabaseConfigured() ? ['DATABASE_URL'] : []),
      ...(!keyId ? ['RAZORPAY_KEY_ID'] : []),
      ...(!keySecret ? ['RAZORPAY_KEY_SECRET'] : []),
    ];
    if (missingConfiguration.length) {
      return NextResponse.json(
        {
          error: `Checkout is not configured. Missing ${missingConfiguration.join(', ')} in the server environment.`,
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
    const prisma = getPrisma();
    const storageProducts = await prisma.product.findMany({
      where: {
        slug: { in: resolvedItems.map((item) => item.product.slug) },
        status: ProductStatus.PUBLISHED,
      },
      select: {
        id: true,
        slug: true,
        productName: true,
        productType: true,
        pdfFileKey: true,
        bundleComponents: {
          select: {
            product: {
              select: {
                id: true,
                productName: true,
                slug: true,
                pdfFileKey: true,
                status: true,
              },
            },
          },
        },
      },
    });
    const storageProductsBySlug = new Map(
      storageProducts.map((product) => [product.slug, product])
    );
    for (const slug of new Set(resolvedItems.map((item) => item.product.slug))) {
      const product = storageProductsBySlug.get(slug);
      if (
        !product ||
        (product.productType === ProductType.BUNDLE_PDF &&
          !areBundleComponentsPublished(
            product.bundleComponents.map(({ product: component }) => component.status)
          ))
      ) {
        throw new UnavailableCheckoutProductError(
          'One or more workbooks are no longer available. Refresh your cart.'
        );
      }
      for (const file of getProductPdfMappings(product)) {
        await verifyWorkbookPdfAccessible(file.filePath);
      }
    }

    const currencies = resolvedItems.map(
      (item) => item.product.currency ?? 'INR'
    );
    if (
      currencies.some((currency) => currency !== 'INR') ||
      resolvedItems.some(
        (item) =>
          !isAvailablePriceInr(item.product.priceInr, item.product.currency)
      )
    ) {
      return NextResponse.json(
        { error: 'One or more workbooks have an unavailable price.' },
        { status: 400 }
      );
    }
    const currency = currencies[0] ?? 'INR';

    // Authoritative server-side pricing in INR (no shipping fee for digital PDFs).
    const subtotalInr = resolvedItems.reduce(
      (sum, item) => sum + item.product.priceInr * item.quantity,
      0
    );
    const amountPaise = toPaise(subtotalInr);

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
      currency,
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

    await prisma.$transaction(async (tx) => {
      const databaseProducts = await tx.product.findMany({
        where: {
          slug: { in: resolvedItems.map((item) => item.product.slug) },
          status: ProductStatus.PUBLISHED,
        },
        select: {
          id: true,
          slug: true,
          productName: true,
          productType: true,
          pdfFileKey: true,
          bundleComponents: {
            select: {
              product: {
                select: {
                  id: true,
                  productName: true,
                  slug: true,
                  status: true,
                  pdfFileKey: true,
                },
              },
            },
          },
        },
      });
      const availableProducts = databaseProducts.filter((product) =>
        product.productType !== ProductType.BUNDLE_PDF ||
        areBundleComponentsPublished(
          product.bundleComponents.map(({ product: component }) => component.status)
        )
      );
      const changedStorageReferences = resolvedItems.some((item) => {
        const latest = availableProducts.find(
          (product) => product.slug === item.product.slug
        );
        const verified = storageProductsBySlug.get(item.product.slug);
        return !latest ||
          !verified ||
          getProductStorageSignature(latest) !==
            getProductStorageSignature(verified);
      });
      if (changedStorageReferences) {
        throw new UnavailableCheckoutProductError(
          'A workbook changed while checkout was starting. Refresh your cart and try again.'
        );
      }
      const dbProducts = new Map(
        availableProducts.map((product) => [product.slug, product.id])
      );
      if (resolvedItems.some((item) => !dbProducts.has(item.product.slug))) {
        throw new UnavailableCheckoutProductError(
          'One or more workbooks are no longer available. Refresh your cart.'
        );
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
          currency,
          orderStatus: OrderStatus.PENDING,
          paymentStatus: PaymentStatus.PENDING,
        },
      });

      const orderItems = resolvedItems.map((item) => {
        const productId = dbProducts.get(item.product.slug);
        if (!productId) {
          throw new Error(`Missing database product for ${item.product.slug}.`);
        }
        return {
          orderId: order.id,
          productId,
          productName: item.product.title,
          quantity: item.quantity,
          unitPrice: item.product.priceInr.toFixed(2),
          totalPrice: (item.product.priceInr * item.quantity).toFixed(2),
        };
      });

      await tx.orderItem.createMany({
        data: orderItems,
      });

      await tx.payment.create({
        data: {
          orderId: order.id,
          paymentGateway: PaymentGateway.RAZORPAY,
          gatewayOrderId: rzpOrder.id,
          amount: subtotalInr.toFixed(2),
          currency,
          paymentStatus: PaymentStatus.PENDING,
        },
      });
    });

    return NextResponse.json({
      orderId: rzpOrder.id,
      amount: amountPaise,
      currency,
      keyId,
      claimToken,
      description,
      customer,
    });
  } catch (error) {
    if (error instanceof UnavailableCheckoutProductError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    if (error instanceof WorkbookStorageConfigurationError) {
      console.error(
        'Checkout blocked because private workbook storage is not configured:',
        error.configurationIssues
      );
      return NextResponse.json(
        { error: 'Digital workbook delivery is temporarily unavailable. Please try again later.' },
        { status: 503 }
      );
    }
    if (error instanceof WorkbookStorageAccessError) {
      console.error('Checkout blocked by private workbook storage permission:', error.permission);
      return NextResponse.json(
        { error: 'Digital workbook delivery is temporarily unavailable. Please try again later.' },
        { status: 503 }
      );
    }
    if (error instanceof WorkbookPdfNotFoundError) {
      console.error('Checkout blocked because a published workbook PDF is missing.');
      return NextResponse.json(
        { error: 'One or more workbooks are temporarily unavailable. Please try again later.' },
        { status: 503 }
      );
    }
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
