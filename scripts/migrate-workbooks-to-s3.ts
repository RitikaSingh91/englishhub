import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
dotenv.config();
import fs from 'node:fs/promises';
import path from 'node:path';
import {
  isValidPrivatePdfKey,
} from '../src/lib/products/learning-level';
import { saveWorkbookPdf } from '../src/lib/storage/workbook-pdfs';

async function findPdfFiles(directory: string): Promise<string[]> {
  const entries = await fs.readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(entries.map(async (entry) => {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) return findPdfFiles(fullPath);
    return entry.isFile() && entry.name.toLowerCase().endsWith('.pdf')
      ? [fullPath]
      : [];
  }));
  return nested.flat();
}

async function main() {
  if (process.env.WORKBOOK_STORAGE_DRIVER?.trim().toLowerCase() !== 's3') {
    throw new Error('Set WORKBOOK_STORAGE_DRIVER=s3 before uploading private workbooks.');
  }

  const privateRoot = path.join(process.cwd(), 'private');
  const workbookRoot = path.join(privateRoot, 'workbooks', 'pdf');
  const files = await findPdfFiles(workbookRoot);
  if (!files.length) throw new Error('No local workbook PDFs were found to migrate.');

  for (const fullPath of files) {
    const fileKey = path.relative(privateRoot, fullPath).split(path.sep).join('/');
    if (!isValidPrivatePdfKey(fileKey)) {
      throw new Error(`The local file is outside the allowed workbook categories: ${path.basename(fullPath)}`);
    }
    const bytes = await fs.readFile(fullPath);
    await saveWorkbookPdf(fileKey, bytes);
    console.log(`Uploaded ${fileKey}`);
  }

  console.log(`Uploaded ${files.length} private workbook PDF(s). Local copies were preserved.`);
}

main().catch((error: unknown) => {
  console.error('Private workbook storage migration failed:', error);
  process.exitCode = 1;
});
