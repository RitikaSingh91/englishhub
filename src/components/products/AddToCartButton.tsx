'use client';

import { useRouter } from 'next/navigation';
import { useCart } from '@/components/cart/CartContext';
import type { Product, ProductSlug } from '@/types/product';

interface AddToCartButtonProps {
  slug: ProductSlug;
  product?: Product;
  label?: string;
  variant?: 'primary' | 'peach' | 'outline';
  mode?: 'cart' | 'buy-now';
  fullWidth?: boolean;
}

export function AddToCartButton({
  slug,
  product,
  label = 'Purchase Workbook',
  variant = 'primary',
  mode = 'cart',
  fullWidth = false,
}: AddToCartButtonProps) {
  const { addItem } = useCart();
  const router = useRouter();

  function handleClick() {
    if (mode === 'buy-now') {
      addItem(slug, product, false);
      router.push('/checkout');
      return;
    }
    addItem(slug, product, true);
  }

  const variantClass =
    variant === 'peach'
      ? 'btn-peach'
      : variant === 'outline'
        ? 'btn-outline'
        : 'btn-primary';

  return (
    <button
      type="button"
      className={`btn ${variantClass}`}
      style={fullWidth ? { width: '100%' } : undefined}
      onClick={handleClick}
    >
      {label}
    </button>
  );
}
