import { ProductStatus, ProductType, SkillLevel } from '@prisma/client';
import { unstable_cache } from 'next/cache';
import {
  getAllProducts,
  PRODUCTS,
} from '@/data/products';
import { getPrisma, isDatabaseConfigured } from '@/lib/db/prisma';
import type { Product, ProductSlug } from '@/types/product';
import { areBundleComponentsPublished } from './lifecycle';
import { isAvailablePriceInr } from './pricing';

function mapSkillLevel(level: SkillLevel): Product['level'] {
  if (level === SkillLevel.BASIC) return 'Basic';
  if (level === SkillLevel.INTERMEDIATE) return 'Intermediate';
  if (level === SkillLevel.ADVANCED) return 'Advanced';
  if (level === SkillLevel.INTERMEDIATE_TO_ADVANCED) return 'Advanced';
  if (level === SkillLevel.ALL_LEVELS) return 'All Levels (Beginner to Advanced)';
  return 'Basic';
}

function mapProduct(row: {
  id: string;
  slug: string;
  productName: string;
  description: string;
  category: string;
  productType: ProductType;
  skillLevel: SkillLevel;
  price: { toString(): string };
  originalPrice: { toString(): string };
  currency: string;
  productImage: string | null;
  pdfFileKey: string;
  bundleComponents?: {
    product: {
      id: string;
      slug: string;
      productName: string;
      pdfFileKey: string;
      status: ProductStatus;
    };
  }[];
}, fallback?: Product): Product {
  const slug = row.slug as ProductSlug;
  const isBundle = row.productType === ProductType.BUNDLE_PDF;
  const included = row.bundleComponents?.map(({ product }) => product.slug) ?? [];
  const description = row.description.trim();
  const storedPriceInr = Number(row.price);
  const priceInr = isAvailablePriceInr(storedPriceInr, row.currency)
    ? storedPriceInr
    : null;
  const storedComparisonPrice = Number(row.originalPrice);
  const comparisonPriceInr =
    priceInr !== null &&
    Number.isFinite(storedComparisonPrice) &&
    storedComparisonPrice > priceInr
      ? storedComparisonPrice
      : undefined;

  if (fallback) {
    return {
      ...fallback,
      id: row.id,
      slug,
      title: row.productName,
      coverTitle: fallback.coverTitle || row.productName,
      coverSubtitle: description || fallback.coverSubtitle,
      shortTitle: row.productName,
      shortDescription: description.slice(0, 240) || fallback.shortDescription,
      longDescription: description || fallback.longDescription,
      level: mapSkillLevel(row.skillLevel),
      subjectCategory: row.category,
      category: isBundle ? 'bundle' : 'single',
      priceInr,
      currency: row.currency,
      ...(comparisonPriceInr !== undefined && priceInr !== null
        ? {
            comparisonPriceInr,
            savingsInr: Math.max(0, comparisonPriceInr - priceInr),
          }
        : { comparisonPriceInr: undefined, savingsInr: undefined }),
      isBundle,
      includedSlugs: isBundle
        ? included.length
          ? included
          : fallback.includedSlugs
        : [slug],
      ...(row.productImage ? { coverImageUrl: row.productImage } : {}),
      ...(!row.productImage && fallback.coverImageUrl
        ? { coverImageUrl: fallback.coverImageUrl }
        : {}),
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
    subjectCategory: row.category,
    category: isBundle ? 'bundle' : 'single',
    priceInr,
    currency: row.currency,
    ...(comparisonPriceInr !== undefined && priceInr !== null
      ? { comparisonPriceInr, savingsInr: Math.max(0, comparisonPriceInr - priceInr) }
      : {}),
    productType: 'Digital PDF',
    formatNote: 'Instant digital PDF delivery after payment verification.',
    featured: false,
    isBundle,
    includedSlugs: isBundle ? included : [slug],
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

const getCachedPublishedProducts = unstable_cache(
  async (): Promise<Product[]> => {
    const records = await getPrisma().product.findMany({
      where: { status: ProductStatus.PUBLISHED },
      orderBy: { createdAt: 'asc' },
      include: { bundleComponents: { include: { product: true } } },
    });
    return records
      .filter((record) =>
        record.productType !== ProductType.BUNDLE_PDF ||
        areBundleComponentsPublished(
          record.bundleComponents.map(({ product }) => product.status)
        )
      )
      .map((record) =>
        mapProduct(record, PRODUCTS.find((product) => product.slug === record.slug))
      );
  },
  ['published-products-v2'],
  { revalidate: 300, tags: ['published-products'] }
);

const getCachedPublishedProductBySlug = unstable_cache(
  async (slug: string): Promise<Product | undefined> => {
    const record = await getPrisma().product.findFirst({
      where: { slug, status: ProductStatus.PUBLISHED },
      include: { bundleComponents: { include: { product: true } } },
    });
    if (
      record?.productType === ProductType.BUNDLE_PDF &&
      !areBundleComponentsPublished(
        record.bundleComponents.map(({ product }) => product.status)
      )
    ) {
      return undefined;
    }
    return record
      ? mapProduct(record, PRODUCTS.find((product) => product.slug === record.slug))
      : undefined;
  },
  ['published-product-by-slug-v2'],
  { revalidate: 300, tags: ['published-products'] }
);

export async function getPublishedProducts(): Promise<Product[]> {
  if (!isDatabaseConfigured()) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('DATABASE_URL is required to load published products in production.');
    }
    return getAllProducts();
  }
  return getCachedPublishedProducts();
}

export async function getPublishedProductsForCheckout(slugs: string[]): Promise<Product[]> {
  if (!isDatabaseConfigured()) {
    throw new Error('Checkout requires the configured product database.');
  }
  const uniqueSlugs = Array.from(new Set(slugs));
  if (!uniqueSlugs.length) return [];

  const records = await getPrisma().product.findMany({
    where: { slug: { in: uniqueSlugs }, status: ProductStatus.PUBLISHED },
    orderBy: { createdAt: 'asc' },
    include: { bundleComponents: { include: { product: true } } },
  });
  return records
    .filter((record) =>
      record.productType !== ProductType.BUNDLE_PDF ||
      areBundleComponentsPublished(
        record.bundleComponents.map(({ product }) => product.status)
      )
    )
    .map((record) =>
      mapProduct(record, PRODUCTS.find((product) => product.slug === record.slug))
    );
}

export async function getPublishedProductBySlug(slug: string): Promise<Product | undefined> {
  if (!isDatabaseConfigured()) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('DATABASE_URL is required to load published products in production.');
    }
    return getAllProducts().find((product) => product.slug === slug);
  }
  return getCachedPublishedProductBySlug(slug);
}
