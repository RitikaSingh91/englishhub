import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth/admin';
import { getPrisma } from '@/lib/db/prisma';

export async function GET(request: Request) {
  if (!await requireAdmin()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const query = new URL(request.url).searchParams.get('q')?.trim() ?? '';
  if (query.length < 2) return NextResponse.json({ results: [] });

  try {
    const prisma = getPrisma();
    const [products, orders, customers] = await Promise.all([
      prisma.product.findMany({
        where: { OR: [{ productName: { contains: query, mode: 'insensitive' } }, { slug: { contains: query, mode: 'insensitive' } }] },
        select: { id: true, productName: true, slug: true },
        take: 6,
      }),
      prisma.order.findMany({
        where: { OR: [{ orderNumber: { contains: query, mode: 'insensitive' } }, { customerName: { contains: query, mode: 'insensitive' } }, { customerEmail: { contains: query, mode: 'insensitive' } }] },
        select: { orderNumber: true, customerName: true, customerEmail: true },
        take: 6,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.user.findMany({
        where: { adminProfile: null, OR: [{ fullName: { contains: query, mode: 'insensitive' } }, { email: { contains: query, mode: 'insensitive' } }] },
        select: { fullName: true, email: true },
        take: 6,
      }),
    ]);
    return NextResponse.json({
      results: [
        ...products.map((product) => ({ type: 'Product', label: product.productName, detail: product.slug, href: `/admin/products?search=${encodeURIComponent(product.productName)}` })),
        ...orders.map((order) => ({ type: 'Order', label: order.orderNumber, detail: order.customerName || order.customerEmail, href: `/admin/orders?search=${encodeURIComponent(order.orderNumber)}` })),
        ...customers.map((customer) => ({ type: 'Customer', label: customer.fullName, detail: customer.email, href: `/admin/customers?search=${encodeURIComponent(customer.email)}` })),
      ],
    });
  } catch (error) {
    console.error('Admin global search error:', error);
    return NextResponse.json({ error: 'Unable to search store records.' }, { status: 500 });
  }
}
