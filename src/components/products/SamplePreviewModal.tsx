'use client';

import { useEffect, useRef } from 'react';
import Image from 'next/image';
import { CloseIcon, DownloadIcon } from '@/components/common/Icons';
import { trackAnalyticsEvent } from '@/lib/analytics/ga4';
import { formatInr } from '@/data/products';
import { isAvailablePriceInr } from '@/lib/products/pricing';
import type { Product } from '@/types/product';
import { AddToCartButton } from './AddToCartButton';
import styles from './SamplePreviewModal.module.css';

interface SamplePreviewModalProps {
  product: Product | null;
  onClose: () => void;
}

export function SamplePreviewModal({
  product,
  onClose,
}: SamplePreviewModalProps) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!product) {
      return;
    }

    trackAnalyticsEvent('sample_preview', {
      item_id: product.slug,
      item_name: product.title,
    });

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const timer = window.setTimeout(() => {
      closeRef.current?.focus();
    }, 20);

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose();
      }
    }

    document.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [product, onClose]);

  if (!product) {
    return null;
  }

  return (
    <div className={styles.overlay}>
      <div
        className={styles.backdrop}
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="sample-modal-title"
      >
        <div className={styles.header}>
          <div>
            <p className={styles.eyebrow}>Free Sample Preview</p>
            <h2 id="sample-modal-title" className={styles.title}>
              {product.coverTitle}
            </h2>
          </div>
          <button
            ref={closeRef}
            type="button"
            className={styles.closeBtn}
            onClick={onClose}
            aria-label="Close sample preview"
          >
            <CloseIcon size={20} />
          </button>
        </div>

        <div className={styles.body}>
          <p className={styles.caption}>
            Selected pages shown below: Cover, How to Use guide, and Day 1
            practice layout.
          </p>

          {product.samplePreviewImage ? (
            <div className={styles.imageFrame}>
              <Image
                src={product.samplePreviewImage}
                alt={
                  product.samplePreviewAlt ||
                  `Sample page from ${product.title}`
                }
                width={595}
                height={842}
                className={styles.image}
              />
            </div>
          ) : null}
        </div>

        <div className={styles.footer}>
          {product.samplePdfPath ? (
            <a
              href={product.samplePdfPath}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-outline"
            >
              <DownloadIcon size={18} />
              <span>Open Full Sample PDF</span>
            </a>
          ) : null}
          <AddToCartButton
            slug={product.slug}
            product={product}
            label={
              isAvailablePriceInr(product.priceInr, product.currency)
                ? `Add to Cart — ${formatInr(product.priceInr)}`
                : 'Price unavailable'
            }
            variant="primary"
            onAdded={onClose}
          />
        </div>
      </div>
    </div>
  );
}
