import Image from 'next/image';
import { SITE_CONFIG } from '@/data/site';
import styles from './BrandLogo.module.css';

interface BrandLogoProps {
  compact?: boolean;
}

export function BrandLogo({ compact = false }: BrandLogoProps) {
  return (
    <span className={`${styles.wrapper} ${compact ? styles.compact : ''}`}>
      <Image
        src={SITE_CONFIG.logoPath}
        alt={`${SITE_CONFIG.parentBrand} logo`}
        width={1024}
        height={682}
        className={styles.logoImage}
        priority
      />
      <span className={styles.domainText}>{SITE_CONFIG.brandName}</span>
    </span>
  );
}
