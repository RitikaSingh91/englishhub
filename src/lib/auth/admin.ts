import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { getPrisma } from '@/lib/db/prisma';

const COOKIE_NAME = 'admin_session';

export async function requireAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;

  const prisma = getPrisma();
  const session = await prisma.authSession.findUnique({
    where: { sessionToken: token },
    include: {
      user: { include: { adminProfile: true } },
    },
  });

  if (!session || session.expires <= new Date()) return null;
  if (!session.user.adminProfile?.isActive) return null;

  return {
    id: session.user.id,
    name: session.user.fullName,
    email: session.user.email,
    role: session.user.adminProfile.adminRole,
  };
}

export function createSessionToken() {
  return crypto.randomBytes(32).toString('base64url');
}

export const adminSessionCookieName = COOKIE_NAME;
