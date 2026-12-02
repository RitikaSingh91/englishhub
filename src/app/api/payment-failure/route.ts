import { NextResponse } from 'next/server';
import { PaymentStatus } from '@prisma/client';
import { getPrisma } from '@/lib/db/prisma';
import { hashToken } from '@/lib/orders/tokens';
import { getRazorpayClient, timingSafeHexEquals } from '@/lib/razorpay/server';

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Invalid payment failure payload.' }, { status: 400 });
    }

    const payload = body as Record<string, unknown>;
    const orderId = typeof payload.orderId === 'string' ? payload.orderId.trim() : '';
    const paymentId = typeof payload.paymentId === 'string' ? payload.paymentId.trim() : '';
    const claimToken = typeof payload.claimToken === 'string' ? payload.claimToken.trim() : '';
    if (!orderId || !paymentId || !claimToken) {
      return NextResponse.json({ error: 'Order, payment, and access references are required.' }, { status: 400 });
    }

    const prisma = getPrisma();
    const payment = await prisma.payment.findUnique({
      where: { gatewayOrderId: orderId },
      include: { order: { select: { claimTokenHash: true, paymentStatus: true } } },
    });
    if (!payment || !timingSafeHexEquals(hashToken(claimToken), payment.order.claimTokenHash)) {
      return NextResponse.json({ error: 'Invalid order access token.' }, { status: 403 });
    }

    const verifiedPayment = await getRazorpayClient().payments.fetch(paymentId);
    if (
      verifiedPayment.order_id !== orderId ||
      Number(verifiedPayment.amount) !== Math.round(Number(payment.amount) * 100) ||
      verifiedPayment.currency !== payment.currency ||
      verifiedPayment.status !== 'failed'
    ) {
      return NextResponse.json({ error: 'Razorpay did not confirm this failed payment.' }, { status: 400 });
    }

    await prisma.$transaction(async (tx) => {
      const updated = await tx.payment.updateMany({
        where: { id: payment.id, paymentStatus: { not: PaymentStatus.CAPTURED } },
        data: { gatewayPaymentId: paymentId, paymentStatus: PaymentStatus.FAILED },
      });
      if (updated.count) {
        await tx.order.updateMany({
          where: { payments: { some: { id: payment.id } }, paymentStatus: { not: PaymentStatus.CAPTURED } },
          data: { paymentStatus: PaymentStatus.FAILED },
        });
      }
    });

    return NextResponse.json({ ok: true, status: 'failed' });
  } catch (error) {
    console.error('Payment failure verification error:', error);
    return NextResponse.json({ error: 'Unable to confirm payment failure right now.' }, { status: 500 });
  }
}
