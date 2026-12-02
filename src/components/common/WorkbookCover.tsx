import styles from './WorkbookCover.module.css';

interface WorkbookCoverProps {
  variant: 'blue' | 'peach' | 'bundle';
  size?: 'sm' | 'md' | 'lg';
}

function SingleCover({
  tone,
  title,
  subtitle,
  levelLabel,
}: {
  tone: 'blue' | 'peach';
  title: string;
  subtitle: string;
  levelLabel: string;
}) {
  return (
    <div
      className={`${styles.book} ${tone === 'blue' ? styles.bookBlue : styles.bookPeach}`}
    >
      <span className={styles.spine} aria-hidden="true" />
      <span className={styles.circleTop} aria-hidden="true" />
      <span className={styles.circleBottom} aria-hidden="true" />

      <div className={styles.bookInner}>
        <div className={styles.topRow}>
          <span className={styles.pdfTag}>PDF Workbook</span>
          <span className={styles.daysTag}>60 Days</span>
        </div>

        <div className={styles.titleBlock}>
          <p className={styles.bookTitle}>{title}</p>
          <p className={styles.bookSub}>{subtitle}</p>
          <div className={styles.skillPills}>
            <span>Vocabulary</span>
            <span>Grammar</span>
            <span>Speaking</span>
            <span>Writing</span>
          </div>
        </div>

        <div className={styles.bookFooter}>
          <span className={styles.brand}>EnglishHub · Ritika Singh</span>
          <span className={styles.level}>{levelLabel}</span>
        </div>
      </div>
    </div>
  );
}

export function WorkbookCover({ variant, size = 'md' }: WorkbookCoverProps) {
  if (variant === 'bundle') {
    return (
      <div className={`${styles.stage} ${styles[size]} ${styles.bundleStage}`}>
        <div className={styles.bundleBack}>
          <SingleCover
            tone="blue"
            title="60 Days to Better English"
            subtitle="Daily foundation practice"
            levelLabel="Basic to Intermediate"
          />
        </div>
        <div className={styles.bundleFront}>
          <SingleCover
            tone="peach"
            title="60 Days to Advanced English Communication"
            subtitle="Confident, natural expression"
            levelLabel="Intermediate to Advanced"
          />
        </div>
      </div>
    );
  }

  return (
    <div className={`${styles.stage} ${styles[size]}`}>
      {variant === 'blue' ? (
        <SingleCover
          tone="blue"
          title="60 Days to Better English"
          subtitle="A Daily Practice E-Book for Vocabulary, Grammar, Speaking and Writing"
          levelLabel="Beginner to Intermediate"
        />
      ) : (
        <SingleCover
          tone="peach"
          title="60 Days to Advanced English Communication"
          subtitle="From Intermediate to Confident, Professional, and Fluent Expression"
          levelLabel="Intermediate to Advanced"
        />
      )}
    </div>
  );
}
