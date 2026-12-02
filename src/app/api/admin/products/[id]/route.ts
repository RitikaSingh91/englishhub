import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth/admin';
import { getPrisma } from '@/lib/db/prisma';
import { downloadPrivatePdf, PrivatePdfNotFoundError } from '@/lib/storage/private-pdfs';

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!await requireAdmin()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { id } = await params;
  const product = await getPrisma().product.findUnique({ where: { id }, select: { pdfFileKey: true } });
  if (!product) return NextResponse.json({ error: 'Product not found.' }, { status: 404 });

  try {
    const filename = product.pdfFileKey.split('/').pop() ?? 'workbook.pdf';
    const contents = await downloadPrivatePdf(product.pdfFileKey);
    return new NextResponse(new Uint8Array(contents), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${filename.replace(/["\\]/g, '_')}"`,
        'Cache-Control': 'private, no-store',
      },
    });
  } catch (error) {
    if (error instanceof PrivatePdfNotFoundError) {
      return NextResponse.json({ error: 'PDF file is not present in the configured private storage.' }, { status: 404 });
    }
    console.error('Admin PDF download error:', error);
    return NextResponse.json({ error: 'Unable to download PDF.' }, { status: 500 });
  }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!await requireAdmin()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { id } = await params;
  try {
    const body = await request.json();
    const prisma = getPrisma();
    const currentProduct = await prisma.product.findUnique({ where: { id }, select: { price: true, originalPrice: true } });
    if (!currentProduct) return NextResponse.json({ error: 'Product not found.' }, { status: 404 });
    const data: Record<string, unknown> = {};
    if (body.productName !== undefined) data.productName = String(body.productName).trim();
    if (body.slug !== undefined) data.slug = String(body.slug).trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    if (body.description !== undefined) data.description = String(body.description);
    if (body.category !== undefined) {
      const categories = ['Grammar', 'Vocabulary', 'Speaking', 'Writing', 'Reading', 'Other'];
      if (!categories.includes(String(body.category))) return NextResponse.json({ error: 'Select a valid PDF category.' }, { status: 400 });
      data.category = String(body.category).trim();
    }
    const sellingPrice = Number(body.price ?? currentProduct.price);
    const originalPrice = Number(body.originalPrice ?? currentProduct.originalPrice);
    if ((body.price !== undefined || body.originalPrice !== undefined) && (!Number.isFinite(sellingPrice) || sellingPrice < 0 || !Number.isFinite(originalPrice) || originalPrice < sellingPrice)) {
      return NextResponse.json({ error: 'Original price must be at least the selling price.' }, { status: 400 });
    }
    if (body.price !== undefined) {
      data.price = sellingPrice;
    }
    if (body.originalPrice !== undefined) {
      data.originalPrice = originalPrice;
    }
    if (body.productImage !== undefined) data.productImage = body.productImage ? String(body.productImage) : null;
    if (body.pdfFileKey !== undefined) data.pdfFileKey = String(body.pdfFileKey);
    if (body.isActive !== undefined) data.isActive = Boolean(body.isActive);
    if (body.productType !== undefined) data.productType = body.productType;
    if (body.skillLevel !== undefined) {
      const skillLevels = ['BASIC', 'INTERMEDIATE', 'ADVANCED', 'BASIC_TO_INTERMEDIATE', 'INTERMEDIATE_TO_ADVANCED', 'ALL_LEVELS'] as const;
      if (!skillLevels.some((level) => level === body.skillLevel)) return NextResponse.json({ error: 'Select a valid learning level.' }, { status: 400 });
      data.skillLevel = body.skillLevel;
    }
    if (Array.isArray(body.bundleProductIds)) {
      const rawComponentIds: unknown[] = body.bundleProductIds;
      const componentIds = Array.from(new Set(rawComponentIds.filter((productId): productId is string => typeof productId === 'string')));
      if (componentIds.includes(id)) return NextResponse.json({ error: 'A bundle cannot include itself.' }, { status: 400 });
      if (componentIds.length) {
        const available = await prisma.product.count({ where: { id: { in: componentIds }, isActive: true } });
        if (available !== componentIds.length) return NextResponse.json({ error: 'One or more selected bundle products are unavailable.' }, { status: 400 });
      }
      const product = await prisma.$transaction(async (tx) => {
        await tx.productBundleItem.deleteMany({ where: { bundleId: id } });
        await tx.product.update({ where: { id }, data });
        if (componentIds.length) {
          await tx.productBundleItem.createMany({ data: componentIds.map((productId) => ({ bundleId: id, productId })) });
        }
        return tx.product.findUniqueOrThrow({ where: { id }, include: { bundleComponents: { include: { product: true } } } });
      });
      return NextResponse.json({ product });
    }
    const product = await prisma.product.update({ where: { id }, data });
    return NextResponse.json({ product });
  } catch (error) {
    console.error('Update product error:', error);
    return NextResponse.json({ error: 'Could not update product.' }, { status: 500 });
  }
}

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!await requireAdmin()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { id } = await params;
  try {
    const prisma = getPrisma();
    const product = await prisma.product.findUnique({ where: { id } });
    if (!product) return NextResponse.json({ error: 'Product not found.' }, { status: 404 });
    const copy = await prisma.product.create({
      data: {
        productName: `${product.productName} (copy)`,
        slug: `${product.slug}-copy-${Date.now().toString(36)}`,
        description: product.description,
        productType: product.productType,
        skillLevel: product.skillLevel,
        category: product.category,
        price: product.price,
        originalPrice: product.originalPrice,
        currency: product.currency,
        productImage: product.productImage,
        pdfFileKey: product.pdfFileKey,
        isActive: false,
        ...(product.productType === 'BUNDLE_PDF' ? {
          bundleComponents: {
            create: (await prisma.productBundleItem.findMany({ where: { bundleId: id }, select: { productId: true } }))
              .map(({ productId }) => ({ product: { connect: { id: productId } } })),
          },
        } : {}),
      },
    });
    return NextResponse.json({ product: copy }, { status: 201 });
  } catch (error) {
    console.error('Duplicate product error:', error);
    return NextResponse.json({ error: 'Could not duplicate product.' }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!await requireAdmin()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { id } = await params;
  try {
    const prisma = getPrisma();
    const product = await prisma.product.findUnique({
      where: { id },
      include: { _count: { select: { orderItems: true, digitalDownloads: true, bundleComponents: true, includedInBundle: true } } },
    });
    if (!product) return NextResponse.json({ error: 'Product not found.' }, { status: 404 });
    if (Object.values(product._count).some((count) => count > 0)) {
      return NextResponse.json({ error: 'This product has purchase or bundle history. Archive it instead to preserve customer access.' }, { status: 409 });
    }
    await prisma.product.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Delete product error:', error);
    return NextResponse.json({ error: 'Could not delete product.' }, { status: 500 });
  }
}
