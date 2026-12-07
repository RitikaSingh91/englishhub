import { NextResponse } from 'next/server';
import { PaymentStatus, ProductStatus } from '@prisma/client';
import { requireAdmin } from '@/lib/auth/admin';
import { getPrisma } from '@/lib/db/prisma';

const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());
const startOfMonth = (date: Date) => new Date(date.getFullYear(), date.getMonth(), 1);
const percentChange = (current: number, previous: number) => previous ? Math.round(((current - previous) / previous) * 100) : current ? 100 : 0;

function getRange(key: string, now: Date, from?: string | null, to?: string | null) {
  const end = new Date(now);
  let start: Date;
  if (key === 'custom' && from && to) {
    const parsedFrom = new Date(`${from}T00:00:00`);
    const parsedTo = new Date(`${to}T00:00:00`);
    if (!Number.isNaN(parsedFrom.getTime()) && !Number.isNaN(parsedTo.getTime()) && parsedFrom <= parsedTo) {
      start = parsedFrom;
      end.setTime(parsedTo.getTime() + 24 * 60 * 60 * 1000);
    } else {
      start = startOfDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 29));
    }
  } else if (key === 'today') {
    start = startOfDay(now);
  } else if (key === '7d' || key === '90d') {
    start = new Date(now);
    start.setDate(start.getDate() - (key === '7d' ? 6 : 89));
    start = startOfDay(start);
  } else if (key === 'month') {
    start = startOfMonth(now);
  } else if (key === 'lastMonth') {
    start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    end.setTime(new Date(now.getFullYear(), now.getMonth(), 1).getTime());
  } else if (key === 'year') {
    start = new Date(now.getFullYear(), 0, 1);
  } else if (key === 'all') {
    start = new Date(0);
  } else {
    start = new Date(now);
    start.setDate(start.getDate() - 29);
    start = startOfDay(start);
  }
  const span = end.getTime() - start.getTime();
  return { start, end, previousStart: new Date(start.getTime() - span), previousEnd: start };
}

export async function GET(request: Request) {
  if (!await requireAdmin()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const prisma = getPrisma();
    const now = new Date();
    const range = new URL(request.url).searchParams.get('range') ?? '30d';
    const params = new URL(request.url).searchParams;
    const { start, end, previousStart, previousEnd } = getRange(range, now, params.get('from'), params.get('to'));
    const paid = { paymentStatus: PaymentStatus.CAPTURED };

    const [
      revenue, todayRevenue, monthRevenue, orders, customers, activeProducts, downloads,
      pendingOrders, pendingPayments, previousRevenue, periodOrders, previousOrders,
      recentOrders, bestSeller, successfulPayments, failedPayments, refundSummary,
      ordersInRange, topProducts, todaySales, salesRecords, recentProducts, customersInRange,
    ] = await Promise.all([
      prisma.order.aggregate({ where: paid, _sum: { totalAmount: true } }),
      prisma.order.aggregate({ where: { ...paid, createdAt: { gte: startOfDay(now) } }, _sum: { totalAmount: true } }),
      prisma.order.aggregate({ where: { ...paid, createdAt: { gte: startOfMonth(now) } }, _sum: { totalAmount: true } }),
      prisma.order.count({ where: paid }),
      prisma.order.groupBy({ by: ['customerEmail'], where: paid }),
      prisma.product.count({ where: { status: ProductStatus.PUBLISHED } }),
      prisma.digitalDownload.aggregate({ _sum: { downloadCount: true } }),
      prisma.order.count({ where: { orderStatus: 'PENDING' } }),
      prisma.payment.count({ where: { paymentStatus: { in: [PaymentStatus.PENDING, PaymentStatus.AUTHORIZED] } } }),
      prisma.order.aggregate({ where: { ...paid, createdAt: { gte: previousStart, lt: previousEnd } }, _sum: { totalAmount: true } }),
      prisma.order.findMany({ where: { ...paid, createdAt: { gte: start, lt: end } }, select: { createdAt: true, totalAmount: true } }),
      prisma.order.count({ where: { ...paid, createdAt: { gte: previousStart, lt: previousEnd } } }),
      prisma.order.findMany({
        where: paid,
        orderBy: { createdAt: 'desc' },
        take: 8,
        select: {
          id: true,
          customerName: true,
          customerEmail: true,
          totalAmount: true,
          createdAt: true,
          orderItems: { select: { productName: true, quantity: true } },
        },
      }),
      prisma.orderItem.groupBy({
        by: ['productName'], where: { order: { paymentStatus: PaymentStatus.CAPTURED } },
        _sum: { quantity: true }, orderBy: { _sum: { quantity: 'desc' } }, take: 1,
      }),
      prisma.payment.count({ where: { paymentStatus: PaymentStatus.CAPTURED, paidAt: { gte: start, lt: end } } }),
      prisma.payment.count({ where: { paymentStatus: PaymentStatus.FAILED, createdAt: { gte: start, lt: end } } }),
      prisma.payment.aggregate({ where: { paymentStatus: PaymentStatus.REFUNDED, updatedAt: { gte: start, lt: end } }, _sum: { amount: true }, _count: true }),
      prisma.order.count({ where: { ...paid, createdAt: { gte: start, lt: end } } }),
      prisma.orderItem.groupBy({
        by: ['productName'],
        where: { order: { paymentStatus: PaymentStatus.CAPTURED, createdAt: { gte: start, lt: end } } },
        _sum: { quantity: true, totalPrice: true },
        orderBy: { _sum: { totalPrice: 'desc' } },
        take: 10,
      }),
      prisma.order.count({ where: { ...paid, createdAt: { gte: startOfDay(now) } } }),
      prisma.order.findMany({
        where: { ...paid, createdAt: { gte: start, lt: end } },
        orderBy: { createdAt: 'desc' },
        take: 100,
        select: {
          id: true,
          customerName: true,
          totalAmount: true,
          paymentStatus: true,
          createdAt: true,
          customerEmail: true,
          orderItems: { select: { productName: true, quantity: true } },
        },
      }),
      prisma.product.findMany({
        orderBy: { createdAt: 'desc' },
        take: 4,
        select: { id: true, productName: true, slug: true, category: true, price: true, status: true, createdAt: true },
      }),
      prisma.order.groupBy({ by: ['customerEmail'], where: { ...paid, createdAt: { gte: start, lt: end } } }),
    ]);

    const revenueValue = Number(revenue._sum.totalAmount ?? 0);
    const previousRevenueValue = Number(previousRevenue._sum.totalAmount ?? 0);
    const periodRevenueValue = periodOrders.reduce((total, order) => total + Number(order.totalAmount), 0);
    const buckets = new Map<string, { revenue: number; orders: number }>();
    for (const order of periodOrders) {
      const label = range === 'all'
        ? order.createdAt.toLocaleDateString('en-US', { month: 'short', year: '2-digit' })
        : range === 'year'
          ? order.createdAt.toLocaleDateString('en-US', { month: 'short' })
        : order.createdAt.toLocaleDateString('en-US', { month: 'numeric', day: 'numeric' });
      const bucket = buckets.get(label) ?? { revenue: 0, orders: 0 };
      bucket.revenue += Number(order.totalAmount);
      bucket.orders += 1;
      buckets.set(label, bucket);
    }

    const series = Array.from(buckets, ([label, value]) => ({ label, ...value }));
    return NextResponse.json({
      metrics: {
        revenue: revenueValue,
        revenueInRange: periodRevenueValue,
        todayRevenue: Number(todayRevenue._sum.totalAmount ?? 0),
        monthRevenue: Number(monthRevenue._sum.totalAmount ?? 0),
        orders,
        customers: customers.length,
        activeProducts,
        todaySales,
        customersInRange: customersInRange.length,
        downloads: downloads._sum.downloadCount ?? 0,
        pendingOrders,
        pendingPayments,
        revenueChange: percentChange(periodRevenueValue, previousRevenueValue),
        ordersChange: percentChange(periodOrders.length, previousOrders),
        averageOrder: periodOrders.length
          ? periodOrders.reduce((total, order) => total + Number(order.totalAmount), 0) / periodOrders.length
          : 0,
        successfulPayments,
        failedPayments,
        refundedPayments: refundSummary._count,
        refundedAmount: Number(refundSummary._sum.amount ?? 0),
        ordersInRange,
      },
      series,
      recentOrders,
      salesRecords,
      recentProducts,
      bestSeller: bestSeller[0]
        ? { productName: bestSeller[0].productName, quantity: bestSeller[0]._sum.quantity ?? 0 }
        : null,
      topProducts: topProducts.map((item) => ({
        productName: item.productName,
        quantity: item._sum.quantity ?? 0,
        revenue: Number(item._sum.totalPrice ?? 0),
      })),
    });
  } catch (error) {
    console.error('Admin overview query error:', error);
    return NextResponse.json({ error: 'Unable to load dashboard data.' }, { status: 500 });
  }
}
