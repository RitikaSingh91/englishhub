import { formatInr } from '@/data/products';
import styles from './ProductPrice.module.css';

interface ProductPriceProps {
  priceInr: number;
  isBundle?: boolean;
  comparisonPriceInr?: number;
  showComparisonPrice?: boolean;
  size?: 'md' | 'lg';
}

export function ProductPrice({
  priceInr,
  isBundle = false,
  comparisonPriceInr,
  showComparisonPrice = false,
  size = 'md',
}: ProductPriceProps) {
  return (
    <div className={`${styles.wrapper} ${styles[size]}`}>
      {showComparisonPrice && comparisonPriceInr !== undefined && comparisonPriceInr > priceInr ? (
        <span className={styles.original}>{formatInr(comparisonPriceInr)}</span>
      ) : null}
      <span className={styles.current}>{formatInr(priceInr)}</span>
      {isBundle &&
      !showComparisonPrice &&
      comparisonPriceInr !== undefined &&
      comparisonPriceInr > priceInr ? (
        <span className={styles.note}>
          ({formatInr(comparisonPriceInr)} bought separately)
        </span>
      ) : null}
    </div>
  );
}
