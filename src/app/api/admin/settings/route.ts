import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { adminSessionCookieName, requireAdmin } from '@/lib/auth/admin';
import { getPrisma } from '@/lib/db/prisma';

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  return NextResponse.json({ admin: { name: admin.name, role: admin.role } });
}

export async function PATCH(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = await request.json();
    const currentPassword = typeof body.currentPassword === 'string' ? body.currentPassword : '';
    const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';
    const fullName = typeof body.fullName === 'string' ? body.fullName.trim() : '';

    if (fullName && (fullName.length < 2 || fullName.length > 120)) {
      return NextResponse.json({ error: 'Name must be between 2 and 120 characters.' }, { status: 400 });
    }

    const prisma = getPrisma();
    const user = await prisma.user.findUnique({ where: { id: admin.id }, select: { passwordHash: true } });
    if (!user?.passwordHash) return NextResponse.json({ error: 'Password sign-in is not enabled for this account.' }, { status: 400 });

    if (newPassword) {
      if (newPassword.length < 12) return NextResponse.json({ error: 'New password must be at least 12 characters.' }, { status: 400 });
      if (!currentPassword || !await bcrypt.compare(currentPassword, user.passwordHash)) {
        return NextResponse.json({ error: 'Current password is incorrect.' }, { status: 403 });
      }
      await prisma.user.update({
        where: { id: admin.id },
        data: { passwordHash: await bcrypt.hash(newPassword, 12) },
      });
      const token = (await cookies()).get(adminSessionCookieName)?.value;
      await prisma.authSession.deleteMany({ where: { userId: admin.id, ...(token ? { sessionToken: { not: token } } : {}) } });
    }

    if (fullName) await prisma.user.update({ where: { id: admin.id }, data: { fullName } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Admin settings update error:', error);
    return NextResponse.json({ error: 'Unable to save admin settings.' }, { status: 500 });
  }
}
