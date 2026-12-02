import { NextResponse } from 'next/server';
import { getPrisma } from '@/lib/db/prisma';
import {
  fulfillPaidOrderIdempotently,
} from '@/lib/orders/fulfillment';
import { hashToken } from '@/lib/orders/tokens';
import {
  getRazorpayClient,
  timingSafeHexEquals,
  verifyRazorpayPaymentSignature,
} from '@/lib/razorpay/server';

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json(
        { error: 'Invalid verification payload.' },
        { status: 400 }
      );
    }

    const raw = body as Record<string, unknown>;
    const razorpayOrderId =
      typeof raw.razorpay_order_id === 'string'
        ? raw.razorpay_order_id.trim()
        : '';
    const razorpayPaymentId =
      typeof raw.razorpay_payment_id === 'string'
        ? raw.razorpay_payment_id.trim()
        : '';
    const razorpaySignature =
      typeof raw.razorpay_signature === 'string'
        ? raw.razorpay_signature.trim()
        : '';
    const claimToken =
      typeof raw.claimToken === 'string' ? raw.claimToken.trim() : '';

    if (
      !razorpayOrderId ||
      !razorpayPaymentId ||
      !razorpaySignature ||
      !claimToken
    ) {
      return NextResponse.json(
        { error: 'Missing required payment verification fields.' },
        { status: 400 }
      );
    }

    const signatureValid = verifyRazorpayPaymentSignature({
      orderId: razorpayOrderId,
      paymentId: razorpayPaymentId,
      signature: razorpaySignature,
    });

    if (!signatureValid) {
      return NextResponse.json(
        { error: 'Payment signature verification failed.' },
        { status: 400 }
      );
    }

    const prisma = getPrisma();
    const paymentRecord = await prisma.payment.findUnique({
      where: { gatewayOrderId: razorpayOrderId },
      include: { order: true },
    });

    if (!paymentRecord || !paymentRecord.order) {
      return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
    }

    const providedHash = hashToken(claimToken);
    if (!timingSafeHexEquals(providedHash, paymentRecord.order.claimTokenHash)) {
      return NextResponse.json(
        { error: 'Invalid order access token.' },
        { status: 403 }
      );
    }

    // Verify directly with Razorpay API as defense-in-depth.
    const razorpay = getRazorpayClient();
    const expectedPaise = Math.round(Number(paymentRecord.amount) * 100);
    let rzpPayment = await razorpay.payments.fetch(razorpayPaymentId);

    if (
      rzpPayment.order_id !== razorpayOrderId ||
      Number(rzpPayment.amount) !== expectedPaise ||
      rzpPayment.currency !== paymentRecord.currency
    ) {
      return NextResponse.json(
        { error: 'Payment could not be confirmed with Razorpay.' },
        { status: 400 }
      );
    }
    if (rzpPayment.status === 'authorized') {
      rzpPayment = await razorpay.payments.capture(razorpayPaymentId, expectedPaise, paymentRecord.currency);
    }
    if (rzpPayment.status !== 'captured') {
      return NextResponse.json(
        { error: 'Payment authorization is awaiting capture confirmation.' },
        { status: 409 }
      );
    }

    const confirmedOrder = await fulfillPaidOrderIdempotently({
      gatewayOrderId: razorpayOrderId,
      gatewayPaymentId: razorpayPaymentId,
      gatewaySignature: razorpaySignature,
      paymentMethod: rzpPayment.method,
    });

    return NextResponse.json({
      ok: true,
      orderId: razorpayOrderId,
      orderNumber: confirmedOrder.orderNumber,
      status: 'paid',
    });
  } catch (error) {
    console.error('Payment verification error:', error);
    return NextResponse.json(
      { error: 'Unable to verify payment right now.' },
      { status: 500 }
    );
  }
}
