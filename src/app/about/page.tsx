import type { Metadata } from 'next';
import Link from 'next/link';
import { Breadcrumbs } from '@/components/common/Breadcrumbs';
import { CreatorSection } from '@/components/home/CreatorSection';
import { CTASection } from '@/components/home/CTASection';
import { SITE_CONFIG } from '@/data/site';
import { buildBreadcrumbJsonLd } from '@/lib/seo/structured-data';

export const metadata: Metadata = {
  title: 'About Ritika Singh',
  description:
    'Learn about Ritika Singh and the story behind EnglishHub (Ritiora)—practical daily PDF workbooks designed for steady, honest English progress.',
  alternates: {
    canonical: '/about',
  },
};

export default function AboutPage() {
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: 'Home', path: '/' },
    { name: 'About', path: '/about' },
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
        <div className="container-narrow">
          <Breadcrumbs
            items={[{ label: 'Home', href: '/' }, { label: 'About' }]}
          />

          <h1>About {SITE_CONFIG.brandName}</h1>
          <div className="prose">
            <p>
              {SITE_CONFIG.brandName} was created by{' '}
              <strong>{SITE_CONFIG.creatorName}</strong> to give English
              learners in India and across the world a clear, structured, and
              realistic way to practice every day.
            </p>
            <h2>Why daily structured practice matters</h2>
            <p>
              Many learners watch dozens of videos or save hundreds of tips,
              yet still hesitate when it is time to speak or write. The missing
              piece is rarely motivation—it is having a simple daily plan that
              tells you exactly what to practice today.
            </p>
            <p>
              Each workbook is organized into 60 days across 6 focused 10-day
              phases. Whether you spend 30–45 minutes or follow the 20-minute
              busy-day version, every session blends vocabulary in context,
              practical grammar with an Answer Key, aloud speaking prompts, and
              guided writing.
            </p>
            <h2>Honest learning, without hype</h2>
            <p>
              Real language confidence comes from steady effort over weeks and
              months—not from overnight promises. These PDFs are built as
              practical daily companions that you can keep on your phone,
              tablet, or laptop and revisit anytime.
            </p>
            <p>
              Want to preview the format first?{' '}
              <Link href="/free-resources">
                Open our free Day 1 sample PDFs
              </Link>{' '}
              or explore our{' '}
              <Link href="/workbooks">complete workbook catalog</Link>.
            </p>
          </div>
        </div>
      </section>

      <CreatorSection />

      <CTASection />
    </>
  );
}
