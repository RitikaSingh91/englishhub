'use client';

import { useMemo, useState } from 'react';
import type { Product } from '@/types/product';
import { ProductCard } from './ProductCard';
import { SamplePreviewModal } from './SamplePreviewModal';
import { getLearningLevelGroup, type LearningLevelGroup } from '@/lib/products/learning-level';
import styles from './ProductGrid.module.css';

interface ProductGridProps {
  products: Product[];
  showFilters?: boolean;
  showLevelSections?: boolean;
}

type FilterOption = 'all' | 'single' | 'bundle';
const LEVEL_GROUPS: LearningLevelGroup[] = ['Basic', 'Intermediate', 'Advanced', 'All Levels'];

export function ProductGrid({
  products,
  showFilters = false,
  showLevelSections = false,
}: ProductGridProps) {
  const [filter, setFilter] = useState<FilterOption>('all');
  const [previewProduct, setPreviewProduct] = useState<Product | null>(null);

  const filteredProducts = useMemo(() => {
    if (filter === 'all') {
      return products;
    }
    return products.filter((product) => product.category === filter);
  }, [products, filter]);
  const groupedProducts = useMemo(
    () => LEVEL_GROUPS.map((level) => ({
      level,
      products: filteredProducts.filter(
        (product) => getLearningLevelGroup(product.level) === level
      ),
    })).filter((group) => group.products.length > 0),
    [filteredProducts]
  );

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

      {showLevelSections ? groupedProducts.map(({ level, products: levelProducts }) => (
        <section className={styles.levelSection} key={level} aria-labelledby={`workbook-level-${level.toLowerCase().replace(/\s+/g, '-')}`}>
          <h2 className={styles.levelHeading} id={`workbook-level-${level.toLowerCase().replace(/\s+/g, '-')}`}>
            {level === 'All Levels' ? level : `${level} Workbooks`}
          </h2>
          <div className={styles.grid}>
            {levelProducts.map((product) => (
              <ProductCard
                key={product.slug}
                product={product}
                onPreviewSample={(item) => setPreviewProduct(item)}
              />
            ))}
          </div>
        </section>
      )) : <div className={styles.grid}>
        {filteredProducts.map((product) => (
          <ProductCard
            key={product.slug}
            product={product}
            onPreviewSample={(item) => setPreviewProduct(item)}
          />
        ))}
      </div>}

      <SamplePreviewModal
        product={previewProduct}
        onClose={() => setPreviewProduct(null)}
      />
    </>
  );
}
