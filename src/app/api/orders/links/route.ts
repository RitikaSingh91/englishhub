import { NextResponse } from 'next/server';
import { OrderStatus, PaymentStatus } from '@prisma/client';
import { getPrisma } from '@/lib/db/prisma';
import { getWorkbookConfigBySlug } from '@/data/products';
import {
  issueFreshDownloadLinks,
  syncOrderWithRazorpayIfPending,
} from '@/lib/orders/fulfillment';
import { hashToken } from '@/lib/orders/tokens';
import { timingSafeHexEquals } from '@/lib/razorpay/server';

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json(
        { error: 'Order reference and access token are required.' },
        { status: 400 }
      );
    }

    const raw = body as Record<string, unknown>;
    const gatewayOrderId =
      typeof raw.orderId === 'string' ? raw.orderId.trim() : '';
    const claimToken =
      typeof raw.claimToken === 'string' ? raw.claimToken.trim() : '';

    if (!gatewayOrderId || !claimToken) {
      return NextResponse.json(
        { error: 'Missing order ID or access token.' },
        { status: 400 }
      );
    }

    const prisma = getPrisma();
    const payment = await prisma.payment.findUnique({
      where: { gatewayOrderId },
      include: {
        order: {
          include: {
            orderItems: {
              include: { product: true },
            },
          },
        },
      },
    });

    if (!payment || !payment.order) {
      return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
    }

    const providedHash = hashToken(claimToken);
    if (!timingSafeHexEquals(providedHash, payment.order.claimTokenHash)) {
      return NextResponse.json(
        { error: 'Invalid order access token.' },
        { status: 403 }
      );
    }

    const currentOrder =
      (await syncOrderWithRazorpayIfPending(gatewayOrderId)) ?? payment.order;

    if (
      currentOrder.orderStatus !== OrderStatus.CONFIRMED ||
      currentOrder.paymentStatus !== PaymentStatus.CAPTURED
    ) {
      return NextResponse.json({
        status: 'pending',
        orderId: gatewayOrderId,
        links: [],
        message:
          'Waiting for payment confirmation from your bank. This page checks automatically.',
      });
    }

    const links = await issueFreshDownloadLinks(currentOrder.id);

    return NextResponse.json({
      status: 'paid',
      orderId: gatewayOrderId,
      amountInr: Math.round(Number(currentOrder.totalAmount)),
      customerName: currentOrder.customerName,
      customerEmail: currentOrder.customerEmail,
      items: payment.order.orderItems.map((item) => ({
        slug: item.product.slug,
        title: getWorkbookConfigBySlug(item.product.slug)?.title ?? item.productName,
        quantity: item.quantity,
        unitPriceInr: Number(item.unitPrice),
      })),
      links,
    });
  } catch (error) {
    console.error('Fetch download links error:', error);
    return NextResponse.json(
      { error: 'Could not retrieve download links. Please try again.' },
      { status: 500 }
    );
  }
}
