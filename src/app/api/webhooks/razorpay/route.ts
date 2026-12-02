import { NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import { getPrisma } from '@/lib/db/prisma';
import { fulfillPaidOrderIdempotently } from '@/lib/orders/fulfillment';
import { getRazorpayClient, verifyRazorpayWebhookSignature } from '@/lib/razorpay/server';

interface RazorpayWebhookPayload {
  event?: string;
  payload?: {
    payment?: {
      entity?: {
        id?: string;
        order_id?: string;
        method?: string;
        amount?: number;
        currency?: string;
        status?: string;
      };
    };
    order?: {
      entity?: {
        id?: string;
      };
    };
  };
}

export async function POST(request: Request) {
  try {
    const signature = request.headers.get('x-razorpay-signature') ?? '';
    const eventId = request.headers.get('x-razorpay-event-id') ?? '';
    const rawBody = await request.text();

    if (!verifyRazorpayWebhookSignature(rawBody, signature)) {
      return NextResponse.json(
        { error: 'Invalid webhook signature.' },
        { status: 401 }
      );
    }

    const payload = JSON.parse(rawBody) as RazorpayWebhookPayload;
    const eventName = payload.event ?? '';
    const prisma = getPrisma();

    if (eventId) {
      try {
        await prisma.webhookEvent.create({
          data: {
            eventId,
            eventType: eventName,
            payload: payload as unknown as Prisma.InputJsonValue,
          },
        });
      } catch (err) {
        if (
          err instanceof Prisma.PrismaClientKnownRequestError &&
          err.code === 'P2002'
        ) {
          // Reprocess idempotently: the prior attempt may have failed after
          // recording the event but before updating payment entitlements.
        } else {
          throw err;
        }
      }
    }

    if (eventName === 'payment.captured' || eventName === 'order.paid' || eventName === 'payment.failed' || eventName === 'payment.authorized') {
      const paymentEntity = payload.payload?.payment?.entity;
      const orderEntity = payload.payload?.order?.entity;
      const gatewayOrderId = paymentEntity?.order_id || orderEntity?.id || '';
      const gatewayPaymentId = paymentEntity?.id || '';

      if (gatewayOrderId && gatewayPaymentId && paymentEntity) {
        const payment = await prisma.payment.findUnique({
          where: { gatewayOrderId },
          select: { id: true, amount: true, currency: true, paymentStatus: true },
        });
        if (!payment) return NextResponse.json({ received: true });
        if (
          Number(paymentEntity.amount) !== Math.round(Number(payment.amount) * 100) ||
          paymentEntity.currency !== payment.currency
        ) {
          return NextResponse.json({ error: 'Webhook payment amount or currency does not match the order.' }, { status: 400 });
        }

        if (eventName === 'payment.failed') {
          await prisma.$transaction(async (tx) => {
            const updated = await tx.payment.updateMany({
              where: { id: payment.id, paymentStatus: { not: 'CAPTURED' } },
              data: { gatewayPaymentId, paymentStatus: 'FAILED' },
            });
            if (updated.count) {
              await tx.order.updateMany({
                where: { payments: { some: { id: payment.id } }, paymentStatus: { not: 'CAPTURED' } },
                data: { paymentStatus: 'FAILED' },
              });
            }
          });
          return NextResponse.json({ received: true });
        }

        const razorpay = getRazorpayClient();
        let razorpayPayment = await razorpay.payments.fetch(gatewayPaymentId);
        if (eventName === 'payment.authorized' && razorpayPayment.status === 'authorized') {
          razorpayPayment = await razorpay.payments.capture(
            gatewayPaymentId,
            Math.round(Number(payment.amount) * 100),
            payment.currency,
          );
        }
        if (
          razorpayPayment.order_id !== gatewayOrderId ||
          Number(razorpayPayment.amount) !== Math.round(Number(payment.amount) * 100) ||
          razorpayPayment.currency !== payment.currency ||
          razorpayPayment.status !== 'captured'
        ) {
          return NextResponse.json({ error: 'Captured payment could not be verified with Razorpay.' }, { status: 400 });
        }
        await fulfillPaidOrderIdempotently({
          gatewayOrderId,
          gatewayPaymentId,
          paymentMethod: razorpayPayment.method,
        });
      }
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error('Razorpay webhook processing error:', error);
    return NextResponse.json(
      { error: 'Webhook processing failed.' },
      { status: 500 }
    );
  }
}
