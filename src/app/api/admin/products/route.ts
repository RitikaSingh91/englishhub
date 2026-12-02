import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth/admin';
import { getPrisma } from '@/lib/db/prisma';

export async function GET() {
  if (!await requireAdmin()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const prisma = getPrisma();
    const products = await prisma.product.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        _count: { select: { orderItems: true, digitalDownloads: true } },
        bundleComponents: { select: { productId: true, product: { select: { productName: true } } } },
      },
    });
    return NextResponse.json({ products });
  } catch (error) {
    console.error('Admin products query error:', error);
    return NextResponse.json({ error: 'Unable to load products.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  if (!await requireAdmin()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const body = await request.json();
    const productName = String(body.productName || '').trim();
    const slug = String(body.slug || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const price = Number(body.price);
    const originalPrice = Number(body.originalPrice);
    if (!productName || !slug || !body.description || !body.pdfFileKey || !Number.isFinite(price) || price < 0 || !Number.isFinite(originalPrice) || originalPrice < price) {
      return NextResponse.json({ error: 'Enter a name, description, PDF file, valid prices, and an original price no lower than the selling price.' }, { status: 400 });
    }
    const categories = ['Grammar', 'Vocabulary', 'Speaking', 'Writing', 'Reading', 'Other'];
    if (body.category !== undefined && !categories.includes(String(body.category))) {
      return NextResponse.json({ error: 'Select a valid PDF category.' }, { status: 400 });
    }
    const productType = body.productType === 'BUNDLE_PDF' ? 'BUNDLE_PDF' : 'WORKBOOK_PDF';
    const skillLevels = ['BASIC', 'INTERMEDIATE', 'ADVANCED', 'BASIC_TO_INTERMEDIATE', 'INTERMEDIATE_TO_ADVANCED', 'ALL_LEVELS'] as const;
    const skillLevel = skillLevels.find((level) => level === body.skillLevel);
    if (!skillLevel) return NextResponse.json({ error: 'Select a valid learning level.' }, { status: 400 });
    const rawComponentIds: unknown[] = Array.isArray(body.bundleProductIds) ? body.bundleProductIds : [];
    const componentIds = Array.from(new Set(rawComponentIds.filter((id): id is string => typeof id === 'string')));
    if (productType === 'BUNDLE_PDF' && componentIds.length < 1) {
      return NextResponse.json({ error: 'Select at least one product included in this bundle.' }, { status: 400 });
    }

    const prisma = getPrisma();
    if (componentIds.length) {
      const available = await prisma.product.count({ where: { id: { in: componentIds }, isActive: true } });
      if (available !== componentIds.length) return NextResponse.json({ error: 'One or more selected bundle products are unavailable.' }, { status: 400 });
    }

    const product = await prisma.product.create({ data: {
      productName,
      slug,
      description: String(body.description),
      productType,
      skillLevel,
      category: String(body.category || 'Other').trim(),
      price,
      originalPrice,
      productImage: body.productImage ? String(body.productImage) : null,
      pdfFileKey: String(body.pdfFileKey),
      isActive: body.isActive !== false,
      ...(componentIds.length ? {
        bundleComponents: {
          create: componentIds.map((productId: string) => ({ product: { connect: { id: productId } } })),
        },
      } : {}),
    } });
    return NextResponse.json({ product }, { status: 201 });
  } catch (error) {
    console.error('Create product error:', error);
    return NextResponse.json({ error: 'Could not create product.' }, { status: 500 });
  }
}
