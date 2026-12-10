import assert from 'node:assert/strict';
import test from 'node:test';
import { MAX_PDF_UPLOAD_BYTES } from '@/lib/products/learning-level';
import {
  InvalidWorkbookPdfError,
  validateWorkbookPdf,
} from './workbook-pdf-validation';

test('validates PDF headers and preserves binary bytes', () => {
  const pdf = Buffer.from('%PDF-1.7\nbinary-content');

  assert.equal(validateWorkbookPdf(pdf), pdf);
});

test('rejects invalid headers and files larger than the upload limit', () => {
  assert.throws(
    () => validateWorkbookPdf(Buffer.from('not a PDF')),
    InvalidWorkbookPdfError
  );
  assert.throws(
    () => validateWorkbookPdf(Buffer.alloc(MAX_PDF_UPLOAD_BYTES + 1, 0x41)),
    InvalidWorkbookPdfError
  );
});
