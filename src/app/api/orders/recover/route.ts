import { NextResponse } from 'next/server';
import { OrderStatus, PaymentStatus } from '@prisma/client';
import { getPrisma } from '@/lib/db/prisma';
import {
  syncOrderWithRazorpayIfPending,
} from '@/lib/orders/fulfillment';
import { generateOpaqueToken, hashToken } from '@/lib/orders/tokens';
import { getRazorpayClient } from '@/lib/razorpay/server';
import { validateRecoveryInput } from '@/lib/validation/order';

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = validateRecoveryInput(body);

    if (!parsed.valid || !parsed.data) {
      return NextResponse.json(
        { error: parsed.error || 'Invalid recovery details.' },
        { status: 400 }
      );
    }

    const { orderId, paymentId, email } = parsed.data;
    const prisma = getPrisma();

    let paymentRecord = orderId
      ? await prisma.payment.findFirst({
          where: {
            gatewayOrderId: orderId,
            order: { customerEmail: email },
          },
          include: { order: true },
        })
      : paymentId
        ? await prisma.payment.findFirst({
            where: {
              gatewayPaymentId: paymentId,
              order: { customerEmail: email },
            },
            include: { order: true },
          })
        : null;

    if (!paymentRecord && paymentId) {
      try {
        const razorpay = getRazorpayClient();
        const rzpPayment = await razorpay.payments.fetch(paymentId);
        const rzpEmail =
          typeof rzpPayment.email === 'string'
            ? rzpPayment.email.trim().toLowerCase()
            : '';

        if (
          rzpPayment.order_id &&
          rzpEmail === email &&
          rzpPayment.status === 'captured'
        ) {
          paymentRecord = await prisma.payment.findFirst({
            where: {
              gatewayOrderId: rzpPayment.order_id,
              order: { customerEmail: email },
            },
            include: { order: true },
          });
        }
      } catch (err) {
        console.error('Razorpay lookup during recovery failed:', err);
      }
    }

    if (!paymentRecord || !paymentRecord.order) {
      return NextResponse.json(
        {
          error:
            'No matching order was found for that email and order/payment ID. Please check your Razorpay receipt or contact support.',
        },
        { status: 404 }
      );
    }

    const syncedOrder =
      (await syncOrderWithRazorpayIfPending(paymentRecord.gatewayOrderId)) ??
      paymentRecord.order;

    if (
      syncedOrder.orderStatus !== OrderStatus.CONFIRMED ||
      syncedOrder.paymentStatus !== PaymentStatus.CAPTURED
    ) {
      return NextResponse.json(
        {
          error:
            'This order has not been confirmed as paid yet. If money was deducted, please wait a few minutes and try again.',
        },
        { status: 409 }
      );
    }

    const freshToken = generateOpaqueToken();
    await prisma.order.update({
      where: { id: syncedOrder.id },
      data: { claimTokenHash: hashToken(freshToken) },
    });

    return NextResponse.json({
      orderId: paymentRecord.gatewayOrderId,
      claimToken: freshToken,
    });
  } catch (error) {
    console.error('Order recovery error:', error);
    return NextResponse.json(
      { error: 'Unable to recover order right now. Please try again.' },
      { status: 500 }
    );
  }
}
