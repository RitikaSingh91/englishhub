import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth/admin';
import { getPrisma } from '@/lib/db/prisma';
import {
  getLearningLevelFolder,
  isManagedUploadedPrivatePdfKey,
  isUploadedPrivatePdfKeyForLevel,
  MAX_PDF_UPLOAD_BYTES,
} from '@/lib/products/learning-level';
import {
  deleteWorkbookPdf,
  InvalidWorkbookPdfError,
  lockWorkbookPdfForUse,
  saveWorkbookPdf,
  WorkbookPdfNotFoundError,
} from '@/lib/storage/workbook-pdfs';

export async function POST(request: Request) {
  if (!await requireAdmin()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const requestLength = Number(request.headers.get('content-length'));
    if (
      Number.isFinite(requestLength) &&
      requestLength > MAX_PDF_UPLOAD_BYTES + 64 * 1024
    ) {
      return NextResponse.json({ error: 'PDF must be 4 MB or smaller.' }, { status: 413 });
    }

    const form = await request.formData();
    const file = form.get('file');
    const skillLevel = form.get('skillLevel');
    const folder = getLearningLevelFolder(skillLevel);
    if (!(file instanceof File)) return NextResponse.json({ error: 'PDF file is required.' }, { status: 400 });
    if (!folder) return NextResponse.json({ error: 'Select Basic, Intermediate, or Advanced before uploading.' }, { status: 400 });
    if (file.type !== 'application/pdf') return NextResponse.json({ error: 'Only PDF files are accepted.' }, { status: 400 });
    if (!file.name.toLowerCase().endsWith('.pdf')) return NextResponse.json({ error: 'Choose a PDF file.' }, { status: 400 });
    if (file.size > MAX_PDF_UPLOAD_BYTES) return NextResponse.json({ error: 'PDF must be 4 MB or smaller.' }, { status: 413 });
    if (file.size < 5) return NextResponse.json({ error: 'The uploaded file is not a valid PDF.' }, { status: 400 });

    const originalName = file.name.replace(/^.*[\\/]/, '');
    const safeName = originalName
      .replace(/\.pdf$/i, '')
      .replace(/[^a-zA-Z0-9._-]/g, '-')
      .replace(/-+/g, '-')
      .slice(0, 120) || 'workbook';
    const fileKey = `workbooks/pdf/${folder}/${randomUUID()}-${safeName}.pdf`;
    if (!isUploadedPrivatePdfKeyForLevel(fileKey, skillLevel)) {
      return NextResponse.json({ error: 'Unable to create a safe storage reference for this PDF.' }, { status: 400 });
    }
    const bytes = Buffer.from(await file.arrayBuffer());
    await saveWorkbookPdf(fileKey, bytes, originalName);
    return NextResponse.json({ fileKey, fileName: originalName, size: file.size, skillLevel });
  } catch (error) {
    if (error instanceof InvalidWorkbookPdfError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error('Admin PDF upload error:', error);
    return NextResponse.json({ error: 'Unable to upload PDF.' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  if (!await requireAdmin()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const body = await request.json().catch(() => null);
    const fileKey = body && typeof body === 'object' && typeof body.fileKey === 'string'
      ? body.fileKey
      : '';
    if (!isManagedUploadedPrivatePdfKey(fileKey)) {
      return NextResponse.json({ error: 'Only a newly uploaded workbook PDF can be cleaned up.' }, { status: 400 });
    }

    const prisma = getPrisma();
    const canDelete = await prisma.$transaction(async (tx) => {
      try {
        await lockWorkbookPdfForUse(tx, fileKey);
      } catch (error) {
        if (error instanceof WorkbookPdfNotFoundError) return true;
        throw error;
      }

      const productReference = await tx.product.findFirst({
        where: { pdfFileKey: fileKey },
        select: { id: true },
      });
      const downloadReference = await tx.digitalDownload.findFirst({
        where: { downloadUrlKey: fileKey },
        select: { id: true },
      });
      if (productReference || downloadReference) return false;

      await deleteWorkbookPdf(tx, fileKey);
      return true;
    });
    if (!canDelete) {
      return NextResponse.json(
        { error: 'This PDF is still referenced by a product or customer entitlement and cannot be removed.' },
        { status: 409 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof InvalidWorkbookPdfError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error('Admin PDF cleanup error:', error);
    return NextResponse.json({ error: 'Unable to clean up the unreferenced PDF.' }, { status: 500 });
  }
}
