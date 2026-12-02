import type { Metadata } from 'next';
import { BlogGrid } from '@/components/blog/BlogGrid';
import { Breadcrumbs } from '@/components/common/Breadcrumbs';
import { SectionHeading } from '@/components/common/SectionHeading';
import { CTASection } from '@/components/home/CTASection';
import { getAllBlogPosts } from '@/data/blog';
import { buildBreadcrumbJsonLd } from '@/lib/seo/structured-data';

export const metadata: Metadata = {
  title: 'English Learning Blog — Vocabulary, Grammar, Speaking & Writing Tips',
  description:
    'Read practical guides on improving English vocabulary, beginner grammar practice, solo speaking at home, and daily writing routines.',
  alternates: {
    canonical: '/blog',
  },
};

export default function BlogIndexPage() {
  const posts = getAllBlogPosts();
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: 'Home', path: '/' },
    { name: 'Blog', path: '/blog' },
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
            items={[{ label: 'Home', href: '/' }, { label: 'Blog' }]}
          />

          <SectionHeading
            align="left"
            eyebrow="English Learning Blog"
            title="Practical Guides for Daily English Practice"
            subtitle="Step-by-step advice and real examples for learners working to improve vocabulary, grammar, speaking, and writing."
          />

          <BlogGrid posts={posts} />
        </div>
      </section>

      <CTASection />
    </>
  );
}
