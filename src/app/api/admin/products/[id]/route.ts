import { Prisma, ProductStatus } from '@prisma/client';
import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth/admin';
import { getPrisma } from '@/lib/db/prisma';
import {
  isUploadedPrivatePdfKeyForLevel,
  normalizeLearningLevel,
  isValidPrivatePdfKey,
} from '@/lib/products/learning-level';
import { revalidateProductPages } from '@/lib/products/revalidation';
import {
  downloadWorkbookPdf,
  InvalidWorkbookPdfError,
  lockWorkbookPdfForUse,
  WorkbookPdfNotFoundError,
} from '@/lib/storage/workbook-pdfs';

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!await requireAdmin()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { id } = await params;
  const product = await getPrisma().product.findUnique({ where: { id }, select: { pdfFileKey: true } });
  if (!product) return NextResponse.json({ error: 'Product not found.' }, { status: 404 });

  try {
    const filename = product.pdfFileKey.split('/').pop() ?? 'workbook.pdf';
    if (!isValidPrivatePdfKey(product.pdfFileKey)) {
      return NextResponse.json({ error: 'PDF path is not available in workbook storage.' }, { status: 404 });
    }
    const contents = await downloadWorkbookPdf(product.pdfFileKey);
    if (contents.subarray(0, 5).toString('ascii') !== '%PDF-') {
      return NextResponse.json({ error: 'Stored file is not a valid PDF.' }, { status: 400 });
    }
    return new NextResponse(new Uint8Array(contents), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `inline; filename="${filename.replace(/["\\]/g, '_')}"`,
        'Cache-Control': 'private, no-store',
      },
    });
  } catch (error) {
    if (
      error instanceof WorkbookPdfNotFoundError ||
      (error instanceof Error && 'code' in error && error.code === 'ENOENT')
    ) {
      return NextResponse.json({ error: 'PDF file is not present in private workbook storage.' }, { status: 404 });
    }
    console.error('Admin PDF download error:', error);
    return NextResponse.json({ error: 'Unable to download PDF.' }, { status: 500 });
  }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!await requireAdmin()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { id } = await params;
  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Invalid product details.' }, { status: 400 });
    }
    const raw = body as Record<string, unknown>;
    const prisma = getPrisma();
    const currentProduct = await prisma.product.findUnique({
      where: { id },
      select: {
        slug: true,
        price: true,
        originalPrice: true,
        skillLevel: true,
        productType: true,
        pdfFileKey: true,
      },
    });
    if (!currentProduct) return NextResponse.json({ error: 'Product not found.' }, { status: 404 });
    if (raw.status !== undefined || raw.isActive !== undefined) {
      return NextResponse.json({ error: 'Use the product status controls to change publication state.' }, { status: 400 });
    }
    const data: Record<string, unknown> = {};
    if (raw.productName !== undefined) {
      if (typeof raw.productName !== 'string' || !raw.productName.trim() || raw.productName.trim().length > 180) {
        return NextResponse.json({ error: 'Enter a valid product title.' }, { status: 400 });
      }
      data.productName = raw.productName.trim();
    }
    if (raw.slug !== undefined) {
      const slug = typeof raw.slug === 'string'
        ? raw.slug.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
        : '';
      if (!slug) return NextResponse.json({ error: 'Enter a valid product title.' }, { status: 400 });
      if (slug.length > 180) return NextResponse.json({ error: 'Product slug is too long.' }, { status: 400 });
      const duplicate = await prisma.product.findUnique({ where: { slug }, select: { id: true } });
      if (duplicate && duplicate.id !== id) {
        return NextResponse.json({ error: 'A product with this title or slug already exists.' }, { status: 409 });
      }
      data.slug = slug;
    }
    if (raw.description !== undefined) {
      if (typeof raw.description !== 'string' || !raw.description.trim() || raw.description.trim().length > 2000) {
        return NextResponse.json({ error: 'Enter a valid product description.' }, { status: 400 });
      }
      data.description = raw.description.trim();
    }
    if (raw.category !== undefined) {
      const categories = ['Grammar', 'Vocabulary', 'Speaking', 'Writing', 'Reading', 'Other'];
      if (typeof raw.category !== 'string' || !categories.includes(raw.category)) return NextResponse.json({ error: 'Select a valid PDF category.' }, { status: 400 });
      data.category = raw.category;
    }
    const sellingPrice = Number(raw.price ?? currentProduct.price);
    const originalPrice = Number(raw.originalPrice ?? currentProduct.originalPrice);
    if ((raw.price !== undefined || raw.originalPrice !== undefined) && (!Number.isFinite(sellingPrice) || sellingPrice <= 0 || !Number.isFinite(originalPrice) || originalPrice < sellingPrice)) {
      return NextResponse.json({ error: 'Original price must be at least the selling price.' }, { status: 400 });
    }
    if (raw.price !== undefined) {
      data.price = sellingPrice;
    }
    if (raw.originalPrice !== undefined) {
      data.originalPrice = originalPrice;
    }
    if (raw.productImage !== undefined) {
      if (raw.productImage !== null && typeof raw.productImage !== 'string') {
        return NextResponse.json({ error: 'Product image must be a URL or empty.' }, { status: 400 });
      }
      data.productImage = typeof raw.productImage === 'string' && raw.productImage.trim() ? raw.productImage.trim() : null;
    }

    const productType = raw.productType ?? currentProduct.productType;
    if (productType !== 'WORKBOOK_PDF' && productType !== 'BUNDLE_PDF') {
      return NextResponse.json({ error: 'Select a valid product type.' }, { status: 400 });
    }
    const requestedLevel = typeof raw.skillLevel === 'string' ? raw.skillLevel : currentProduct.skillLevel;
    const skillLevel = normalizeLearningLevel(requestedLevel);
    if (!skillLevel || (productType === 'BUNDLE_PDF' ? skillLevel !== 'ALL_LEVELS' : skillLevel === 'ALL_LEVELS')) {
      return NextResponse.json({ error: 'Select a learning level that matches the product type.' }, { status: 400 });
    }
    const currentLevel = normalizeLearningLevel(currentProduct.skillLevel);
    const pdfFileKey = typeof raw.pdfFileKey === 'string' ? raw.pdfFileKey : currentProduct.pdfFileKey;
    const pdfFileChanged = pdfFileKey !== currentProduct.pdfFileKey;
    if (skillLevel !== currentLevel && !pdfFileChanged) {
      return NextResponse.json({ error: 'Upload the PDF again when changing its learning level so it is stored in the matching folder.' }, { status: 400 });
    }
    if (raw.pdfFileKey !== undefined && typeof raw.pdfFileKey !== 'string') {
      return NextResponse.json({ error: 'Choose a PDF from private workbook storage.' }, { status: 400 });
    }
    if (pdfFileChanged) {
      if (!isValidPrivatePdfKey(pdfFileKey)) {
        return NextResponse.json({ error: 'Choose a PDF from private workbook storage.' }, { status: 400 });
      }
      if (productType === 'WORKBOOK_PDF' && !isUploadedPrivatePdfKeyForLevel(pdfFileKey, skillLevel)) {
        return NextResponse.json({ error: 'Upload the PDF into the selected private learning-level folder before saving.' }, { status: 400 });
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
      data.pdfFileKey = pdfFileKey;
    }
    if (raw.productType !== undefined) data.productType = productType;
    if (raw.skillLevel !== undefined || currentLevel !== skillLevel) data.skillLevel = skillLevel;
    if (Array.isArray(raw.bundleProductIds)) {
      const rawComponentIds: unknown[] = raw.bundleProductIds;
      const componentIds = Array.from(new Set(rawComponentIds.filter((productId): productId is string => typeof productId === 'string')));
      if (componentIds.includes(id)) return NextResponse.json({ error: 'A bundle cannot include itself.' }, { status: 400 });
      if (componentIds.length) {
        const available = await prisma.product.count({
          where: { id: { in: componentIds }, status: ProductStatus.PUBLISHED },
        });
        if (available !== componentIds.length) return NextResponse.json({ error: 'One or more selected bundle products are unavailable.' }, { status: 400 });
      }
      const product = await prisma.$transaction(async (tx) => {
        if (pdfFileChanged) {
          await lockWorkbookPdfForUse(tx, pdfFileKey);
        }
        await tx.productBundleItem.deleteMany({ where: { bundleId: id } });
        await tx.product.update({ where: { id }, data });
        if (pdfFileChanged) {
          await tx.workbookFile.updateMany({
            where: { fileKey: pdfFileKey, productId: null },
            data: { productId: id },
          });
        }
        if (componentIds.length) {
          await tx.productBundleItem.createMany({ data: componentIds.map((productId) => ({ bundleId: id, productId })) });
        }
        return tx.product.findUniqueOrThrow({ where: { id }, include: { bundleComponents: { include: { product: true } } } });
      });
      revalidateProductPages(currentProduct.slug, product.slug);
      return NextResponse.json({ product });
    }
    const product = await prisma.$transaction(async (tx) => {
      if (pdfFileChanged) {
        await lockWorkbookPdfForUse(tx, pdfFileKey);
      }
      const updated = await tx.product.update({ where: { id }, data });
      if (pdfFileChanged) {
        await tx.workbookFile.updateMany({
          where: { fileKey: pdfFileKey, productId: null },
          data: { productId: id },
        });
      }
      return updated;
    });
    revalidateProductPages(currentProduct.slug, product.slug);
    return NextResponse.json({ product });
  } catch (error) {
    if (error instanceof WorkbookPdfNotFoundError) {
      return NextResponse.json({ error: 'The selected PDF is not stored in Neon.' }, { status: 400 });
    }
    if (error instanceof InvalidWorkbookPdfError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return NextResponse.json({ error: 'A product with this title or slug already exists.' }, { status: 409 });
    }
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
        status: ProductStatus.DRAFT,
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
      return NextResponse.json({ error: 'This product has purchase or bundle history and cannot be permanently deleted. Unpublish it instead to remove it from the website while preserving customer access.' }, { status: 409 });
    }
    await prisma.product.delete({ where: { id } });
    revalidateProductPages(product.slug);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Delete product error:', error);
    return NextResponse.json({ error: 'Could not delete product.' }, { status: 500 });
  }
}
