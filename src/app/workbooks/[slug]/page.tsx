import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { ProductDetails } from '@/components/products/ProductDetails';
import { formatInr, getAllProducts } from '@/data/products';
import { getPublishedProductBySlug, getPublishedProducts } from '@/lib/products/catalog';
import { isAvailablePriceInr } from '@/lib/products/pricing';
import {
  buildBreadcrumbJsonLd,
  buildProductJsonLd,
} from '@/lib/seo/structured-data';

interface WorkbookPageProps {
  params: Promise<{ slug: string }>;
}

export const instant = false;

export function generateStaticParams() {
  return getAllProducts().map((product) => ({
    slug: product.slug,
  }));
}

export async function generateMetadata({
  params,
}: WorkbookPageProps): Promise<Metadata> {
  await connection();
  const { slug } = await params;
  const product = await getPublishedProductBySlug(slug);

  if (!product) {
    return {
      title: 'Workbook Not Found',
    };
  }

  return {
    title: isAvailablePriceInr(product.priceInr, product.currency)
      ? `${product.title} (${formatInr(product.priceInr)})`
      : product.title,
    description: product.longDescription,
    alternates: {
      canonical: `/workbooks/${product.slug}`,
    },
    openGraph: {
      title: isAvailablePriceInr(product.priceInr, product.currency)
        ? `${product.title} — ${formatInr(product.priceInr)} Digital PDF`
        : product.title,
      description: product.shortDescription,
      url: `/workbooks/${product.slug}`,
      ...(product.samplePreviewImage
        ? { images: [{ url: product.samplePreviewImage }] }
        : {}),
    },
  };
}

export default async function WorkbookDetailPage({
  params,
}: WorkbookPageProps) {
  await connection();
  const { slug } = await params;
  const [product, products] = await Promise.all([
    getPublishedProductBySlug(slug),
    getPublishedProducts(),
  ]);

  if (!product) {
    notFound();
  }

  const related = products.filter((item) => item.slug !== product.slug);
  const productJsonLd = buildProductJsonLd(product);
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: 'Home', path: '/' },
    { name: 'Workbooks', path: '/workbooks' },
    { name: product.title, path: `/workbooks/${product.slug}` },
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(productJsonLd).replace(/</g, '\\u003c'),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(breadcrumbJsonLd).replace(/</g, '\\u003c'),
        }}
      />

      <ProductDetails product={product} relatedProducts={related} />
    </>
  );
}
