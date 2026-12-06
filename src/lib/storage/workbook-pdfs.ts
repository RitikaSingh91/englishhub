import 'server-only';
import { WORKBOOK_PRODUCTS } from '@/data/products';
import {
  downloadPrivatePdf,
  PrivatePdfNotFoundError,
} from '@/lib/storage/private-pdfs';

export class WorkbookPdfNotFoundError extends Error {
  constructor() {
    super('Configured workbook PDF was not found.');
    this.name = 'WorkbookPdfNotFoundError';
  }
}

function isConfiguredPath(filePath: string): boolean {
  return WORKBOOK_PRODUCTS.some((product) =>
    product.files.some((file) => file.filePath === filePath)
  );
}

export async function downloadConfiguredWorkbookPdf(
  filePath: string
): Promise<Buffer> {
  if (!isConfiguredPath(filePath)) {
    throw new Error('Workbook path is not present in the product configuration.');
  }

  try {
    return await downloadPrivatePdf(filePath);
  } catch (error) {
    if (error instanceof PrivatePdfNotFoundError) {
      throw new WorkbookPdfNotFoundError();
    }
    throw error;
  }
}
