'use client';

import { ShoppingBagIcon } from '@/components/common/Icons';
import { useCart } from './CartContext';
import styles from './CartButton.module.css';

export function CartButton() {
  const { itemCount, openDrawer } = useCart();

  return (
    <button
      type="button"
      className={styles.button}
      onClick={openDrawer}
      aria-label={`Open shopping cart${itemCount > 0 ? ` (${itemCount} items)` : ''}`}
    >
      <ShoppingBagIcon size={20} />
      <span className={styles.label}>Cart</span>
      {itemCount > 0 ? (
        <span className={styles.badge} aria-hidden="true">
          {itemCount}
        </span>
      ) : null}
    </button>
  );
}
