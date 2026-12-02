import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth/admin';
import { getPrisma } from '@/lib/db/prisma';

export async function GET() {
  if (!await requireAdmin()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const coupons = await getPrisma().coupon.findMany({ orderBy: { createdAt: 'desc' } });
    return NextResponse.json({ coupons });
  } catch (error) {
    console.error('Admin coupons query error:', error);
    return NextResponse.json({ error: 'Unable to load coupons.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  if (!await requireAdmin()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const body = await request.json();
    const couponCode = typeof body.couponCode === 'string' ? body.couponCode.trim().toUpperCase() : '';
    const discountValue = Number(body.discountValue);
    const minimumOrderAmount = Number(body.minimumOrderAmount ?? 0);
    const usageLimit = body.usageLimit === null || body.usageLimit === undefined || body.usageLimit === '' ? null : Number(body.usageLimit);
    const expiresAt = body.expiresAt ? new Date(body.expiresAt) : null;
    if (!/^[A-Z0-9_-]{3,40}$/.test(couponCode)) return NextResponse.json({ error: 'Coupon codes must be 3–40 letters, numbers, dashes, or underscores.' }, { status: 400 });
    if (!Number.isFinite(discountValue) || discountValue <= 0 || !Number.isFinite(minimumOrderAmount) || minimumOrderAmount < 0) {
      return NextResponse.json({ error: 'Enter valid discount and minimum order amounts.' }, { status: 400 });
    }
    if (body.discountType === 'PERCENTAGE' && discountValue > 100) return NextResponse.json({ error: 'Percentage discount cannot exceed 100%.' }, { status: 400 });
    if (usageLimit !== null && (!Number.isInteger(usageLimit) || usageLimit < 1)) return NextResponse.json({ error: 'Usage limit must be a positive whole number.' }, { status: 400 });
    if (expiresAt && Number.isNaN(expiresAt.getTime())) return NextResponse.json({ error: 'Enter a valid expiry date.' }, { status: 400 });

    const coupon = await getPrisma().coupon.create({
      data: {
        couponCode,
        discountType: body.discountType === 'FIXED_AMOUNT' ? 'FIXED_AMOUNT' : 'PERCENTAGE',
        discountValue,
        minimumOrderAmount,
        usageLimit,
        startsAt: new Date(),
        expiresAt,
        isActive: true,
      },
    });
    return NextResponse.json({ coupon }, { status: 201 });
  } catch (error) {
    console.error('Admin coupon create error:', error);
    return NextResponse.json({ error: 'Could not create coupon. Check that the code is not already in use.' }, { status: 500 });
  }
}
