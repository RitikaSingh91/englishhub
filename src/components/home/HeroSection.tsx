import Link from 'next/link';
import { ArrowRightIcon } from '@/components/common/Icons';
import { WorkbookCover } from '@/components/common/WorkbookCover';
import styles from './HeroSection.module.css';

export function HeroSection() {
  return (
    <section className={styles.hero} aria-labelledby="hero-heading">
      <div className="container">
        <div className={styles.grid}>
          <div className={styles.content}>
            <span className={styles.badge}>
              Digital PDF Workbooks · Instant Download
            </span>
            <h1 id="hero-heading" className={styles.headline}>
              Build Your English Confidence, One Day at a Time.
            </h1>
            <p className={styles.lead}>
              Practical English-learning workbooks designed to help you improve
              your vocabulary, grammar, speaking, and writing skills through
              consistent daily practice.
            </p>
            <div className={styles.actions}>
              <Link href="/workbooks" className="btn btn-primary">
                <span>Explore Workbooks</span>
                <ArrowRightIcon size={18} />
              </Link>
              <a href="#free-sample" className="btn btn-peach">
                Preview a Free Sample
              </a>
            </div>
            <p className={styles.supporting}>
              Learn at your own pace. Practice every day. Make steady progress.
            </p>
          </div>

          <div className={styles.mockupCol} aria-hidden="true">
            <div className={styles.mockupBackdrop}>
              <div className={styles.bookPrimary}>
                <WorkbookCover variant="blue" size="md" />
              </div>
              <div className={styles.bookSecondary}>
                <WorkbookCover variant="peach" size="md" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
