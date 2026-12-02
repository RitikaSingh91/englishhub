'use client';

import { useMemo, useState } from 'react';
import type { Product } from '@/types/product';
import { ProductCard } from './ProductCard';
import { SamplePreviewModal } from './SamplePreviewModal';
import styles from './ProductGrid.module.css';

interface ProductGridProps {
  products: Product[];
  showFilters?: boolean;
}

type FilterOption = 'all' | 'single' | 'bundle';

export function ProductGrid({
  products,
  showFilters = false,
}: ProductGridProps) {
  const [filter, setFilter] = useState<FilterOption>('all');
  const [previewProduct, setPreviewProduct] = useState<Product | null>(null);

  const filteredProducts = useMemo(() => {
    if (filter === 'all') {
      return products;
    }
    return products.filter((product) => product.category === filter);
  }, [products, filter]);

  return (
    <>
      {showFilters ? (
        <div
          className={styles.filterBar}
          role="group"
          aria-label="Filter workbooks by category"
        >
          <button
            type="button"
            className={`${styles.filterBtn} ${filter === 'all' ? styles.active : ''}`}
            onClick={() => setFilter('all')}
          >
            All Workbooks ({products.length})
          </button>
          <button
            type="button"
            className={`${styles.filterBtn} ${filter === 'single' ? styles.active : ''}`}
            onClick={() => setFilter('single')}
          >
            Individual Workbooks
          </button>
          <button
            type="button"
            className={`${styles.filterBtn} ${filter === 'bundle' ? styles.active : ''}`}
            onClick={() => setFilter('bundle')}
          >
            Complete Bundle
          </button>
        </div>
      ) : null}

      <div className={styles.grid}>
        {filteredProducts.map((product) => (
          <ProductCard
            key={product.slug}
            product={product}
            onPreviewSample={(item) => setPreviewProduct(item)}
          />
        ))}
      </div>

      <SamplePreviewModal
        product={previewProduct}
        onClose={() => setPreviewProduct(null)}
      />
    </>
  );
}
