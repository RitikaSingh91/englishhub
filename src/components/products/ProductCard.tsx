'use client';

import Link from 'next/link';
import Image from 'next/image';
import { WorkbookCover } from '@/components/common/WorkbookCover';
import { formatInr } from '@/data/products';
import { isAvailablePriceInr } from '@/lib/products/pricing';
import type { Product } from '@/types/product';
import { AddToCartButton } from './AddToCartButton';
import { ProductPrice } from './ProductPrice';
import styles from './ProductCard.module.css';

interface ProductCardProps {
  product: Product;
  onPreviewSample?: (product: Product) => void;
}

export function ProductCard({ product, onPreviewSample }: ProductCardProps) {
  return (
    <article
      className={`${styles.card} ${product.isBundle ? styles.featuredCard : ''}`}
    >
      <div className={styles.coverArea}>
        {product.isBundle && (product.savingsInr ?? 0) > 0 ? (
          <span className={styles.bundleBadge}>
            Save {formatInr(product.savingsInr ?? 0)} vs buying separately
          </span>
        ) : null}
        {product.coverImageUrl ? (
          <Image
            className={styles.productCoverImage}
            src={product.coverImageUrl}
            alt={`${product.title} cover`}
            width={400}
            height={500}
            sizes="(max-width: 600px) calc(100vw - 2.5rem), (max-width: 1024px) 50vw, 33vw"
            unoptimized={!product.coverImageUrl.startsWith('/') || product.coverImageUrl.startsWith('//')}
          />
        ) : <WorkbookCover variant={product.coverAccent} size="sm" />}
      </div>

      <div className={styles.content}>
        <div className={styles.metaRow}>
          <span className={styles.levelBadge}>{product.level}</span>
          <span className={styles.typeBadge}>{product.productType}</span>
          {product.subjectCategory ? <span className={styles.typeBadge}>{product.subjectCategory}</span> : null}
        </div>

        <h3 className={styles.title}>
          <Link href={`/workbooks/${product.slug}`}>{product.title}</Link>
        </h3>

        <p className={styles.description}>{product.shortDescription}</p>

        <div className={styles.priceRow}>
          <ProductPrice
            priceInr={product.priceInr}
            currency={product.currency}
            isBundle={product.isBundle}
            comparisonPriceInr={product.comparisonPriceInr}
            showComparisonPrice
          />
        </div>

        <div className={styles.actions}>
          <AddToCartButton
            slug={product.slug}
            product={product}
            label={
              isAvailablePriceInr(product.priceInr, product.currency)
                ? `Add to Cart — ${formatInr(product.priceInr)}`
                : 'Price unavailable'
            }
            variant={product.isBundle ? 'primary' : 'peach'}
            fullWidth
          />
          <div className={styles.secondaryActions}>
            {onPreviewSample ? (
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => onPreviewSample(product)}
              >
                Preview Sample
              </button>
            ) : (
              <a
                href={product.samplePdfPath || '/free-resources'}
                target={product.samplePdfPath ? '_blank' : undefined}
                rel={product.samplePdfPath ? 'noopener noreferrer' : undefined}
                className="btn btn-outline"
              >
                Preview Sample
              </a>
            )}
            <Link
              href={`/workbooks/${product.slug}`}
              className="btn btn-ghost"
            >
              View Details
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
