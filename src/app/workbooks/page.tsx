import type { Metadata } from 'next';
import { connection } from 'next/server';
import { Breadcrumbs } from '@/components/common/Breadcrumbs';
import { SectionHeading } from '@/components/common/SectionHeading';
import { HowItWorksSection } from '@/components/home/HowItWorksSection';
import { ProductGrid } from '@/components/products/ProductGrid';
import {
  formatInr,
} from '@/data/products';
import { buildBreadcrumbJsonLd } from '@/lib/seo/structured-data';
import { getPublishedProducts } from '@/lib/products/catalog';

export const instant = false;
export const metadata: Metadata = {
  title: 'English Practice PDF Workbooks',
  description:
    'Browse English-learning PDF workbooks for beginner, intermediate, and advanced learners. Instant digital PDF delivery after payment.',
  alternates: {
    canonical: '/workbooks',
  },
};

export default async function WorkbooksPage() {
  await connection();
  const products = await getPublishedProducts();
  const bundle = products.find((product) => product.isBundle);
  const individualPrice = products.filter((product) => !product.isBundle).reduce((sum, product) => sum + product.priceInr, 0);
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

      <section className="section">
        <div className="container">
          <Breadcrumbs
            items={[{ label: 'Home', href: '/' }, { label: 'Workbooks' }]}
          />

          <SectionHeading
            align="left"
            eyebrow="Digital PDF Catalog"
            title="English Practice Workbooks"
            subtitle={bundle ? `Choose the workbook that matches your current English level, or save with the Complete Bundle at ${formatInr(bundle.priceInr)} instead of ${formatInr(individualPrice)} when buying the listed individual workbooks separately.` : 'Browse the current digital PDF workbooks available in the store.'}
          />

          <ProductGrid products={products} showFilters showLevelSections />
        </div>
      </section>

      <HowItWorksSection />
    </>
  );
}
