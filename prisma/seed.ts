import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
dotenv.config();
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { PrismaNeon } from '@prisma/adapter-neon';
import {
  AdminRole,
  DiscountType,
  PrismaClient,
  ProductType,
  SkillLevel,
} from '@prisma/client';

const connectionString = process.env.DIRECT_URL ?? process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('Set DIRECT_URL or DATABASE_URL before running the seed.');
}

const adapter = new PrismaNeon({ connectionString });
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('Seeding Neon PostgreSQL database for EnglishHub...');

  // 1. Seed core workbook products
  const basicWorkbook = await prisma.product.upsert({
    where: { slug: 'basic-to-intermediate-english-workbook' },
    update: {
      productName: 'Basic to Intermediate English Workbook',
      description:
        'A practical 60-day English-learning PDF workbook for learners who want to strengthen their everyday English foundation.',
      productType: ProductType.WORKBOOK_PDF,
      skillLevel: SkillLevel.BASIC_TO_INTERMEDIATE,
      price: '99.00',
      currency: 'INR',
      productImage: '/samples/sample-basic.jpg',
      pdfFileKey: '60-days-to-better-english.pdf',
      isActive: true,
    },
    create: {
      productName: 'Basic to Intermediate English Workbook',
      slug: 'basic-to-intermediate-english-workbook',
      description:
        'A practical 60-day English-learning PDF workbook for learners who want to strengthen their everyday English foundation.',
      productType: ProductType.WORKBOOK_PDF,
      skillLevel: SkillLevel.BASIC_TO_INTERMEDIATE,
      price: '99.00',
      currency: 'INR',
      productImage: '/samples/sample-basic.jpg',
      pdfFileKey: '60-days-to-better-english.pdf',
      isActive: true,
    },
  });

  const advancedWorkbook = await prisma.product.upsert({
    where: { slug: 'intermediate-to-advanced-english-workbook' },
    update: {
      productName: 'Intermediate to Advanced English Workbook',
      description:
        'A structured 60-day workbook for learners who want to improve their vocabulary, grammar, expression, speaking, and writing skills.',
      productType: ProductType.WORKBOOK_PDF,
      skillLevel: SkillLevel.INTERMEDIATE_TO_ADVANCED,
      price: '101.00',
      currency: 'INR',
      productImage: '/samples/sample-advanced.jpg',
      pdfFileKey: '60-days-to-advanced-english-communication.pdf',
      isActive: true,
    },
    create: {
      productName: 'Intermediate to Advanced English Workbook',
      slug: 'intermediate-to-advanced-english-workbook',
      description:
        'A structured 60-day workbook for learners who want to improve their vocabulary, grammar, expression, speaking, and writing skills.',
      productType: ProductType.WORKBOOK_PDF,
      skillLevel: SkillLevel.INTERMEDIATE_TO_ADVANCED,
      price: '101.00',
      currency: 'INR',
      productImage: '/samples/sample-advanced.jpg',
      pdfFileKey: '60-days-to-advanced-english-communication.pdf',
      isActive: true,
    },
  });

  const bundleWorkbook = await prisma.product.upsert({
    where: { slug: 'complete-english-workbook-bundle' },
    update: {
      productName: 'Complete English Workbook Bundle',
      description:
        'Get both 60-day English PDF workbooks together and follow a complete beginner-to-advanced learning journey.',
      productType: ProductType.BUNDLE_PDF,
      skillLevel: SkillLevel.ALL_LEVELS,
      price: '149.00',
      currency: 'INR',
      productImage: '/samples/sample-basic.jpg',
      pdfFileKey: 'bundle:basic+advanced',
      isActive: true,
    },
    create: {
      productName: 'Complete English Workbook Bundle',
      slug: 'complete-english-workbook-bundle',
      description:
        'Get both 60-day English PDF workbooks together and follow a complete beginner-to-advanced learning journey.',
      productType: ProductType.BUNDLE_PDF,
      skillLevel: SkillLevel.ALL_LEVELS,
      price: '149.00',
      currency: 'INR',
      productImage: '/samples/sample-basic.jpg',
      pdfFileKey: 'bundle:basic+advanced',
      isActive: true,
    },
  });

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
