import Link from 'next/link';
import { ArrowRightIcon } from '@/components/common/Icons';
import styles from './CTASection.module.css';

interface CTASectionProps {
  title?: string;
  subtitle?: string;
  buttonLabel?: string;
  buttonHref?: string;
}

export function CTASection({
  title = 'Start Practicing English Today',
  subtitle = 'Choose a workbook and take the next step in your English-learning journey.',
  buttonLabel = 'Explore Workbooks',
  buttonHref = '/workbooks',
}: CTASectionProps) {
  return (
    <section className="section" aria-labelledby="final-cta-heading">
      <div className="container">
        <div className={styles.box}>
          <div className={styles.textCol}>
            <h2 id="final-cta-heading" className={styles.title}>
              {title}
            </h2>
            <p className={styles.subtitle}>{subtitle}</p>
          </div>
          <Link href={buttonHref} className="btn btn-primary">
            <span>{buttonLabel}</span>
            <ArrowRightIcon size={18} />
          </Link>
        </div>
      </div>
    </section>
  );
}
