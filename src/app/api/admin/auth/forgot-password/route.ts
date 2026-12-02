import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { getPrisma } from '@/lib/db/prisma';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 });
    }

    const prisma = getPrisma();
    const user = await prisma.user.findUnique({
      where: { email },
      include: { adminProfile: true },
    });
    if (!user?.adminProfile?.isActive) return NextResponse.json({ ok: true });

    const apiKey = process.env.RESEND_API_KEY;
    const from = process.env.EMAIL_FROM;
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
    if (!apiKey || !from || !siteUrl) {
      console.error('Admin password reset requested but Resend email configuration is incomplete.');
      return NextResponse.json({ error: 'Password reset email is not configured. Contact the site administrator.' }, { status: 503 });
    }

    const rawToken = crypto.randomBytes(32).toString('base64url');
    const token = crypto.createHash('sha256').update(rawToken).digest('hex');
    const expires = new Date(Date.now() + 60 * 60 * 1000);
    await prisma.authVerificationToken.deleteMany({ where: { identifier: email } });
    await prisma.authVerificationToken.create({
      data: { identifier: email, token, expires },
    });

    const resetUrl = new URL('/admin/reset-password', siteUrl);
    resetUrl.searchParams.set('token', rawToken);
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from,
        to: [email],
        subject: 'Reset your EnglishHub admin password',
        html: `<p>A password reset was requested for your EnglishHub admin account.</p><p><a href="${resetUrl.toString()}">Reset password</a></p><p>This link expires in one hour. If you did not request it, you can ignore this email.</p>`,
      }),
    });
    if (!response.ok) {
      console.error('Admin password reset email delivery failed:', response.status, (await response.text()).slice(0, 400));
      await prisma.authVerificationToken.deleteMany({ where: { identifier: email, token } });
      return NextResponse.json({ error: 'Unable to send the password reset email.' }, { status: 502 });
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Admin password reset request error:', error);
    return NextResponse.json({ error: 'Unable to process the password reset request.' }, { status: 500 });
  }
}
