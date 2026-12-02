import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth/admin';
import { getPrisma } from '@/lib/db/prisma';
export async function GET() {
  if (!await requireAdmin()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const users = await getPrisma().user.findMany({
      where: { adminProfile: null },
      orderBy: { createdAt: 'desc' },
      take: 200,
      select: {
        id: true,
        fullName: true,
        phoneNumber: true,
        accountStatus: true,
        createdAt: true,
        _count: { select: { orders: true } },
        orders: {
          where: { paymentStatus: 'CAPTURED' },
          select: { totalAmount: true, orderItems: { select: { productName: true, quantity: true } } },
        },
        digitalDownloads: { select: { product: { select: { productName: true } }, downloadCount: true, createdAt: true } },
      },
    });
    return NextResponse.json({ users });
  } catch (error) {
    console.error('Admin customers query error:', error);
    return NextResponse.json({ error: 'Unable to load customers.' }, { status: 500 });
  }
}
