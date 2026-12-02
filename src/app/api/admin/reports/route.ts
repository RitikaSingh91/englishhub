import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth/admin';
import { getPrisma } from '@/lib/db/prisma';

const csvCell = (value: string | number | Date | null | undefined) =>
  `"${String(value ?? '').replaceAll('"', '""')}"`;

export async function GET(request: Request) {
  if (!await requireAdmin()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const type = new URL(request.url).searchParams.get('type') ?? 'orders';
    const prisma = getPrisma();
    let rows: (string | number | Date | null)[][];
    let header: string[];
    if (type === 'products') {
      const products = await prisma.product.findMany({
        orderBy: { createdAt: 'desc' },
        include: { _count: { select: { orderItems: true, digitalDownloads: true } } },
      });
      header = ['Product ID', 'Name', 'Slug', 'Price INR', 'Status', 'Order item count', 'Download permissions', 'Created at'];
      rows = products.map((product) => [product.id, product.productName, product.slug, Number(product.price), product.isActive ? 'Active' : 'Archived', product._count.orderItems, product._count.digitalDownloads, product.createdAt]);
    } else if (type === 'customers') {
      const users = await prisma.user.findMany({
        where: { adminProfile: null },
        orderBy: { createdAt: 'desc' },
        include: { _count: { select: { orders: true } } },
      });
      header = ['Customer ID', 'Name', 'Email', 'Phone', 'Orders', 'Account status', 'Created at'];
      rows = users.map((user) => [user.id, user.fullName, user.email, user.phoneNumber, user._count.orders, user.accountStatus, user.createdAt]);
    } else {
      const orders = await prisma.order.findMany({
        orderBy: { createdAt: 'desc' },
        include: { orderItems: true },
      });
      header = ['Order ID', 'Customer', 'Email', 'Products', 'Total INR', 'Payment status', 'Order status', 'Created at'];
      rows = orders.map((order) => [order.orderNumber, order.customerName, order.customerEmail, order.orderItems.map((item) => `${item.productName} x ${item.quantity}`).join('; '), Number(order.totalAmount), order.paymentStatus, order.orderStatus, order.createdAt]);
    }

    const csv = [header, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n');
    return new NextResponse(`\uFEFF${csv}`, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="englishhub-${type}-report.csv"`,
        'Cache-Control': 'private, no-store',
      },
    });
  } catch (error) {
    console.error('Admin report export error:', error);
    return NextResponse.json({ error: 'Unable to generate report.' }, { status: 500 });
  }
}
