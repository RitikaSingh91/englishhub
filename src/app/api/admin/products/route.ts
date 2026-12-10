import { Prisma, ProductStatus } from '@prisma/client';
import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth/admin';
import { getPrisma } from '@/lib/db/prisma';
import { canManageProductLifecycle } from '@/lib/products/lifecycle';
import {
  PUBLISHABLE_LEARNING_LEVELS,
  isUploadedPrivatePdfKeyForLevel,
  isValidPrivatePdfKey,
} from '@/lib/products/learning-level';
import { revalidateProductPages } from '@/lib/products/revalidation';
import {
  downloadWorkbookPdf,
  InvalidWorkbookPdfError,
  lockWorkbookPdfForUse,
  WorkbookPdfNotFoundError,
} from '@/lib/storage/workbook-pdfs';

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const prisma = getPrisma();
    const products = await prisma.product.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        _count: {
          select: {
            orderItems: true,
            digitalDownloads: true,
            bundleComponents: true,
            includedInBundle: true,
          },
        },
        bundleComponents: { select: { productId: true, product: { select: { productName: true } } } },
      },
    });
    return NextResponse.json(
      { products, canManageLifecycle: canManageProductLifecycle(admin.role) },
      { headers: { 'Cache-Control': 'private, no-store' } }
    );
  } catch (error) {
    console.error('Admin products query error:', error);
    return NextResponse.json({ error: 'Unable to load products.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Invalid product details.' }, { status: 400 });
    }
    const raw = body as Record<string, unknown>;
    const productName = typeof raw.productName === 'string' ? raw.productName.trim() : '';
    const description = typeof raw.description === 'string' ? raw.description.trim() : '';
    const slug = typeof raw.slug === 'string'
      ? raw.slug.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
      : '';
    const pdfFileKey = typeof raw.pdfFileKey === 'string' ? raw.pdfFileKey : '';
    const price = Number(body.price);
    const originalPrice = Number(body.originalPrice);
    if (!productName || productName.length > 180 || !slug || slug.length > 180 || !description || description.length > 2000 || !pdfFileKey || !Number.isFinite(price) || price <= 0 || !Number.isFinite(originalPrice) || originalPrice < price) {
      return NextResponse.json({ error: 'Enter a name, description, PDF file, valid prices, and an original price no lower than the selling price.' }, { status: 400 });
    }
    if (!isValidPrivatePdfKey(pdfFileKey)) {
      return NextResponse.json({ error: 'Choose a PDF from private workbook storage.' }, { status: 400 });
    }
    const categories = ['Grammar', 'Vocabulary', 'Speaking', 'Writing', 'Reading', 'Other'];
    const category = typeof raw.category === 'string' ? raw.category.trim() : 'Other';
    if (!categories.includes(category)) {
      return NextResponse.json({ error: 'Select a valid PDF category.' }, { status: 400 });
    }
    const productType = raw.productType === undefined ? 'WORKBOOK_PDF' : raw.productType;
    if (productType !== 'WORKBOOK_PDF' && productType !== 'BUNDLE_PDF') {
      return NextResponse.json({ error: 'Select a valid product type.' }, { status: 400 });
    }
    const allowedLevels = productType === 'BUNDLE_PDF'
      ? ['ALL_LEVELS'] as const
      : PUBLISHABLE_LEARNING_LEVELS.map(({ value }) => value);
    const skillLevel = allowedLevels.find((level) => level === raw.skillLevel);
    if (!skillLevel) return NextResponse.json({ error: 'Select a valid learning level.' }, { status: 400 });
    if (productType === 'WORKBOOK_PDF' && !isUploadedPrivatePdfKeyForLevel(pdfFileKey, skillLevel)) {
      return NextResponse.json({ error: 'Upload the PDF into the selected private learning-level folder before publishing.' }, { status: 400 });
    }
    const rawComponentIds: unknown[] = Array.isArray(body.bundleProductIds) ? body.bundleProductIds : [];
    const componentIds = Array.from(new Set(rawComponentIds.filter((id): id is string => typeof id === 'string')));
    if (productType === 'BUNDLE_PDF' && componentIds.length < 1) {
      return NextResponse.json({ error: 'Select at least one product included in this bundle.' }, { status: 400 });
    }
    if (productType !== 'BUNDLE_PDF' && componentIds.length) {
      return NextResponse.json({ error: 'Only bundles can include other products.' }, { status: 400 });
    }
    if (raw.status !== undefined && raw.status !== ProductStatus.DRAFT) {
      return NextResponse.json({ error: 'New products must be saved as a draft before they can be published.' }, { status: 400 });
    }
    if (raw.isActive !== undefined) {
      return NextResponse.json({ error: 'Use the product status field to set publication state.' }, { status: 400 });
    }

    const prisma = getPrisma();
    if (await prisma.product.findUnique({ where: { slug }, select: { id: true } })) {
      return NextResponse.json(
        { error: 'A product with this title or slug already exists. Edit the existing product instead.' },
        { status: 409 }
      );
    }
    try {
      await downloadWorkbookPdf(pdfFileKey);
    } catch (error) {
      if (error instanceof WorkbookPdfNotFoundError) {
        return NextResponse.json({ error: 'The uploaded PDF could not be found in private workbook storage.' }, { status: 400 });
      }
      if (error instanceof InvalidWorkbookPdfError) {
        return NextResponse.json({ error: 'The selected file is not a valid PDF.' }, { status: 400 });
      }
      throw error;
    }
    if (componentIds.length) {
      const available = await prisma.product.count({
        where: { id: { in: componentIds }, status: ProductStatus.PUBLISHED },
      });
      if (available !== componentIds.length) return NextResponse.json({ error: 'One or more selected bundle products are unavailable.' }, { status: 400 });
    }

    const product = await prisma.$transaction(async (tx) => {
      await lockWorkbookPdfForUse(tx, pdfFileKey);
      const created = await tx.product.create({ data: {
        productName,
        slug,
        description,
        productType,
        skillLevel,
        category,
        price,
        originalPrice,
        productImage: typeof raw.productImage === 'string' && raw.productImage.trim() ? raw.productImage.trim() : null,
        pdfFileKey,
        status: ProductStatus.DRAFT,
        ...(componentIds.length ? {
          bundleComponents: {
            create: componentIds.map((productId: string) => ({ product: { connect: { id: productId } } })),
          },
        } : {}),
      } });
      await tx.workbookFile.updateMany({
        where: { fileKey: pdfFileKey, productId: null },
        data: { productId: created.id },
      });
      return created;
    });
    revalidateProductPages(product.slug);
    return NextResponse.json({ product }, { status: 201 });
  } catch (error) {
    if (error instanceof WorkbookPdfNotFoundError) {
      return NextResponse.json({ error: 'The uploaded PDF could not be found in Neon storage.' }, { status: 400 });
    }
    if (error instanceof InvalidWorkbookPdfError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return NextResponse.json(
        { error: 'A product with this title or slug already exists. Edit the existing product instead.' },
        { status: 409 }
      );
    }
    console.error('Create product error:', error);
    return NextResponse.json({ error: 'Could not create product.' }, { status: 500 });
  }
}
