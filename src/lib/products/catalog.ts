import { ProductType, SkillLevel } from '@prisma/client';
import { PRODUCTS } from '@/data/products';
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
  const slug = row.slug as ProductSlug;
  const isBundle = row.productType === ProductType.BUNDLE_PDF;
  const included = row.bundleComponents?.map((component) => component.product.slug) ?? [];
  const keys = row.bundleComponents?.length
    ? row.bundleComponents.map(({ product }) => ({ key: product.pdfFileKey, label: product.productName }))
    : [{ key: row.pdfFileKey, label: row.productName }];
  const description = row.description.trim();
  const comparisonPriceInr = Number(row.originalPrice) > Number(row.price)
    ? Number(row.originalPrice)
    : row.bundleComponents?.length
    ? row.bundleComponents.reduce((sum, component) => sum + Number(component.product.price), 0)
    : fallback?.comparisonPriceInr;

  if (fallback) {
    return {
      ...fallback,
      id: row.id,
      slug,
      title: row.productName,
      shortTitle: row.productName,
      shortDescription: description.slice(0, 240) || fallback.shortDescription,
      longDescription: description || fallback.longDescription,
      level: mapSkillLevel(row.skillLevel),
      category: isBundle ? 'bundle' : 'single',
      priceInr: Number(row.price),
      ...(comparisonPriceInr ? { comparisonPriceInr, savingsInr: Math.max(0, comparisonPriceInr - Number(row.price)) } : {}),
      isBundle,
      includedSlugs: isBundle ? included as ProductSlug[] : [slug],
      storageObjectKeys: keys,
      ...(row.productImage ? { coverImageUrl: row.productImage } : {}),
      ...(row.productImage ? { samplePreviewImage: row.productImage } : {}),
    };
  }

  const level = mapSkillLevel(row.skillLevel);
  return {
    id: row.id,
    slug,
    title: row.productName,
    coverTitle: row.productName,
    coverSubtitle: description,
    shortTitle: row.productName,
    shortDescription: description.slice(0, 240) || 'A digital English-learning PDF workbook.',
    longDescription: description || 'A digital English-learning PDF workbook.',
    level,
    category: isBundle ? 'bundle' : 'single',
    priceInr: Number(row.price),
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

export async function getPublishedProducts(): Promise<Product[]> {
  if (!isDatabaseConfigured()) return PRODUCTS;

  const records = await getPrisma().product.findMany({
    where: { isActive: true },
    orderBy: { createdAt: 'asc' },
    include: { bundleComponents: { include: { product: true } } },
  });
  return records.map((record) => mapProduct(
    record,
    PRODUCTS.find((product) => product.slug === record.slug),
  ));
}

export async function getPublishedProductsForCheckout(slugs: string[]): Promise<Product[]> {
  if (!isDatabaseConfigured()) {
    throw new Error('Checkout requires the configured product database.');
  }
  const uniqueSlugs = Array.from(new Set(slugs));
  if (!uniqueSlugs.length) return [];

  const records = await getPrisma().product.findMany({
    where: { slug: { in: uniqueSlugs }, isActive: true },
    orderBy: { createdAt: 'asc' },
    include: { bundleComponents: { include: { product: true } } },
  });
  return records.map((record) => mapProduct(
    record,
    PRODUCTS.find((product) => product.slug === record.slug),
  ));
}

export async function getPublishedProductBySlug(slug: string): Promise<Product | undefined> {
  return (await getPublishedProducts()).find((product) => product.slug === slug);
}
