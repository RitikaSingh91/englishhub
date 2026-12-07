'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { DownloadIcon } from '@/components/common/Icons';
import { SectionHeading } from '@/components/common/SectionHeading';
import { SamplePreviewModal } from '@/components/products/SamplePreviewModal';
import type { Product } from '@/types/product';
import styles from './ProductPreview.module.css';

interface ProductPreviewClientProps {
  products: Product[];
}

export function ProductPreviewClient({
  products,
}: ProductPreviewClientProps) {
  const [selectedSample, setSelectedSample] = useState<Product | null>(null);
  const basic = products.find(
    (product) => product.slug === 'basic-to-intermediate-english-workbook'
  );
  const advanced = products.find(
    (product) => product.slug === 'intermediate-to-advanced-english-workbook'
  );

  return (
    <section
      className="section"
      id="free-sample"
      aria-labelledby="sample-heading"
    >
      <div className="container">
        <SectionHeading
          headingId="sample-heading"
          eyebrow="Look Inside Before You Buy"
          title="Preview Free Workbook Sample Pages"
          subtitle="Inspect the actual workbook layout—including the cover, How to Use guide, and Day 1 Vocabulary, Grammar, Speaking, and Writing exercises."
        />

        <div className={styles.layout}>
          <div className={styles.pagesGrid}>
            {basic ? (
              <div className={styles.sampleCard}>
                <button
                  type="button"
                  className={styles.thumbButton}
                  onClick={() => setSelectedSample(basic)}
                  aria-label={`Enlarge Basic to Intermediate Day 1 sample page for ${basic.title}`}
                >
                  <Image
                    src="/pdf/samples/sample-basic.jpg"
                    alt={`Day 1 sample page from ${basic.title}`}
                    width={595}
                    height={842}
                    className={styles.thumbImg}
                  />
                </button>
                <div className={styles.cardMeta}>
                  <span className={styles.tag}>Basic to Intermediate</span>
                  <h3 className={styles.cardTitle}>
                    Day 1: My English Journey
                  </h3>
                  <div className={styles.cardLinks}>
                    <button
                      type="button"
                      className="btn btn-outline"
                      onClick={() => setSelectedSample(basic)}
                    >
                      Enlarge Page
                    </button>
                    <a
                      href="/pdf/samples/Sample_Basic_English_Workbook.pdf"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-ghost"
                    >
                      <DownloadIcon size={16} />
                      <span>Sample PDF</span>
                    </a>
                  </div>
                </div>
              </div>
            ) : null}

            {advanced ? (
              <div className={styles.sampleCard}>
                <button
                  type="button"
                  className={styles.thumbButton}
                  onClick={() => setSelectedSample(advanced)}
                  aria-label={`Enlarge Intermediate to Advanced Day 1 sample page for ${advanced.title}`}
                >
                  <Image
                    src="/pdf/samples/sample-advanced.jpg"
                    alt={`Day 1 sample page from ${advanced.title}`}
                    width={595}
                    height={842}
                    className={styles.thumbImg}
                  />
                </button>
                <div className={styles.cardMeta}>
                  <span className={`${styles.tag} ${styles.tagPeach}`}>
                    Intermediate to Advanced
                  </span>
                  <h3 className={styles.cardTitle}>
                    Day 1: Small Talk & Networking
                  </h3>
                  <div className={styles.cardLinks}>
                    <button
                      type="button"
                      className="btn btn-outline"
                      onClick={() => setSelectedSample(advanced)}
                    >
                      Enlarge Page
                    </button>
                    <a
                      href="/pdf/samples/Sample_Advanced_English_Workbook.pdf"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-ghost"
                    >
                      <DownloadIcon size={16} />
                      <span>Sample PDF</span>
                    </a>
                  </div>
                </div>
              </div>
            ) : null}
          </div>

          <div className={styles.summaryBox}>
            <h3>What is inside the free sample?</h3>
            <ul className={styles.checkList}>
              <li>Official workbook cover and 6-phase overview</li>
              <li>
                <strong>How to Use This E-Book</strong> (30–45 min & 20-min
                busy-day routine)
              </li>
              <li>
                Complete Day 1 lesson with Vocabulary table, Grammar practice,
                Speaking prompt, Writing task, Phrase of the Day, and Daily
                Check-in
              </li>
            </ul>
            <p className={styles.note}>
              Only selected sample pages are shared publicly. Complete 60-day
              PDFs are delivered securely after checkout.
            </p>
            <div className={styles.summaryActions}>
              <a
                href="/pdf/samples/Sample_Basic_English_Workbook.pdf"
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-outline"
              >
                <DownloadIcon size={18} />
                <span>Open Basic Sample PDF</span>
              </a>
              <Link href="/workbooks" className="btn btn-primary">
                Purchase Complete Workbook
              </Link>
            </div>
          </div>
        </div>
      </div>

      <SamplePreviewModal
        product={selectedSample}
        onClose={() => setSelectedSample(null)}
      />
    </section>
  );
}
