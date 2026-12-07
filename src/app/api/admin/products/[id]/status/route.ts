import { ProductStatus, ProductType } from '@prisma/client';
import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth/admin';
import { getPrisma } from '@/lib/db/prisma';
import {
  areBundleComponentsPublished,
  canManageProductLifecycle,
  type ProductLifecycleAction,
  transitionProductStatus,
} from '@/lib/products/lifecycle';
import { isPrivatePdfKeyForLevel } from '@/lib/products/learning-level';
import { revalidateProductPages } from '@/lib/products/revalidation';
import {
  downloadWorkbookPdf,
  InvalidWorkbookPdfError,
  WorkbookPdfNotFoundError,
  WorkbookStorageConfigurationError,
} from '@/lib/storage/workbook-pdfs';

const lifecycleActions: ProductLifecycleAction[] = [
  'publish',
  'unpublish',
  'archive',
  'restore',
];

class LifecycleRequestError extends Error {
  constructor(
    message: string,
    readonly statusCode: number
  ) {
    super(message);
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!canManageProductLifecycle(admin.role)) {
    return NextResponse.json(
      { error: 'You do not have permission to change product publishing status.' },
      { status: 403 }
    );
  }

  const body: unknown = await request.json().catch(() => null);
  const action =
    body && typeof body === 'object' && 'action' in body &&
    typeof body.action === 'string'
      ? lifecycleActions.find((item) => item === body.action)
      : undefined;
  if (!action) {
    return NextResponse.json(
      { error: 'Choose a valid product status action.' },
      { status: 400 }
    );
  }

  const { id } = await params;
  try {
    const prisma = getPrisma();
    const current = await prisma.product.findUnique({
      where: { id },
      select: {
        slug: true,
        status: true,
        archivedFromStatus: true,
        productType: true,
        skillLevel: true,
        pdfFileKey: true,
        bundleComponents: {
          select: { product: { select: { status: true } } },
        },
      },
    });
    if (!current) {
      return NextResponse.json({ error: 'Product not found.' }, { status: 404 });
    }

    const transition = transitionProductStatus(current, action);
    if (!transition) {
      return NextResponse.json(
        { error: `Cannot ${action} a product with status ${current.status}.` },
        { status: 409 }
      );
    }

    if (transition.status === ProductStatus.PUBLISHED) {
      if (
        current.productType === ProductType.BUNDLE_PDF &&
        !areBundleComponentsPublished(
          current.bundleComponents.map(({ product }) => product.status)
        )
      ) {
        return NextResponse.json(
          { error: 'Publish every included workbook before publishing this bundle.' },
          { status: 409 }
        );
      }

      if (
        current.productType !== ProductType.BUNDLE_PDF &&
        !isPrivatePdfKeyForLevel(current.pdfFileKey, current.skillLevel)
      ) {
        return NextResponse.json(
          { error: 'Upload a valid PDF to the matching learning-level folder before publishing.' },
          { status: 400 }
        );
      }

      if (current.productType !== ProductType.BUNDLE_PDF) {
        const pdf = await downloadWorkbookPdf(current.pdfFileKey);
        if (pdf.subarray(0, 5).toString('ascii') !== '%PDF-') {
          return NextResponse.json(
            { error: 'The stored workbook file is not a valid PDF.' },
            { status: 400 }
          );
        }
      }
    }

    const updated = await prisma.$transaction(async (tx) => {
      const latest = await tx.product.findUnique({
        where: { id },
        select: {
          slug: true,
          status: true,
          archivedFromStatus: true,
          productType: true,
          skillLevel: true,
          pdfFileKey: true,
          bundleComponents: {
            select: { product: { select: { status: true } } },
          },
        },
      });
      if (!latest) {
        throw new LifecycleRequestError('Product not found.', 404);
      }

      const next = transitionProductStatus(latest, action);
      if (
        !next ||
        latest.pdfFileKey !== current.pdfFileKey ||
        latest.productType !== current.productType ||
        latest.skillLevel !== current.skillLevel
      ) {
        throw new LifecycleRequestError(
          'The product changed while this action was being processed. Refresh and try again.',
          409
        );
      }
      if (
        next.status === ProductStatus.PUBLISHED &&
        latest.productType === ProductType.BUNDLE_PDF &&
        !areBundleComponentsPublished(
          latest.bundleComponents.map(({ product }) => product.status)
        )
      ) {
        throw new LifecycleRequestError(
          'Publish every included workbook before publishing this bundle.',
          409
        );
      }

      const result = await tx.product.updateMany({
        where: { id, status: latest.status, pdfFileKey: latest.pdfFileKey },
        data: next,
      });
      if (result.count !== 1) {
        throw new LifecycleRequestError(
          'The product changed while this action was being processed. Refresh and try again.',
          409
        );
      }
      return { slug: latest.slug, ...next };
    });

    revalidateProductPages(current.slug);
    return NextResponse.json({ product: updated });
  } catch (error) {
    if (error instanceof LifecycleRequestError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode }
      );
    }
    if (error instanceof WorkbookStorageConfigurationError) {
      return NextResponse.json(
        { error: 'Private workbook storage is not configured.' },
        { status: 503 }
      );
    }
    if (error instanceof WorkbookPdfNotFoundError) {
      return NextResponse.json(
        { error: 'The stored workbook PDF could not be found.' },
        { status: 409 }
      );
    }
    if (error instanceof InvalidWorkbookPdfError) {
      return NextResponse.json(
        { error: 'The stored workbook file is not a valid PDF.' },
        { status: 400 }
      );
    }
    console.error('Product lifecycle update error:', error);
    return NextResponse.json(
      { error: 'Could not change product status.' },
      { status: 500 }
    );
  }
}
