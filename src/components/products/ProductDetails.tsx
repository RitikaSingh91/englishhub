'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Breadcrumbs } from '@/components/common/Breadcrumbs';
import {
  CheckCircleIcon,
  DownloadIcon,
  LockIcon,
} from '@/components/common/Icons';
import { WorkbookCover } from '@/components/common/WorkbookCover';
import { FAQAccordion } from '@/components/home/FAQAccordion';
import { formatInr } from '@/data/products';
import { trackAnalyticsEvent } from '@/lib/analytics/ga4';
import { isAvailablePriceInr } from '@/lib/products/pricing';
import type { Product } from '@/types/product';
import { AddToCartButton } from './AddToCartButton';
import { ProductCard } from './ProductCard';
import { ProductPrice } from './ProductPrice';
import { SamplePreviewModal } from './SamplePreviewModal';
import styles from './ProductDetails.module.css';

interface ProductDetailsProps {
  product: Product;
  relatedProducts: Product[];
}

export function ProductDetails({
  product,
  relatedProducts,
}: ProductDetailsProps) {
  const [previewTarget, setPreviewTarget] = useState<Product | null>(null);

  useEffect(() => {
    trackAnalyticsEvent('view_item', {
      currency: 'INR',
      ...(isAvailablePriceInr(product.priceInr, product.currency)
        ? { value: product.priceInr }
        : {}),
      item_id: product.slug,
      item_name: product.title,
    });
  }, [product.currency, product.slug, product.priceInr, product.title]);

  const faqItems = product.faqs.map((item, idx) => ({
    id: `${product.id}-faq-${idx}`,
    question: item.question,
    answer: item.answer,
  }));

  return (
    <div className={styles.page}>
      <div className="container">
        <Breadcrumbs
          items={[
            { label: 'Home', href: '/' },
            { label: 'Workbooks', href: '/workbooks' },
            { label: product.title },
          ]}
        />

        <section className={styles.heroGrid} aria-labelledby="product-title">
          <div className={styles.coverBox}>
            {product.isBundle && (product.savingsInr ?? 0) > 0 ? (
              <span className={styles.bundleTag}>
                Save {formatInr(product.savingsInr ?? 0)} vs separate purchase
              </span>
            ) : null}
            {product.coverImageUrl ? (
              <Image
                className={styles.productCoverImage}
                src={product.coverImageUrl}
                alt={`${product.title} cover`}
                width={600}
                height={800}
                sizes="(max-width: 879px) calc(100vw - 2.5rem), 40vw"
                unoptimized={!product.coverImageUrl.startsWith('/') || product.coverImageUrl.startsWith('//')}
              />
            ) : <WorkbookCover variant={product.coverAccent} size="lg" />}
          </div>

          <div className={styles.infoCol}>
            <div className={styles.badges}>
              <span className={styles.levelBadge}>{product.level}</span>
              <span className={styles.typeBadge}>{product.productType}</span>
              {product.subjectCategory ? <span className={styles.typeBadge}>{product.subjectCategory}</span> : null}
            </div>

            <h1 id="product-title" className={styles.title}>
              {product.title}
            </h1>
            <p className={styles.subtitle}>{product.coverTitle}</p>

            <div className={styles.priceBox}>
              <ProductPrice
                priceInr={product.priceInr}
                currency={product.currency}
                isBundle={product.isBundle}
                comparisonPriceInr={product.comparisonPriceInr}
                showComparisonPrice
                size="lg"
              />
              <p className={styles.formatNote}>{product.formatNote}</p>
            </div>

            <p className={styles.description}>{product.longDescription}</p>

            <div className={styles.ctaRow}>
              <AddToCartButton
                slug={product.slug}
                product={product}
                label={
                  isAvailablePriceInr(product.priceInr, product.currency)
                    ? `Buy Now — ${formatInr(product.priceInr)}`
                    : 'Price unavailable'
                }
                variant="primary"
                mode="buy-now"
              />
              <AddToCartButton
                slug={product.slug}
                product={product}
                label={
                  isAvailablePriceInr(product.priceInr, product.currency)
                    ? `Add to Cart — ${formatInr(product.priceInr)}`
                    : 'Price unavailable'
                }
                variant="peach"
                mode="cart"
              />
              {product.samplePdfPath ? (
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setPreviewTarget(product)}
                >
                  Preview Sample
                </button>
              ) : null}
            </div>

            <div className={styles.deliveryCard}>
              <LockIcon size={18} />
              <p>
                <strong>Digital PDF Delivery:</strong> Delivered electronically
                immediately after server-side Razorpay verification. No physical
                book is shipped and no shipping fee applies.
              </p>
            </div>
          </div>
        </section>

        <section className={styles.detailsGrid} aria-label="Workbook details">
          <div className={styles.detailCard}>
            <h2>What you will receive</h2>
            <ul className={styles.checkList}>
              {product.whatYouReceive.map((item) => (
                <li key={item}>
                  <CheckCircleIcon size={18} className={styles.checkIcon} />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className={styles.detailCard}>
            <h2>Topics covered</h2>
            <ul className={styles.bulletList}>
              {product.topicsCovered.map((topic) => (
                <li key={topic}>{topic}</li>
              ))}
            </ul>
          </div>

          <div className={styles.detailCard}>
            <h2>Learning outcomes</h2>
            <ul className={styles.bulletList}>
              {product.learningOutcomes.map((outcome) => (
                <li key={outcome}>{outcome}</li>
              ))}
            </ul>
          </div>

          <div className={styles.detailCard}>
            <h2>How to use this workbook</h2>
            <ol className={styles.howList}>
              {product.howToUse.map((step) => (
                <li key={step.title}>
                  <strong>{step.title}:</strong> {step.detail}
                </li>
              ))}
            </ol>
          </div>
        </section>

        {product.samplePreviewImage && product.samplePdfPath ? (
          <section
            className={styles.sampleBanner}
            aria-labelledby="product-sample-heading"
          >
            <div className={styles.sampleThumb}>
              <Image
                src={product.samplePreviewImage}
                alt={
                  product.samplePreviewAlt || `Sample page from ${product.title}`
                }
                width={595}
                height={842}
              />
            </div>
            <div>
              <h2 id="product-sample-heading">Sample Preview</h2>
              <p>
                Inspect the actual page layout before purchasing. The free
                sample includes the cover, the How to Use guide, and a complete
                Day 1 practice lesson.
              </p>
              <div className={styles.sampleBtns}>
                <a
                  href={product.samplePdfPath}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-outline"
                >
                  <DownloadIcon size={18} />
                  <span>Open Free Sample PDF</span>
                </a>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setPreviewTarget(product)}
                >
                  Enlarge Sample Page
                </button>
              </div>
            </div>
          </section>
        ) : null}

        <section className={styles.faqSection} aria-labelledby="product-faq">
          <h2 id="product-faq" className={styles.centeredHeading}>
            Frequently Asked Questions
          </h2>
          <FAQAccordion items={faqItems} />
        </section>

        {relatedProducts.length > 0 ? (
          <section
            className={styles.relatedSection}
            aria-labelledby="related-heading"
          >
            <div className={styles.relatedHeader}>
              <h2 id="related-heading">Explore Other Options</h2>
              <Link href="/workbooks">View all workbooks</Link>
            </div>
            <div className={styles.relatedGrid}>
              {relatedProducts.map((related) => (
                <ProductCard
                  key={related.slug}
                  product={related}
                  onPreviewSample={(item) => setPreviewTarget(item)}
                />
              ))}
            </div>
          </section>
        ) : null}
      </div>

      <SamplePreviewModal
        product={previewTarget}
        onClose={() => setPreviewTarget(null)}
      />
    </div>
  );
}
