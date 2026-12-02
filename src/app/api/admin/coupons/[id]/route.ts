import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth/admin';
import { getPrisma } from '@/lib/db/prisma';

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!await requireAdmin()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const { id } = await params;
    const body = await request.json();
    if (typeof body.isActive !== 'boolean') return NextResponse.json({ error: 'Provide a valid active status.' }, { status: 400 });
    const coupon = await getPrisma().coupon.update({ where: { id }, data: { isActive: body.isActive } });
    return NextResponse.json({ coupon });
  } catch (error) {
    console.error('Admin coupon update error:', error);
    return NextResponse.json({ error: 'Unable to update coupon.' }, { status: 500 });
  }
}
