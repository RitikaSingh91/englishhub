import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth/admin';
import { getPrisma } from '@/lib/db/prisma';

export async function GET() {
  if (!await requireAdmin()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const pendingOrders = await getPrisma().order.count({ where: { orderStatus: 'PENDING' } });
    return NextResponse.json({ pendingOrders });
  } catch (error) {
    console.error('Admin notifications query error:', error);
    return NextResponse.json({ error: 'Unable to load notifications.' }, { status: 500 });
  }
}
