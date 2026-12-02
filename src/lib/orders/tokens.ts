import crypto from 'node:crypto';

export function generateOpaqueToken(): string {
  return crypto.randomBytes(24).toString('base64url');
}

export function hashToken(token: string): string {
  const pepper =
    process.env.DOWNLOAD_TOKEN_SECRET ||
    process.env.AUTH_SECRET ||
    process.env.RAZORPAY_KEY_SECRET ||
    'englishhub-token-pepper';
  return crypto.createHmac('sha256', pepper).update(token).digest('hex');
}
