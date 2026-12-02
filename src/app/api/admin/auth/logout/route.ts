import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { getPrisma } from '@/lib/db/prisma';
import { adminSessionCookieName } from '@/lib/auth/admin';

export async function POST() {
  const cookieStore = await cookies();
  const token = cookieStore.get(adminSessionCookieName)?.value;
  if (token) {
    await getPrisma().authSession.deleteMany({ where: { sessionToken: token } });
  }
  cookieStore.set(adminSessionCookieName, '', { expires: new Date(0), path: '/' });
  return NextResponse.json({ ok: true });
}
