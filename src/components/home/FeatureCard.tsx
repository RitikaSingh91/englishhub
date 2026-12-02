import type { ReactNode } from 'react';
import styles from './FeatureCard.module.css';

interface FeatureCardProps {
  icon: ReactNode;
  title: string;
  description: string;
  accent?: 'blue' | 'peach';
}

export function FeatureCard({
  icon,
  title,
  description,
  accent = 'blue',
}: FeatureCardProps) {
  return (
    <article className={styles.card}>
      <div
        className={`${styles.iconBox} ${accent === 'peach' ? styles.peach : styles.blue}`}
      >
        {icon}
      </div>
      <h3 className={styles.title}>{title}</h3>
      <p className={styles.description}>{description}</p>
    </article>
  );
}
