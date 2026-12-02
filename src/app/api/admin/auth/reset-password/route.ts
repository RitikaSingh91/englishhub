import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { NextResponse } from 'next/server';
import { getPrisma } from '@/lib/db/prisma';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const rawToken = typeof body.token === 'string' ? body.token : '';
    const password = typeof body.password === 'string' ? body.password : '';
    if (rawToken.length < 20 || password.length < 12) {
      return NextResponse.json({ error: 'Use a valid reset link and a password of at least 12 characters.' }, { status: 400 });
    }

    const token = crypto.createHash('sha256').update(rawToken).digest('hex');
    const prisma = getPrisma();
    const reset = await prisma.authVerificationToken.findFirst({
      where: { token, expires: { gt: new Date() } },
    });
    if (!reset) return NextResponse.json({ error: 'This password reset link is invalid or expired.' }, { status: 400 });

    const user = await prisma.user.findUnique({
      where: { email: reset.identifier },
      include: { adminProfile: true },
    });
    if (!user?.adminProfile?.isActive) {
      await prisma.authVerificationToken.deleteMany({ where: { identifier: reset.identifier } });
      return NextResponse.json({ error: 'This password reset link is invalid or expired.' }, { status: 400 });
    }

    await prisma.$transaction([
      prisma.user.update({ where: { id: user.id }, data: { passwordHash: await bcrypt.hash(password, 12) } }),
      prisma.authSession.deleteMany({ where: { userId: user.id } }),
      prisma.authVerificationToken.deleteMany({ where: { identifier: reset.identifier } }),
    ]);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Admin password reset error:', error);
    return NextResponse.json({ error: 'Unable to reset the password.' }, { status: 500 });
  }
}
