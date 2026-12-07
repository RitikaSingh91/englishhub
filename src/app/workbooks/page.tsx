import type { Metadata } from 'next';
import { Suspense } from 'react';
import { connection } from 'next/server';
import { Breadcrumbs } from '@/components/common/Breadcrumbs';
import { LoadingState } from '@/components/common/LoadingState';
import { SectionHeading } from '@/components/common/SectionHeading';
import { HowItWorksSection } from '@/components/home/HowItWorksSection';
import { ProductGrid } from '@/components/products/ProductGrid';
import {
  formatInr,
} from '@/data/products';
import { buildBreadcrumbJsonLd } from '@/lib/seo/structured-data';
import { getPublishedProducts } from '@/lib/products/catalog';
import { isAvailablePriceInr } from '@/lib/products/pricing';

export const instant = false;
export const metadata: Metadata = {
  title: 'English Practice PDF Workbooks',
  description:
    'Browse English-learning PDF workbooks for beginner, intermediate, and advanced learners. Instant digital PDF delivery after payment.',
  alternates: {
    canonical: '/workbooks',
  },
};

function WorkbooksIntro({ subtitle }: { subtitle: string }) {
  return (
    <>
      <Breadcrumbs
        items={[{ label: 'Home', href: '/' }, { label: 'Workbooks' }]}
      />
      <SectionHeading
        align="left"
        eyebrow="Digital PDF Catalog"
        title="English Practice Workbooks"
        subtitle={subtitle}
      />
    </>
  );
}

function WorkbooksLoading() {
  return (
    <section className="section">
      <div className="container">
        <WorkbooksIntro subtitle="Browse the current digital PDF workbooks available in the store." />
        <LoadingState label="Loading workbooks" variant="catalog" />
      </div>
    </section>
  );
}

async function PublishedWorkbooks() {
  await connection();
  const products = await getPublishedProducts();
  const bundle = products.find((product) => product.isBundle);
  const individualProducts = products.filter((product) => !product.isBundle);
  const individualPrice = individualProducts.every((product) =>
    isAvailablePriceInr(product.priceInr, product.currency)
  )
    ? individualProducts.reduce(
        (sum, product) => sum + (product.priceInr ?? 0),
        0
      )
    : null;
  return (
    <section className="section">
      <div className="container">
        <WorkbooksIntro
          subtitle={
            bundle &&
            individualPrice !== null &&
            isAvailablePriceInr(bundle.priceInr, bundle.currency)
              ? `Choose the workbook that matches your current English level, or save with the Complete Bundle at ${formatInr(bundle.priceInr)} instead of ${formatInr(individualPrice)} when buying the listed individual workbooks separately.`
              : 'Browse the current digital PDF workbooks available in the store.'
          }
        />
        <ProductGrid products={products} showFilters />
      </div>
    </section>
  );
}

export default function WorkbooksPage() {
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: 'Home', path: '/' },
    { name: 'Workbooks', path: '/workbooks' },
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(breadcrumbJsonLd).replace(/</g, '\\u003c'),
        }}
      />
      <Suspense fallback={<WorkbooksLoading />}>
        <PublishedWorkbooks />
      </Suspense>
      <HowItWorksSection />
    </>
  );
}
