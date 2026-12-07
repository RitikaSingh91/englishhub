import { formatInr } from '@/data/products';
import { isAvailablePriceInr } from '@/lib/products/pricing';
import styles from './ProductPrice.module.css';

interface ProductPriceProps {
  priceInr: number | null;
  currency?: string;
  isBundle?: boolean;
  comparisonPriceInr?: number;
  showComparisonPrice?: boolean;
  size?: 'md' | 'lg';
}

export function ProductPrice({
  priceInr,
  currency = 'INR',
  isBundle = false,
  comparisonPriceInr,
  showComparisonPrice = false,
  size = 'md',
}: ProductPriceProps) {
  const isPriceAvailable = isAvailablePriceInr(priceInr, currency);

  return (
    <div className={`${styles.wrapper} ${styles[size]}`}>
      {isPriceAvailable &&
      showComparisonPrice &&
      comparisonPriceInr !== undefined &&
      comparisonPriceInr > priceInr ? (
        <span className={styles.original}>{formatInr(comparisonPriceInr)}</span>
      ) : null}
      <span className={styles.current}>
        {isPriceAvailable ? formatInr(priceInr) : 'Price unavailable'}
      </span>
      {isPriceAvailable &&
      isBundle &&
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
