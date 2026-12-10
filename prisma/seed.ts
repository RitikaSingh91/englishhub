import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
dotenv.config();
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { PrismaNeon } from '@prisma/adapter-neon';
import {
  AdminRole,
  DiscountType,
  Prisma,
  PrismaClient,
  ProductStatus,
  ProductType,
  SkillLevel,
} from '@prisma/client';
import workbookConfig from '../products.json';
import { validateWorkbookPdf } from '../src/lib/storage/workbook-pdf-validation';

const connectionString = process.env.DIRECT_URL ?? process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('Set DIRECT_URL or DATABASE_URL before running the seed.');
}

const adapter = new PrismaNeon({ connectionString });
const prisma = new PrismaClient({ adapter });

function getWorkbook(id: string) {
  const product = workbookConfig.products.find((item) => item.id === id);
  if (!product) {
    throw new Error(`Missing workbook configuration for ${id}.`);
  }
  return product;
}

const PRIVATE_PDF_KEYS = {
  basic: 'workbooks/pdf/basic/basic-english.pdf',
  adv: 'workbooks/pdf/advanced/advance-english.pdf',
  bundle: 'workbooks/pdf/basic/basic-english.pdf',
} as const;

async function ensureWorkbookPdfStored(fileKey: string) {
  const filePath = path.resolve(process.cwd(), 'private', ...fileKey.split('/'));
  const bytes = validateWorkbookPdf(await fs.readFile(filePath));
  const existing = await prisma.workbookFile.findUnique({
    where: { fileKey },
    select: { fileSize: true, fileData: true },
  });
  if (existing) {
    if (
      existing.fileSize !== bytes.byteLength ||
      !Buffer.from(existing.fileData).equals(bytes)
    ) {
      throw new Error(`Neon PDF binary does not match local seed file ${fileKey}.`);
    }
    return;
  }

  await prisma.workbookFile.create({
    data: {
      fileKey,
      fileName: path.posix.basename(fileKey),
      mimeType: 'application/pdf',
      fileSize: bytes.byteLength,
      fileData: Uint8Array.from(bytes),
    },
  });
}

async function associateWorkbookPdf(productId: string, fileKey: string) {
  await prisma.workbookFile.updateMany({
    where: { fileKey, productId: null },
    data: { productId },
  });
}

async function getOrCreateWorkbook(
  config: (typeof workbookConfig.products)[number],
  fields: Omit<Prisma.ProductCreateInput, 'price' | 'originalPrice'>
) {
  const existing = await prisma.product.findUnique({
    where: { slug: config.slug },
  });
  if (existing) {
    return existing;
  }

  const prefix = `SEED_${config.id.toUpperCase()}`;
  const priceInr = Number(process.env[`${prefix}_PRICE_INR`]);
  const originalPriceInr = Number(
    process.env[`${prefix}_ORIGINAL_PRICE_INR`]
  );
  if (
    !Number.isFinite(priceInr) ||
    priceInr <= 0 ||
    !Number.isFinite(originalPriceInr) ||
    originalPriceInr < priceInr
  ) {
    throw new Error(
      `Creating ${config.title} requires valid ${prefix}_PRICE_INR and ${prefix}_ORIGINAL_PRICE_INR values.`
    );
  }

  return prisma.product.create({
    data: {
      ...fields,
      price: priceInr.toFixed(2),
      originalPrice: originalPriceInr.toFixed(2),
    },
  });
}

async function main() {
  console.log('Seeding Neon PostgreSQL database for EnglishHub...');

  // 1. Seed core workbook products
  const basicConfig = getWorkbook('basic');
  const advancedConfig = getWorkbook('adv');
  const bundleConfig = getWorkbook('bundle');
  await ensureWorkbookPdfStored(PRIVATE_PDF_KEYS.basic);
  await ensureWorkbookPdfStored(PRIVATE_PDF_KEYS.adv);
  const basicWorkbook = await getOrCreateWorkbook(basicConfig, {
    productName: basicConfig.title,
    slug: basicConfig.slug,
    description:
      'A practical 60-day English-learning PDF workbook for learners who want to strengthen their everyday English foundation.',
    productType: ProductType.WORKBOOK_PDF,
    skillLevel: SkillLevel.BASIC,
    currency: basicConfig.currency,
    productImage: '/pdf/samples/sample-basic.jpg',
    pdfFileKey: PRIVATE_PDF_KEYS.basic,
    status: ProductStatus.PUBLISHED,
  });

  const advancedWorkbook = await getOrCreateWorkbook(advancedConfig, {
    productName: advancedConfig.title,
    slug: advancedConfig.slug,
    description:
      'A structured 60-day workbook for learners who want to improve their vocabulary, grammar, expression, speaking, and writing skills.',
    productType: ProductType.WORKBOOK_PDF,
    skillLevel: SkillLevel.ADVANCED,
    currency: advancedConfig.currency,
    productImage: '/pdf/samples/sample-advanced.jpg',
    pdfFileKey: PRIVATE_PDF_KEYS.adv,
    status: ProductStatus.PUBLISHED,
  });
  await associateWorkbookPdf(basicWorkbook.id, PRIVATE_PDF_KEYS.basic);
  await associateWorkbookPdf(advancedWorkbook.id, PRIVATE_PDF_KEYS.adv);

  const bundleWorkbook = await getOrCreateWorkbook(bundleConfig, {
    productName: bundleConfig.title,
    slug: bundleConfig.slug,
    description:
      'Get both 60-day English PDF workbooks together and follow a complete beginner-to-advanced learning journey.',
    productType: ProductType.BUNDLE_PDF,
    skillLevel: SkillLevel.ALL_LEVELS,
    currency: bundleConfig.currency,
    productImage: '/pdf/samples/sample-basic.jpg',
    pdfFileKey: PRIVATE_PDF_KEYS.bundle,
    status: ProductStatus.PUBLISHED,
  });
  await associateWorkbookPdf(bundleWorkbook.id, PRIVATE_PDF_KEYS.bundle);

  // 2. Link bundle to individual component workbooks
  for (const component of [basicWorkbook, advancedWorkbook]) {
    await prisma.productBundleItem.upsert({
      where: {
        bundleId_productId: {
          bundleId: bundleWorkbook.id,
          productId: component.id,
        },
      },
      update: {},
      create: {
        bundleId: bundleWorkbook.id,
        productId: component.id,
      },
    });
  }

  // 3. Seed an initial Admin User (Ritika Singh)
  const adminEmail = (process.env.SEED_ADMIN_EMAIL || 'ritikasingh9125@gmail.com')
    .trim()
    .toLowerCase();
  const adminPasswordHash = await bcrypt.hash(
    process.env.SEED_ADMIN_PASSWORD || crypto.randomBytes(16).toString('hex'),
    12
  );

  const adminUser = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      fullName: 'Ritika Singh',
      email: adminEmail,
      passwordHash: adminPasswordHash,
      emailVerified: true,
      emailVerifiedAt: new Date(),
    },
    create: {
      fullName: 'Ritika Singh',
      email: adminEmail,
      passwordHash: adminPasswordHash,
      emailVerified: true,
      emailVerifiedAt: new Date(),
    },
  });

  await prisma.adminUser.upsert({
    where: { userId: adminUser.id },
    update: {
      adminRole: AdminRole.SUPER_ADMIN,
      isActive: true,
    },
    create: {
      userId: adminUser.id,
      adminRole: AdminRole.SUPER_ADMIN,
      isActive: true,
    },
  });

  // 4. Seed a sample inactive coupon template for testing
  await prisma.coupon.upsert({
    where: { couponCode: 'WELCOME10' },
    update: {},
    create: {
      couponCode: 'WELCOME10',
      discountType: DiscountType.PERCENTAGE,
      discountValue: '10.00',
      minimumOrderAmount: '99.00',
      maximumDiscountAmount: '25.00',
      usageLimit: 100,
      startsAt: new Date('2026-01-01T00:00:00.000Z'),
      expiresAt: new Date('2027-12-31T23:59:59.000Z'),
      isActive: false,
    },
  });

  console.log('Seed completed:', {
    products: [basicWorkbook.slug, advancedWorkbook.slug, bundleWorkbook.slug],
    adminEmail: adminUser.email,
  });
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
