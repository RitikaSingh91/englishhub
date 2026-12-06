import styles from './LoadingState.module.css';

type LoadingVariant = 'page' | 'catalog' | 'detail' | 'admin' | 'table' | 'metrics';

export function LoadingState({
  label = 'Loading page',
  variant = 'page',
}: {
  label?: string;
  variant?: LoadingVariant;
}) {
  const count = variant === 'catalog' ? 3 : variant === 'table' ? 5 : 4;

  return (
    <section
      className={`${styles.state} ${styles[variant]}`}
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <div className={styles.label}>
        <span className={styles.spinner} aria-hidden="true" />
        <span>{label}</span>
      </div>
      <div className={styles.skeletons} aria-hidden="true">
        {Array.from({ length: count }, (_, index) => (
          <div className={styles.card} key={index}>
            <span className={styles.bar} />
            <span className={styles.bar} />
            <span className={`${styles.bar} ${styles.short}`} />
          </div>
        ))}
      </div>
    </section>
  );
}
