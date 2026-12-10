import 'server-only';
import type { Prisma } from '@prisma/client';
import { getPrisma } from '@/lib/db/prisma';
import {
  isValidPrivatePdfKey,
  MAX_PDF_UPLOAD_BYTES,
} from '@/lib/products/learning-level';
import {
  InvalidWorkbookPdfError,
  validateWorkbookPdf,
} from './workbook-pdf-validation';

export { InvalidWorkbookPdfError } from './workbook-pdf-validation';

export class WorkbookPdfNotFoundError extends Error {
  constructor() {
    super('Workbook PDF was not found in Neon storage.');
    this.name = 'WorkbookPdfNotFoundError';
  }
}

export async function verifyWorkbookPdfAccessible(fileKey: string): Promise<void> {
  if (!isValidPrivatePdfKey(fileKey)) {
    throw new InvalidWorkbookPdfError();
  }

  const file = await getPrisma().workbookFile.findUnique({
    where: { fileKey },
    select: { fileSize: true, mimeType: true },
  });
  if (!file) throw new WorkbookPdfNotFoundError();
  if (
    file.mimeType !== 'application/pdf' ||
    file.fileSize < 5 ||
    file.fileSize > MAX_PDF_UPLOAD_BYTES
  ) {
    throw new InvalidWorkbookPdfError();
  }
}

export async function downloadWorkbookPdf(fileKey: string): Promise<Buffer> {
  if (!isValidPrivatePdfKey(fileKey)) {
    throw new InvalidWorkbookPdfError();
  }

  const file = await getPrisma().workbookFile.findUnique({
    where: { fileKey },
    select: { fileData: true, fileSize: true, mimeType: true },
  });
  if (!file) throw new WorkbookPdfNotFoundError();
  if (
    file.mimeType !== 'application/pdf' ||
    file.fileSize !== file.fileData.byteLength
  ) {
    throw new InvalidWorkbookPdfError();
  }

  return validateWorkbookPdf(file.fileData);
}

export async function saveWorkbookPdf(
  fileKey: string,
  bytes: Uint8Array,
  originalFileName: string,
  productId?: string
): Promise<void> {
  if (!isValidPrivatePdfKey(fileKey)) {
    throw new InvalidWorkbookPdfError();
  }

  const fileData = validateWorkbookPdf(bytes);
  const fileName = originalFileName
    .replace(/^.*[\\/]/, '')
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .trim()
    .slice(0, 255);
  if (!fileName) throw new InvalidWorkbookPdfError();

  await getPrisma().workbookFile.create({
    data: {
      fileKey,
      fileName,
      mimeType: 'application/pdf',
      fileSize: fileData.byteLength,
      fileData: Uint8Array.from(fileData),
      ...(productId ? { productId } : {}),
    },
  });
}

export async function deleteWorkbookPdf(
  transaction: Prisma.TransactionClient,
  fileKey: string
): Promise<void> {
  if (!isValidPrivatePdfKey(fileKey)) {
    throw new InvalidWorkbookPdfError();
  }

  await transaction.workbookFile.deleteMany({ where: { fileKey } });
}

export async function lockWorkbookPdfForUse(
  transaction: Prisma.TransactionClient,
  fileKey: string
): Promise<void> {
  if (!isValidPrivatePdfKey(fileKey)) {
    throw new InvalidWorkbookPdfError();
  }

  const rows = await transaction.$queryRaw<{ id: string }[]>`
    SELECT "id"
    FROM "workbook_files"
    WHERE "file_key" = ${fileKey}
    FOR UPDATE
  `;
  if (!rows.length) throw new WorkbookPdfNotFoundError();
}
