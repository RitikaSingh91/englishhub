import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
dotenv.config();
import fs from 'node:fs/promises';
import path from 'node:path';
import { PrismaNeon } from '@prisma/adapter-neon';
import { PrismaClient, ProductStatus } from '@prisma/client';
import { isValidPrivatePdfKey } from '../src/lib/products/learning-level';

const connectionString = process.env.DIRECT_URL ?? process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error('Set DIRECT_URL or DATABASE_URL before migrating workbook storage.');
}

const adapter = new PrismaNeon({ connectionString });
const prisma = new PrismaClient({ adapter });
const applyChanges = process.argv.includes('--apply');
const pdfKeys = new Map([
  ['basic-english.pdf', 'workbooks/pdf/basic/basic-english.pdf'],
  ['advance-english.pdf', 'workbooks/pdf/advanced/advance-english.pdf'],
  ['60-days-to-better-english.pdf', 'workbooks/pdf/basic/basic-english.pdf'],
]);
type MigrationClient = Pick<PrismaClient, 'product' | 'digitalDownload'>;

function normalizePdfKey(value: string): string | undefined {
  const normalized = value.replace(/\\/g, '/').replace(/^\/+/, '');
  if (normalized.startsWith('workbooks/pdf/')) return normalized;
  return pdfKeys.get(path.posix.basename(normalized).toLowerCase());
}

function normalizeSampleImage(value: string | null): string | null {
  if (!value) return null;
  if (value === '/samples/sample-basic.jpg') return '/pdf/samples/sample-basic.jpg';
  if (value === '/samples/sample-advanced.jpg') return '/pdf/samples/sample-advanced.jpg';
  return value;
}

async function inspectAndMigrate(client: MigrationClient) {
  const privateRoot = path.join(process.cwd(), 'private');
  for (const key of [
    'workbooks/pdf/basic/basic-english.pdf',
    'workbooks/pdf/advanced/advance-english.pdf',
  ]) {
    await fs.access(path.join(privateRoot, ...key.split('/')));
  }

  const [products, downloads] = await Promise.all([
      client.product.findMany({
        select: { id: true, slug: true, status: true, pdfFileKey: true, productImage: true },
      }),
      client.digitalDownload.findMany({
        select: { id: true, orderId: true, productId: true, downloadUrlKey: true },
      }),
    ]);

    const productUpdates = products.flatMap((product) => {
      const pdfFileKey = normalizePdfKey(product.pdfFileKey);
      if (!pdfFileKey) {
        if (product.status === ProductStatus.PUBLISHED && product.pdfFileKey.startsWith('/pdf/')) {
          throw new Error(`Active product ${product.slug} has an unmapped public PDF reference.`);
        }
        return [];
      }
      const productImage = normalizeSampleImage(product.productImage);
      if (pdfFileKey === product.pdfFileKey && productImage === product.productImage) return [];
      return [{ id: product.id, slug: product.slug, pdfFileKey, productImage }];
    });
    for (const product of products.filter(({ status }) => status === ProductStatus.PUBLISHED)) {
      const key = normalizePdfKey(product.pdfFileKey);
      if (!key || !isValidPrivatePdfKey(key)) {
        throw new Error(`Active product ${product.slug} does not resolve to a valid private workbook key.`);
      }
      await fs.access(path.join(privateRoot, ...key.split('/')));
    }

    const downloadUpdates = downloads.flatMap((download) => {
      const downloadUrlKey = normalizePdfKey(download.downloadUrlKey);
      if (!downloadUrlKey || downloadUrlKey === download.downloadUrlKey) return [];
      return [{
        id: download.id,
        orderId: download.orderId,
        productId: download.productId,
        downloadUrlKey,
      }];
    });

    const uniqueEntitlements = new Set<string>();
    for (const download of downloads) {
      const key = normalizePdfKey(download.downloadUrlKey) ?? download.downloadUrlKey;
      const uniqueKey = `${download.orderId}:${download.productId}:${key}`;
      if (uniqueEntitlements.has(uniqueKey)) {
        throw new Error('The path migration would create duplicate download entitlements.');
      }
      uniqueEntitlements.add(uniqueKey);
    }

    if (applyChanges) {
      for (const product of productUpdates) {
        await client.product.update({
          where: { id: product.id },
          data: {
            pdfFileKey: product.pdfFileKey,
            ...(product.productImage !== null ? { productImage: product.productImage } : {}),
          },
        });
      }
      for (const download of downloadUpdates) {
        await client.digitalDownload.update({
          where: { id: download.id },
          data: { downloadUrlKey: download.downloadUrlKey },
        });
      }
    }

  return {
    productUpdates: productUpdates.length,
    downloadUpdates: downloadUpdates.length,
    activeProductKeys: products
      .filter((product) => product.status === ProductStatus.PUBLISHED)
      .map((product) => ({
        slug: product.slug,
        key: normalizePdfKey(product.pdfFileKey) ?? product.pdfFileKey,
      })),
    unmappedProducts: products
      .filter((product) => !normalizePdfKey(product.pdfFileKey))
      .map(({ slug, status, pdfFileKey }) => ({ slug, status, pdfFileKey })),
  };
}

async function main() {
  const result = await inspectAndMigrate(prisma);

  console.log(applyChanges ? 'Workbook storage references updated.' : 'Dry run only; no database rows were changed.');
  console.log(JSON.stringify(result, null, 2));
}

main()
  .catch((error) => {
    console.error('Workbook storage migration failed:', error);
    if (applyChanges) {
      console.error('If any rows were updated, rerun with --apply to finish the idempotent path migration.');
    }
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
