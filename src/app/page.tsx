import type { Metadata } from 'next';
import { Suspense } from 'react';
import { connection } from 'next/server';
import Link from 'next/link';
import { BlogGrid } from '@/components/blog/BlogGrid';
import { LoadingState } from '@/components/common/LoadingState';
import { SectionHeading } from '@/components/common/SectionHeading';
import { CreatorSection } from '@/components/home/CreatorSection';
import { CTASection } from '@/components/home/CTASection';
import { FAQAccordion } from '@/components/home/FAQAccordion';
import { FeatureGrid } from '@/components/home/FeatureGrid';
import { HeroSection } from '@/components/home/HeroSection';
import { HowItWorksSection } from '@/components/home/HowItWorksSection';
import { ProductPreview } from '@/components/home/ProductPreview';
import { ProductGrid } from '@/components/products/ProductGrid';
import { getAllBlogPosts } from '@/data/blog';
import { HOMEPAGE_FAQS } from '@/data/faq';
import { getPublishedProducts } from '@/lib/products/catalog';
import {
  buildOrganizationJsonLd,
  buildWebSiteJsonLd,
} from '@/lib/seo/structured-data';

export const metadata: Metadata = {
  title: 'EnglishHub | Learn English with Confidence',
  description:
    'Explore practical English learning workbooks, grammar resources and digital learning materials designed to improve your English skills.',
  alternates: {
    canonical: '/',
  },
};

export const instant = false;

async function FeaturedWorkbooks() {
  await connection();
  const products = await getPublishedProducts();
  return <ProductGrid products={products} />;
}

export default function HomePage() {
  const latestPosts = getAllBlogPosts().slice(0, 3);
  const organizationJsonLd = buildOrganizationJsonLd();
  const webSiteJsonLd = buildWebSiteJsonLd();

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(organizationJsonLd).replace(/</g, '\\u003c'),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(webSiteJsonLd).replace(/</g, '\\u003c'),
        }}
      />

      <HeroSection />

      <FeatureGrid />

      <section
        className="section"
        id="workbooks"
        aria-labelledby="featured-workbooks-heading"
      >
        <div className="container">
          <SectionHeading
            headingId="featured-workbooks-heading"
            eyebrow="Digital PDF Store"
            title="Choose Your English Workbook"
            subtitle="Clear pricing in INR with instant electronic PDF delivery. Choose an individual level or get both workbooks together in the bundle."
          />
          <Suspense
            fallback={
              <LoadingState
                label="Loading featured workbooks"
                variant="catalog"
              />
            }
          >
            <FeaturedWorkbooks />
          </Suspense>
        </div>
      </section>

      <HowItWorksSection />

      <Suspense
        fallback={
          <LoadingState
            label="Loading free sample preview"
            variant="catalog"
          />
        }
      >
        <ProductPreview />
      </Suspense>

      <CreatorSection />

      <section
        className="section section-surface"
        id="blog-resources"
        aria-labelledby="blog-heading"
      >
        <div className="container">
          <SectionHeading
            headingId="blog-heading"
            eyebrow="Free Learning Guides"
            title="Practical English Tips & Study Guides"
            subtitle="Actionable articles to help you build better vocabulary, grammar accuracy, speaking confidence, and writing habits."
          />

          <BlogGrid posts={latestPosts} />

          <div style={{ textAlign: 'center', marginTop: '2rem' }}>
            <Link href="/blog" className="btn btn-outline">
              Read All Articles
            </Link>
          </div>
        </div>
      </section>

      <section className="section" id="faq" aria-labelledby="faq-heading">
        <div className="container">
          <SectionHeading
            headingId="faq-heading"
            eyebrow="Common Questions"
            title="Frequently Asked Questions"
            subtitle="Everything you need to know about the PDF workbooks, payment options, instant delivery, and order recovery."
          />
          <FAQAccordion items={HOMEPAGE_FAQS} defaultOpenId="included" />
        </div>
      </section>

      <CTASection />
    </>
  );
}
