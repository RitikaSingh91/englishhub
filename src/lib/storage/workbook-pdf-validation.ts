import { MAX_PDF_UPLOAD_BYTES } from '@/lib/products/learning-level';

export class InvalidWorkbookPdfError extends Error {
  constructor() {
    super('The file must be a valid PDF no larger than 4 MB.');
    this.name = 'InvalidWorkbookPdfError';
  }
}

export function validateWorkbookPdf(bytes: Uint8Array): Buffer {
  if (
    bytes.byteLength < 5 ||
    bytes.byteLength > MAX_PDF_UPLOAD_BYTES ||
    Buffer.from(bytes.subarray(0, 5)).toString('ascii') !== '%PDF-'
  ) {
    throw new InvalidWorkbookPdfError();
  }
  return Buffer.isBuffer(bytes) ? bytes : Buffer.from(bytes);
}
