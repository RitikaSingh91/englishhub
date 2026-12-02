import { formatInr } from '@/data/products';
import styles from './ProductPrice.module.css';

interface ProductPriceProps {
  priceInr: number;
  isBundle?: boolean;
  comparisonPriceInr?: number;
  size?: 'md' | 'lg';
}

export function ProductPrice({
  priceInr,
  isBundle = false,
  comparisonPriceInr,
  size = 'md',
}: ProductPriceProps) {
  return (
    <div className={`${styles.wrapper} ${styles[size]}`}>
      <span className={styles.current}>{formatInr(priceInr)}</span>
      {isBundle && comparisonPriceInr !== undefined && comparisonPriceInr > priceInr ? (
        <span className={styles.note}>
          ({formatInr(comparisonPriceInr)} bought separately)
        </span>
      ) : null}
    </div>
  );
}
