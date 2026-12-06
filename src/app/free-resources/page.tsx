import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { Breadcrumbs } from '@/components/common/Breadcrumbs';
import { DownloadIcon } from '@/components/common/Icons';
import { SectionHeading } from '@/components/common/SectionHeading';
import { CTASection } from '@/components/home/CTASection';
import { formatInr, getWorkbookConfigById } from '@/data/products';
import { buildBreadcrumbJsonLd } from '@/lib/seo/structured-data';
import styles from './page.module.css';

export const metadata: Metadata = {
  title: 'Free English Learning Resources & Sample PDFs',
  description:
    'Download free Day 1 sample pages from our Basic and Advanced English workbooks, learn the 20-minute daily routine, and access free video lessons.',
  alternates: {
    canonical: '/free-resources',
  },
};

export default function FreeResourcesPage() {
  const basicBook = getWorkbookConfigById('basic');
  const advancedBook = getWorkbookConfigById('adv');
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: 'Home', path: '/' },
    { name: 'Free Resources', path: '/free-resources' },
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
            items={[{ label: 'Home', href: '/' }, { label: 'Free Resources' }]}
          />

          <SectionHeading
            align="left"
            eyebrow="Try Before You Buy"
            title="Free English Sample PDFs & Practice Guides"
            subtitle="Preview real Day 1 pages from both 60-day workbooks, try our busy-day practice schedule, and explore free lessons from Ritika Singh."
          />

          <div className={styles.sampleGrid}>
            <article className={styles.sampleCard}>
              <div className={styles.imageWrap}>
                <Image
                  src="/pdf/samples/sample-basic.jpg"
                  alt="Day 1 sample page from 60 Days to Better English"
                  width={595}
                  height={842}
                />
              </div>
              <div className={styles.cardBody}>
                <span className={styles.badge}>Basic to Intermediate</span>
                <h2>60 Days to Better English — Free Sample</h2>
                <p>
                  Includes the workbook cover, the complete How to Use guide,
                  and Day 1: <em>My English Journey</em> (Vocabulary, Basic
                  Sentence Order, 30–60s Speaking, Writing, Phrase of the Day,
                  and Check-in).
                </p>
                <div className={styles.btnRow}>
                  <a
                    href="/pdf/samples/Sample_Basic_English_Workbook.pdf"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-primary"
                  >
                    <DownloadIcon size={18} />
                    <span>Open Basic Sample PDF</span>
                  </a>
                  <Link
                    href="/workbooks/basic-to-intermediate-english-workbook"
                    className="btn btn-outline"
                  >
                    View Full Workbook ({formatInr(basicBook?.price ?? 0)})
                  </Link>
                </div>
              </div>
            </article>

            <article className={styles.sampleCard}>
              <div className={styles.imageWrap}>
                <Image
                  src="/pdf/samples/sample-advanced.jpg"
                  alt="Day 1 sample page from 60 Days to Advanced English Communication"
                  width={595}
                  height={842}
                />
              </div>
              <div className={styles.cardBody}>
                <span className={`${styles.badge} ${styles.badgePeach}`}>
                  Intermediate to Advanced
                </span>
                <h2>60 Days to Advanced English Communication — Free Sample</h2>
                <p>
                  Includes the cover, How to Use schedule, and Day 1:{' '}
                  <em>Small Talk and Networking</em> (Idioms & phrasal verbs,
                  Present Perfect vs Past Simple, 90-second networking
                  speaking, and professional message writing).
                </p>
                <div className={styles.btnRow}>
                  <a
                    href="/pdf/samples/Sample_Advanced_English_Workbook.pdf"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-primary"
                  >
                    <DownloadIcon size={18} />
                    <span>Open Advanced Sample PDF</span>
                  </a>
                  <Link
                    href="/workbooks/intermediate-to-advanced-english-workbook"
                    className="btn btn-outline"
                  >
                    View Full Workbook ({formatInr(advancedBook?.price ?? 0)})
                  </Link>
                </div>
              </div>
            </article>
          </div>
        </div>
      </section>

      <section className="section section-surface">
        <div className="container">
          <div className={styles.routineGrid}>
            <div className={styles.routineBox}>
              <h2>Recommended Daily Practice Routine</h2>
              <p>
                Inside every workbook, each day is structured to fit real life:
                aim for 30–45 minutes when you have time, or use the 20-minute
                busy-day version so you never break your streak.
              </p>
              <ul className={styles.routineList}>
                <li>
                  <strong>Vocabulary (5–10 min):</strong> Read word meanings and
                  examples aloud, then speak or write your own sentence.
                </li>
                <li>
                  <strong>Grammar (10–15 min):</strong> Study one rule, compare
                  common errors, and verify your answers in the Answer Key.
                </li>
                <li>
                  <strong>Speaking (5–10 min):</strong> Answer guiding questions
                  aloud for 30–90 seconds and record yourself on your phone.
                </li>
                <li>
                  <strong>Writing & Check-in (5–10 min):</strong> Write a short
                  guided response and check off your daily reflection.
                </li>
              </ul>
            </div>

          </div>
        </div>
      </section>

      <CTASection />
    </>
  );
}
