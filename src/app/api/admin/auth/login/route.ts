import bcrypt from 'bcryptjs';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { getPrisma } from '@/lib/db/prisma';
import { adminSessionCookieName, createSessionToken } from '@/lib/auth/admin';

export async function POST(request: Request) {
  try {
    const { email, password } = await request.json();
    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required.' }, { status: 400 });
    }

    const prisma = getPrisma();
    const user = await prisma.user.findUnique({
      where: { email: String(email).trim().toLowerCase() },
      include: { adminProfile: true },
    });

    if (!user?.passwordHash || !user.adminProfile?.isActive) {
      return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
    }

    const valid = await bcrypt.compare(String(password), user.passwordHash);
    if (!valid) {
      return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
    }

    const token = createSessionToken();
    await prisma.authSession.create({
      data: {
        sessionToken: token,
        userId: user.id,
        expires: new Date(Date.now() + 12 * 60 * 60 * 1000),
      },
    });

    const cookieStore = await cookies();
    cookieStore.set(adminSessionCookieName, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      expires: new Date(Date.now() + 12 * 60 * 60 * 1000),
      path: '/',
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Admin login error:', error);
    return NextResponse.json({ error: 'Unable to sign in.' }, { status: 500 });
  }
}
