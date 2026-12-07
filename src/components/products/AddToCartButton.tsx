'use client';

import { useRouter } from 'next/navigation';
import { useCart } from '@/components/cart/CartContext';
import { isAvailablePriceInr } from '@/lib/products/pricing';
import type { Product, ProductSlug } from '@/types/product';

interface AddToCartButtonProps {
  slug: ProductSlug;
  product: Product;
  label?: string;
  variant?: 'primary' | 'peach' | 'outline';
  mode?: 'cart' | 'buy-now';
  fullWidth?: boolean;
  onAdded?: () => void;
}

export function AddToCartButton({
  slug,
  product,
  label = 'Purchase Workbook',
  variant = 'primary',
  mode = 'cart',
  fullWidth = false,
  onAdded,
}: AddToCartButtonProps) {
  const { addItem } = useCart();
  const router = useRouter();
  const isPriceAvailable = isAvailablePriceInr(
    product.priceInr,
    product.currency
  );

  function handleClick() {
    if (!isPriceAvailable) {
      return;
    }

    if (mode === 'buy-now') {
      addItem(slug, product, false);
      router.push('/checkout');
      return;
    }
    addItem(slug, product, true);
    onAdded?.();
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
      disabled={!isPriceAvailable}
    >
      {isPriceAvailable ? label : 'Price unavailable'}
    </button>
  );
}
