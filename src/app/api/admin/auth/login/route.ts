import bcrypt from 'bcryptjs';
import type { Prisma } from '@prisma/client';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { getPrisma } from '@/lib/db/prisma';
import { adminSessionCookieName, createSessionToken } from '@/lib/auth/admin';

function databaseUnavailableResponse() {
  return NextResponse.json(
    {
      error:
        'Admin sign-in is temporarily unavailable because the database connection failed. Check the server-side DATABASE_URL and Neon connectivity.',
    },
    { status: 503 }
  );
}

export async function POST(request: Request) {
  try {
    const body: unknown = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Invalid sign-in request.' }, { status: 400 });
    }

    const email = 'email' in body ? body.email : undefined;
    const password = 'password' in body ? body.password : undefined;
    if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) {
      return NextResponse.json({ error: 'Email and password are required.' }, { status: 400 });
    }

    let prisma: ReturnType<typeof getPrisma>;
    let user: Prisma.UserGetPayload<{ include: { adminProfile: true } }> | null;
    try {
      prisma = getPrisma();
      user = await prisma.user.findUnique({
        where: { email: email.trim().toLowerCase() },
        include: { adminProfile: true },
      });
    } catch (error) {
      console.error('Admin login database lookup failed:', error);
      return databaseUnavailableResponse();
    }

    if (!user?.passwordHash || !user.adminProfile?.isActive) {
      return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
    }

    const token = createSessionToken();
    try {
      await prisma.authSession.create({
        data: {
          sessionToken: token,
          userId: user.id,
          expires: new Date(Date.now() + 12 * 60 * 60 * 1000),
        },
      });
    } catch (error) {
      console.error('Admin login session creation failed:', error);
      return databaseUnavailableResponse();
    }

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
