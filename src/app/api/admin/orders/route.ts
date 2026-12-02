import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth/admin';
import { getPrisma } from '@/lib/db/prisma';

export async function GET(request: Request) {
  if (!await requireAdmin()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const searchParams = new URL(request.url).searchParams;
    const search = searchParams.get('search')?.trim();
    const paymentStatus = searchParams.get('paymentStatus');
    const from = searchParams.get('from');
    const to = searchParams.get('to');
    const orders = await getPrisma().order.findMany({
      where: {
        ...(search ? {
          OR: [
            { orderNumber: { contains: search, mode: 'insensitive' } },
            { customerName: { contains: search, mode: 'insensitive' } },
          ],
        } : {}),
        ...(paymentStatus && ['PENDING', 'AUTHORIZED', 'CAPTURED', 'FAILED', 'REFUNDED'].includes(paymentStatus) ? { paymentStatus: paymentStatus as 'PENDING' | 'AUTHORIZED' | 'CAPTURED' | 'FAILED' | 'REFUNDED' } : {}),
        ...(from || to ? { createdAt: { ...(from ? { gte: new Date(from) } : {}), ...(to ? { lte: new Date(`${to}T23:59:59.999`) } : {}) } } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: 200,
      select: {
        id: true,
        orderNumber: true,
        customerName: true,
        customerEmail: true,
        customerPhone: true,
        totalAmount: true,
        orderStatus: true,
        paymentStatus: true,
        createdAt: true,
        orderItems: true,
        payments: true,
      },
    });
    return NextResponse.json({ orders });
  } catch (error) {
    console.error('Admin orders query error:', error);
    return NextResponse.json({ error: 'Unable to load orders.' }, { status: 500 });
  }
}
