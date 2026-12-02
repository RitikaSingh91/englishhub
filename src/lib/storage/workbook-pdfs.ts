import 'server-only';
import fs from 'node:fs/promises';
import path from 'node:path';
import { WORKBOOK_PRODUCTS } from '@/data/products';
import { getSiteUrl } from '@/data/site';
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

function resolvePublicPath(filePath: string): string {
  const publicDir = path.resolve(process.cwd(), 'public');
  const resolvedPath = path.resolve(publicDir, ...filePath.split('/'));
  const relativePath = path.relative(publicDir, resolvedPath);
  if (
    !relativePath ||
    relativePath.startsWith('..') ||
    path.isAbsolute(relativePath)
  ) {
    throw new Error('Configured workbook path is invalid.');
  }
  return resolvedPath;
}

async function downloadPublicAsset(filePath: string): Promise<Buffer> {
  const encodedPath = filePath.split('/').map(encodeURIComponent).join('/');
  const response = await fetch(`${getSiteUrl()}/${encodedPath}`, {
    cache: 'no-store',
  });
  if (response.status === 404) throw new WorkbookPdfNotFoundError();
  if (!response.ok) {
    throw new Error(`Public workbook asset request failed with ${response.status}.`);
  }
  return Buffer.from(await response.arrayBuffer());
}

export async function downloadConfiguredWorkbookPdf(
  filePath: string
): Promise<Buffer> {
  if (!isConfiguredPath(filePath)) {
    throw new Error('Workbook path is not present in the product configuration.');
  }

  if (process.env.SUPABASE_URL || process.env.SUPABASE_SERVICE_ROLE_KEY) {
    try {
      return await downloadPrivatePdf(filePath);
    } catch (error) {
      if (!(error instanceof PrivatePdfNotFoundError)) throw error;
    }
  }

  try {
    return await fs.readFile(resolvePublicPath(filePath));
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
      if (process.env.NODE_ENV === 'production') {
        return downloadPublicAsset(filePath);
      }
      throw new WorkbookPdfNotFoundError();
    }
    throw error;
  }
}
