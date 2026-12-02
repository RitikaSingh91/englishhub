import crypto from 'node:crypto';
import Razorpay from 'razorpay';

let cachedRazorpay: Razorpay | null = null;

export function getRazorpayPublicKeyId(): string {
  return process.env.RAZORPAY_KEY_ID?.trim() ?? '';
}

function getRazorpayKeySecret(): string {
  return process.env.RAZORPAY_KEY_SECRET?.trim() ?? '';
}

export function isRazorpayTestMode(): boolean {
  return getRazorpayPublicKeyId().startsWith('rzp_test_');
}

export function getRazorpayClient(): Razorpay {
  if (cachedRazorpay) {
    return cachedRazorpay;
  }

  const keyId = getRazorpayPublicKeyId();
  const keySecret = getRazorpayKeySecret();

  if (!keyId || !keySecret) {
    throw new Error(
      'Razorpay credentials (RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET) are not configured.'
    );
  }
  if (!isRazorpayTestMode()) {
    throw new Error('Razorpay live mode is disabled until test-mode checkout is confirmed.');
  }

  cachedRazorpay = new Razorpay({
    key_id: keyId,
    key_secret: keySecret,
  });

  return cachedRazorpay;
}

export function timingSafeHexEquals(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) {
    return false;
  }
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) {
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

export function verifyRazorpayPaymentSignature(params: {
  orderId: string;
  paymentId: string;
  signature: string;
}): boolean {
  const keySecret = getRazorpayKeySecret();
  if (!keySecret) {
    return false;
  }

  const payload = `${params.orderId}|${params.paymentId}`;
  const expected = crypto
    .createHmac('sha256', keySecret)
    .update(payload)
    .digest('hex');

  return timingSafeHexEquals(expected, params.signature);
}

export function verifyRazorpayWebhookSignature(
  rawBody: string,
  signature: string
): boolean {
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET || '';
  if (!webhookSecret || !signature) {
    return false;
  }

  const expected = crypto
    .createHmac('sha256', webhookSecret)
    .update(rawBody)
    .digest('hex');

  return timingSafeHexEquals(expected, signature);
}
