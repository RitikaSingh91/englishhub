import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { BlogCard } from '@/components/blog/BlogCard';
import { Breadcrumbs } from '@/components/common/Breadcrumbs';
import { AddToCartButton } from '@/components/products/AddToCartButton';
import { getAllBlogPosts, getBlogPostBySlug } from '@/data/blog';
import { formatInr } from '@/data/products';
import { getPublishedProductBySlug } from '@/lib/products/catalog';
import { isAvailablePriceInr } from '@/lib/products/pricing';
import { SITE_CONFIG } from '@/data/site';
import {
  buildArticleJsonLd,
  buildBreadcrumbJsonLd,
} from '@/lib/seo/structured-data';
import styles from './page.module.css';

interface BlogArticlePageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return getAllBlogPosts().map((post) => ({
    slug: post.slug,
  }));
}

export async function generateMetadata({
  params,
}: BlogArticlePageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = getBlogPostBySlug(slug);

  if (!post) {
    return { title: 'Article Not Found' };
  }

  return {
    title: post.title,
    description: post.description,
    alternates: {
      canonical: `/blog/${post.slug}`,
    },
    openGraph: {
      type: 'article',
      title: post.title,
      description: post.description,
      publishedTime: post.publishedAt,
      authors: [SITE_CONFIG.creatorName],
      url: `/blog/${post.slug}`,
    },
  };
}

export default async function BlogArticlePage({
  params,
}: BlogArticlePageProps) {
  await connection();
  const { slug } = await params;
  const post = getBlogPostBySlug(slug);

  if (!post) {
    notFound();
  }

  const recommendedProduct = await getPublishedProductBySlug(
    post.recommendedProductSlug
  );
  const relatedPosts = post.relatedSlugs
    .map((relSlug) => getBlogPostBySlug(relSlug))
    .filter((item): item is NonNullable<typeof item> => Boolean(item));

  const articleJsonLd = buildArticleJsonLd(post);
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: 'Home', path: '/' },
    { name: 'Blog', path: '/blog' },
    { name: post.title, path: `/blog/${post.slug}` },
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(articleJsonLd).replace(/</g, '\\u003c'),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(breadcrumbJsonLd).replace(/</g, '\\u003c'),
        }}
      />

      <article className="section">
        <div className="container-narrow">
          <Breadcrumbs
            items={[
              { label: 'Home', href: '/' },
              { label: 'Blog', href: '/blog' },
              { label: post.category },
            ]}
          />

          <header className={styles.header}>
            <div className={styles.meta}>
              <span className={styles.category}>{post.category}</span>
              <time dateTime={post.publishedAt}>{post.publishedAt}</time>
              <span>· {post.readingTime}</span>
            </div>
            <h1>{post.title}</h1>
            <p className={styles.intro}>{post.intro}</p>
            <p className={styles.author}>By {SITE_CONFIG.creatorName}</p>
          </header>

          <div className="prose">
            {post.sections.map((section) => (
              <section key={section.heading}>
                <h2>{section.heading}</h2>
                {section.paragraphs.map((paragraph, idx) => (
                  <p key={idx}>{paragraph}</p>
                ))}
                {section.bullets ? (
                  <ul>
                    {section.bullets.map((bullet) => (
                      <li key={bullet}>{bullet}</li>
                    ))}
                  </ul>
                ) : null}
                {section.subsections?.map((sub) => (
                  <div key={sub.heading}>
                    <h3>{sub.heading}</h3>
                    {sub.paragraphs.map((p, idx) => (
                      <p key={idx}>{p}</p>
                    ))}
                    {sub.bullets ? (
                      <ul>
                        {sub.bullets.map((b) => (
                          <li key={b}>{b}</li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                ))}
              </section>
            ))}
          </div>

          {recommendedProduct ? (
            <aside className={styles.ctaBox} aria-label="Recommended workbook">
              <span className={styles.ctaEyebrow}>Recommended Workbook</span>
              <h2>{recommendedProduct.title}</h2>
              <p>{recommendedProduct.shortDescription}</p>
              <div className={styles.ctaActions}>
                <AddToCartButton
                  slug={recommendedProduct.slug}
                  product={recommendedProduct}
                  label={
                    isAvailablePriceInr(
                      recommendedProduct.priceInr,
                      recommendedProduct.currency
                    )
                      ? `Add to Cart — ${formatInr(recommendedProduct.priceInr)}`
                      : 'Price unavailable'
                  }
                  variant="primary"
                />
                <Link
                  href={`/workbooks/${recommendedProduct.slug}`}
                  className="btn btn-outline"
                >
                  View Workbook Details
                </Link>
              </div>
            </aside>
          ) : null}
        </div>
      </article>

      {relatedPosts.length > 0 ? (
        <section className="section section-surface">
          <div className="container">
            <h2 className={styles.relatedTitle}>Related Articles</h2>
            <div className={styles.relatedGrid}>
              {relatedPosts.map((related) => (
                <BlogCard key={related.slug} post={related} />
              ))}
            </div>
          </div>
        </section>
      ) : null}
    </>
  );
}
