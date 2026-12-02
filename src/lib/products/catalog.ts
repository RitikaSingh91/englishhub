import { ProductType, SkillLevel } from '@prisma/client';
import {
  getWorkbookConfigBySlug,
  getWorkbookTitleForFile,
  getAllProducts,
  PRODUCTS,
  WORKBOOK_PRODUCTS,
} from '@/data/products';
import { getPrisma, isDatabaseConfigured } from '@/lib/db/prisma';
import type { Product, ProductSlug } from '@/types/product';

function mapSkillLevel(level: SkillLevel): Product['level'] {
  if (level === SkillLevel.BASIC) return 'Basic';
  if (level === SkillLevel.INTERMEDIATE) return 'Intermediate';
  if (level === SkillLevel.ADVANCED) return 'Advanced';
  if (level === SkillLevel.INTERMEDIATE_TO_ADVANCED) return 'Intermediate to Advanced';
  if (level === SkillLevel.ALL_LEVELS) return 'All Levels (Beginner to Advanced)';
  return 'Beginner to Intermediate';
}

function mapProduct(row: {
  id: string;
  slug: string;
  productName: string;
  description: string;
  productType: ProductType;
  skillLevel: SkillLevel;
  price: { toString(): string };
  originalPrice: { toString(): string };
  productImage: string | null;
  pdfFileKey: string;
  bundleComponents?: { product: { slug: string; productName: string; pdfFileKey: string; price: { toString(): string } } }[];
}, fallback?: Product): Product {
  const config = getWorkbookConfigBySlug(row.slug);
  const slug = row.slug as ProductSlug;
  const isBundle = fallback?.isBundle ?? row.productType === ProductType.BUNDLE_PDF;
  const included = config?.files.flatMap((file) =>
    WORKBOOK_PRODUCTS
      .filter((candidate) =>
        candidate.slug !== config.slug &&
        candidate.files.some((candidateFile) => candidateFile.filePath === file.filePath)
      )
      .map((candidate) => candidate.slug)
  ) ?? [];
  const keys = config?.files.map((file) => ({
    key: file.filePath,
    label: getWorkbookTitleForFile(file.filePath),
  })) ?? [];
  const description = row.description.trim();
  const priceInr = config?.price ?? Number(row.price);
  const comparisonPriceInr = fallback?.comparisonPriceInr;

  if (fallback) {
    return {
      ...fallback,
      id: config?.id ?? row.id,
      slug,
      title: config?.title ?? row.productName,
      shortTitle: config?.title ?? row.productName,
      shortDescription: description.slice(0, 240) || fallback.shortDescription,
      longDescription: description || fallback.longDescription,
      level: mapSkillLevel(row.skillLevel),
      category: isBundle ? 'bundle' : 'single',
      priceInr,
      ...(comparisonPriceInr ? { comparisonPriceInr, savingsInr: Math.max(0, comparisonPriceInr - priceInr) } : {}),
      isBundle,
      includedSlugs: isBundle ? included as ProductSlug[] : [slug],
      storageObjectKeys: keys,
      ...(row.productImage ? { coverImageUrl: row.productImage } : {}),
      ...(row.productImage ? { samplePreviewImage: row.productImage } : {}),
    };
  }

  const level = mapSkillLevel(row.skillLevel);
  return {
    id: config?.id ?? row.id,
    slug,
    title: config?.title ?? row.productName,
    coverTitle: config?.title ?? row.productName,
    coverSubtitle: description,
    shortTitle: config?.title ?? row.productName,
    shortDescription: description.slice(0, 240) || 'A digital English-learning PDF workbook.',
    longDescription: description || 'A digital English-learning PDF workbook.',
    level,
    category: isBundle ? 'bundle' : 'single',
    priceInr,
    ...(comparisonPriceInr ? { comparisonPriceInr, savingsInr: Math.max(0, comparisonPriceInr - Number(row.price)) } : {}),
    productType: 'Digital PDF',
    formatNote: 'Instant digital PDF delivery after payment verification.',
    featured: false,
    isBundle,
    includedSlugs: isBundle ? included as ProductSlug[] : [slug],
    storageObjectKeys: keys,
    ...(row.productImage ? { coverImageUrl: row.productImage } : {}),
    ...(row.productImage ? { samplePreviewImage: row.productImage } : {}),
    coverAccent: isBundle ? 'bundle' : 'blue',
    whatYouReceive: ['1 digital PDF workbook for online or offline study.'],
    topicsCovered: [description || row.productName],
    learningOutcomes: ['Practice English with this structured digital workbook.'],
    howToUse: [{ title: 'Open and practice', detail: 'Download the PDF after purchase and follow the exercises in order.' }],
    faqs: [],
  };
}

async function ensureConfiguredProductRows(): Promise<void> {
  const prisma = getPrisma();
  await prisma.product.createMany({
    data: WORKBOOK_PRODUCTS.filter((product) => product.active).map((product) => ({
      productName: product.title,
      slug: product.slug,
      description: product.title,
      productType: product.files.length > 1
        ? ProductType.BUNDLE_PDF
        : ProductType.WORKBOOK_PDF,
      skillLevel: SkillLevel.BASIC,
      price: product.price.toFixed(2),
      currency: product.currency,
      pdfFileKey: product.files[0].filePath,
      isActive: true,
    })),
    skipDuplicates: true,
  });
}

export async function getPublishedProducts(): Promise<Product[]> {
  if (!isDatabaseConfigured()) return getAllProducts();

  await ensureConfiguredProductRows();
  const records = await getPrisma().product.findMany({
    where: { slug: { in: WORKBOOK_PRODUCTS.filter((product) => product.active).map((product) => product.slug) } },
    orderBy: { createdAt: 'asc' },
    include: { bundleComponents: { include: { product: true } } },
  });
  return records.flatMap((record) => {
    const config = getWorkbookConfigBySlug(record.slug);
    if (!config?.active) return [];
    return [mapProduct(record, PRODUCTS.find((product) => product.slug === record.slug))];
  });
}

export async function getPublishedProductsForCheckout(slugs: string[]): Promise<Product[]> {
  if (!isDatabaseConfigured()) {
    throw new Error('Checkout requires the configured product database.');
  }
  await ensureConfiguredProductRows();
  const uniqueSlugs = Array.from(new Set(slugs));
  if (!uniqueSlugs.length) return [];

  const records = await getPrisma().product.findMany({
    where: { slug: { in: uniqueSlugs } },
    orderBy: { createdAt: 'asc' },
    include: { bundleComponents: { include: { product: true } } },
  });
  return records.flatMap((record) => {
    const config = getWorkbookConfigBySlug(record.slug);
    if (!config?.active) return [];
    return [mapProduct(record, PRODUCTS.find((product) => product.slug === record.slug))];
  });
}

export async function getPublishedProductBySlug(slug: string): Promise<Product | undefined> {
  return (await getPublishedProducts()).find((product) => product.slug === slug);
}
