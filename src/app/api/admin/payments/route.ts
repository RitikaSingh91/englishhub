import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth/admin';
import { getPrisma } from '@/lib/db/prisma';

export async function GET() {
  if (!await requireAdmin()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const payments = await getPrisma().payment.findMany({
      orderBy: { createdAt: 'desc' },
      take: 200,
      include: { order: { select: { orderNumber: true, customerName: true, customerEmail: true } } },
    });
    return NextResponse.json({ payments });
  } catch (error) {
    console.error('Admin payments query error:', error);
    return NextResponse.json({ error: 'Unable to load payment history.' }, { status: 500 });
  }
}
