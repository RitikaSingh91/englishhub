'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import {
  CloseIcon,
  MinusIcon,
  PlusIcon,
  ShoppingBagIcon,
  TrashIcon,
} from '@/components/common/Icons';
import { formatInr } from '@/data/products';
import { useCart } from './CartContext';
import styles from './CartDrawer.module.css';

export function CartDrawer() {
  const {
    items,
    itemCount,
    subtotalInr,
    finalTotalInr,
    canCheckout,
    catalogStatus,
    isDrawerOpen,
    closeDrawer,
    removeItem,
    updateQuantity,
    announcement,
  } = useCart();

  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isDrawerOpen) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const timer = window.setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 20);

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        closeDrawer();
      }
    }

    document.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [isDrawerOpen, closeDrawer]);

  return (
    <>
      <div className="sr-only" role="status" aria-live="polite">
        {announcement}
      </div>

      {isDrawerOpen ? (
        <div className={styles.overlay}>
          <div
            className={styles.backdrop}
            onClick={closeDrawer}
            aria-hidden="true"
          />
          <aside
            className={styles.drawer}
            role="dialog"
            aria-modal="true"
            aria-label="Shopping cart"
          >
            <div className={styles.header}>
              <div className={styles.titleRow}>
                <ShoppingBagIcon size={20} />
                <h2 className={styles.title}>
                  Your Cart ({itemCount})
                </h2>
              </div>
              <button
                ref={closeBtnRef}
                type="button"
                className={styles.closeBtn}
                onClick={closeDrawer}
                aria-label="Close shopping cart"
              >
                <CloseIcon size={20} />
              </button>
            </div>

            <div className={styles.body}>
              {items.length === 0 ? (
                <div className={styles.empty}>
                  <p className={styles.emptyTitle}>Your cart is empty</p>
                  <p className={styles.emptyText}>
                    Explore our 60-day English practice workbooks to start
                    learning.
                  </p>
                  <Link
                    href="/workbooks"
                    className="btn btn-primary"
                    onClick={closeDrawer}
                  >
                    Browse Workbooks
                  </Link>
                </div>
              ) : (
                <ul className={styles.itemList}>
                  {items.map(({ product, quantity, lineTotalInr }) => (
                    <li key={product.slug} className={styles.itemCard}>
                      <div className={styles.itemMain}>
                        <div>
                          <Link
                            href={`/workbooks/${product.slug}`}
                            className={styles.itemTitle}
                            onClick={closeDrawer}
                          >
                            {product.title}
                          </Link>
                          <p className={styles.itemMeta}>
                            {product.productType} · {product.level}
                          </p>
                        </div>
                        <button
                          type="button"
                          className={styles.removeBtn}
                          onClick={() => removeItem(product.slug)}
                          aria-label={`Remove ${product.title}`}
                        >
                          <TrashIcon size={16} />
                        </button>
                      </div>

                      <div className={styles.itemFooter}>
                        <div className={styles.qtyControl}>
                          <button
                            type="button"
                            className={styles.qtyBtn}
                            onClick={() =>
                              updateQuantity(product.slug, quantity - 1)
                            }
                            aria-label={`Decrease quantity for ${product.title}`}
                          >
                            <MinusIcon size={14} />
                          </button>
                          <span className={styles.qtyValue} aria-live="polite">
                            {quantity}
                          </span>
                          <button
                            type="button"
                            className={styles.qtyBtn}
                            onClick={() =>
                              updateQuantity(product.slug, quantity + 1)
                            }
                            aria-label={`Increase quantity for ${product.title}`}
                          >
                            <PlusIcon size={14} />
                          </button>
                        </div>
                        <span className={styles.linePrice}>
                          {lineTotalInr === null
                            ? catalogStatus === 'loading'
                              ? 'Checking price…'
                              : 'Price unavailable'
                            : formatInr(lineTotalInr)}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {items.length > 0 ? (
              <div className={styles.footer}>
                <div className={styles.summaryRow}>
                  <span>Subtotal</span>
                  <span>
                    {subtotalInr === null
                      ? 'Price unavailable'
                      : formatInr(subtotalInr)}
                  </span>
                </div>
                <div className={styles.summaryRow}>
                  <span>Digital PDF Delivery</span>
                  <span className={styles.freeDelivery}>Free (Instant)</span>
                </div>
                <div className={`${styles.summaryRow} ${styles.totalRow}`}>
                  <span>Total Payable</span>
                  <span>
                    {finalTotalInr === null
                      ? 'Price unavailable'
                      : formatInr(finalTotalInr)}
                  </span>
                </div>
                <p className={styles.digitalNote}>
                  Digital PDF products only. No physical shipping charges.
                </p>
                {canCheckout ? (
                  <Link
                    href="/checkout"
                    className="btn btn-primary"
                    style={{ width: '100%' }}
                    onClick={closeDrawer}
                  >
                    Proceed to Checkout
                  </Link>
                ) : (
                  <div>
                    <button
                      type="button"
                      className="btn btn-primary"
                      style={{ width: '100%' }}
                      disabled
                    >
                      Price unavailable
                    </button>
                    <p className={styles.digitalNote} role="status">
                      {catalogStatus === 'error'
                        ? 'Current prices could not be verified. Please refresh and try again.'
                        : 'Checkout is unavailable until every workbook has a valid current price.'}
                    </p>
                  </div>
                )}
              </div>
            ) : null}
          </aside>
        </div>
      ) : null}
    </>
  );
}
