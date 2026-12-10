import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
dotenv.config();
import fs from 'node:fs/promises';
import path from 'node:path';
import { PrismaNeon } from '@prisma/adapter-neon';
import { PrismaClient, ProductType } from '@prisma/client';
import {
  isValidPrivatePdfKey,
  MAX_PDF_UPLOAD_BYTES,
} from '../src/lib/products/learning-level';
import { validateWorkbookPdf } from '../src/lib/storage/workbook-pdf-validation';

const connectionString = process.env.DIRECT_URL ?? process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error('DATABASE_URL is required to migrate workbook PDFs into Neon.');
}

const prisma = new PrismaClient({
  adapter: new PrismaNeon({ connectionString }),
});

async function main() {
  const [products, downloads] = await Promise.all([
    prisma.product.findMany({
      select: {
        id: true,
        productType: true,
        pdfFileKey: true,
      },
    }),
    prisma.digitalDownload.findMany({
      select: {
        productId: true,
        downloadUrlKey: true,
      },
    }),
  ]);

  const productOwners = new Map<string, string>();
  const orderedProducts = [
    ...products.filter(({ productType }) => productType !== ProductType.BUNDLE_PDF),
    ...products.filter(({ productType }) => productType === ProductType.BUNDLE_PDF),
  ];
  for (const product of orderedProducts) {
    if (isValidPrivatePdfKey(product.pdfFileKey) && !productOwners.has(product.pdfFileKey)) {
      productOwners.set(product.pdfFileKey, product.id);
    }
  }
  for (const download of downloads) {
    if (
      isValidPrivatePdfKey(download.downloadUrlKey) &&
      !productOwners.has(download.downloadUrlKey)
    ) {
      productOwners.set(download.downloadUrlKey, download.productId);
    }
  }

  const keys = new Set([
    ...products.map(({ pdfFileKey }) => pdfFileKey),
    ...downloads.map(({ downloadUrlKey }) => downloadUrlKey),
  ]);
  const files: { fileKey: string; filePath: string; fileName: string; fileSize: number; productId?: string }[] = [];
  const missing: string[] = [];
  const privateRoot = path.resolve(process.cwd(), 'private');

  for (const fileKey of keys) {
    if (!isValidPrivatePdfKey(fileKey)) {
      missing.push(`${fileKey} (invalid private PDF key)`);
      continue;
    }
    const filePath = path.resolve(privateRoot, ...fileKey.split('/'));
    const relative = path.relative(privateRoot, filePath);
    if (relative.startsWith('..') || path.isAbsolute(relative)) {
      missing.push(`${fileKey} (outside private storage)`);
      continue;
    }
    try {
      const info = await fs.stat(filePath);
      if (!info.isFile() || info.size < 5 || info.size > MAX_PDF_UPLOAD_BYTES) {
        missing.push(`${fileKey} (invalid size or not a file)`);
        continue;
      }
      const handle = await fs.open(filePath, 'r');
      let validHeader = false;
      try {
        const header = Buffer.alloc(5);
        const { bytesRead } = await handle.read(header, 0, header.length, 0);
        validHeader = bytesRead === 5 && header.toString('ascii') === '%PDF-';
      } finally {
        await handle.close();
      }
      if (!validHeader) {
        missing.push(`${fileKey} (invalid PDF header)`);
        continue;
      }
      files.push({
        fileKey,
        filePath,
        fileName: path.posix.basename(fileKey),
        fileSize: info.size,
        ...(productOwners.has(fileKey)
          ? { productId: productOwners.get(fileKey) }
          : {}),
      });
    } catch (error) {
      if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
        missing.push(`${fileKey} (local file missing)`);
        continue;
      }
      throw error;
    }
  }

  if (missing.length) {
    console.error('PDF migration stopped; no database rows were changed. Missing or invalid files:');
    for (const fileKey of missing) console.error(`- ${fileKey}`);
    process.exitCode = 1;
    return;
  }

  const preparedFiles: {
    fileKey: string;
    fileName: string;
    fileSize: number;
    fileData: Buffer;
    productId?: string;
  }[] = [];
  for (const file of files) {
    preparedFiles.push({
      fileKey: file.fileKey,
      fileName: file.fileName,
      fileSize: file.fileSize,
      fileData: validateWorkbookPdf(await fs.readFile(file.filePath)),
      ...(file.productId ? { productId: file.productId } : {}),
    });
  }

  const result = await prisma.$transaction(async (tx) => {
    let inserted = 0;
    let alreadyPresent = 0;
    let totalBytes = 0;

    for (const file of preparedFiles) {
      const fileData = file.fileData;
      const existing = await tx.workbookFile.findUnique({
        where: { fileKey: file.fileKey },
        select: { productId: true, fileSize: true, fileData: true },
      });
      if (existing) {
        if (
          existing.fileSize !== fileData.byteLength ||
          !Buffer.from(existing.fileData).equals(fileData)
        ) {
          throw new Error(`Existing Neon binary does not match local file ${file.fileKey}.`);
        }
        if (!existing.productId && file.productId) {
          await tx.workbookFile.update({
            where: { fileKey: file.fileKey },
            data: { productId: file.productId },
          });
        }
        alreadyPresent += 1;
        totalBytes += fileData.byteLength;
        continue;
      }

      await tx.workbookFile.create({
        data: {
          fileKey: file.fileKey,
          fileName: file.fileName,
          mimeType: 'application/pdf',
          fileSize: fileData.byteLength,
          fileData: Uint8Array.from(fileData),
          ...(file.productId ? { productId: file.productId } : {}),
        },
      });
      inserted += 1;
      totalBytes += fileData.byteLength;
    }

    return { inserted, alreadyPresent, totalBytes };
  });

  console.log('Local workbook PDF migration completed.');
  console.log(JSON.stringify({ fileCount: files.length, ...result }, null, 2));
}

main()
  .catch((error: unknown) => {
    console.error(
      'Local workbook PDF migration failed:',
      error instanceof Error ? error.message : 'Unknown error'
    );
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
