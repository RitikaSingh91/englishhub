'use client';

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { getProductBySlug } from '@/data/products';
import { trackAnalyticsEvent } from '@/lib/analytics/ga4';
import type { CartItem, Product, ProductSlug } from '@/types/product';

const STORAGE_KEY = 'ler_cart_v1';
const CART_EVENT = 'ler-cart-updated';
const EMPTY_CART_SNAPSHOT = '[]';

export interface ResolvedCartItem {
  product: Product;
  quantity: number;
  lineTotalInr: number;
}

interface CartContextValue {
  items: ResolvedCartItem[];
  isHydrated: boolean;
  itemCount: number;
  subtotalInr: number;
  finalTotalInr: number;
  isDrawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  addItem: (slug: ProductSlug, product?: Product, openCartDrawer?: boolean) => void;
  removeItem: (slug: ProductSlug) => void;
  updateQuantity: (slug: ProductSlug, quantity: number) => void;
  clearCart: () => void;
  announcement: string;
}

const CartContext = createContext<CartContextValue | null>(null);

function subscribeToCart(callback: () => void): () => void {
  if (typeof window === 'undefined') {
    return () => {};
  }
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) {
      callback();
    }
  };
  window.addEventListener('storage', onStorage);
  window.addEventListener(CART_EVENT, callback);
  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener(CART_EVENT, callback);
  };
}

function getCartSnapshot(): string {
  if (typeof window === 'undefined') {
    return EMPTY_CART_SNAPSHOT;
  }
  try {
    return window.localStorage.getItem(STORAGE_KEY) ?? EMPTY_CART_SNAPSHOT;
  } catch {
    return EMPTY_CART_SNAPSHOT;
  }
}

function getServerCartSnapshot(): string {
  return EMPTY_CART_SNAPSHOT;
}

function getHydratedSnapshot(): boolean {
  return true;
}

function getServerHydratedSnapshot(): boolean {
  return false;
}

function parseCartSnapshot(snapshot: string): CartItem[] {
  try {
    const parsed = JSON.parse(snapshot);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.flatMap((entry): CartItem[] => {
      if (!entry || typeof entry.slug !== 'string' || typeof entry.quantity !== 'number' || entry.quantity < 1 || entry.quantity > 10) return [];
      const saved = entry.product;
      const savedProduct = saved && saved.slug === entry.slug && typeof saved.title === 'string' &&
        typeof saved.shortTitle === 'string' && typeof saved.priceInr === 'number' &&
        typeof saved.level === 'string' && typeof saved.productType === 'string'
        ? saved as Product
        : undefined;
      const product = savedProduct ?? getProductBySlug(entry.slug);
      return product ? [{ slug: entry.slug, quantity: entry.quantity, product }] : [];
    });
  } catch {
    return [];
  }
}

function writeCartSnapshot(items: CartItem[]): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    window.dispatchEvent(new Event(CART_EVENT));
  } catch {
    // Ignore storage quota errors
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const snapshot = useSyncExternalStore(
    subscribeToCart,
    getCartSnapshot,
    getServerCartSnapshot
  );
  const isHydrated = useSyncExternalStore(
    subscribeToCart,
    getHydratedSnapshot,
    getServerHydratedSnapshot
  );

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [announcement, setAnnouncement] = useState('');

  const rawItems = useMemo(() => parseCartSnapshot(snapshot), [snapshot]);

  const openDrawer = useCallback(() => setIsDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setIsDrawerOpen(false), []);

  const addItem = useCallback(
    (slug: ProductSlug, productData?: Product, openCartDrawer = true) => {
      const product = productData ?? getProductBySlug(slug);
      if (!product) {
        return;
      }

      const current = parseCartSnapshot(getCartSnapshot());
      const existing = current.find((item) => item.slug === slug);
      const next = existing
        ? current.map((item) =>
            item.slug === slug
              ? { ...item, product, quantity: Math.min(10, item.quantity + 1) }
              : item
          )
        : [...current, { slug, quantity: 1, product }];

      writeCartSnapshot(next);

      trackAnalyticsEvent('add_to_cart', {
        currency: 'INR',
        value: product.priceInr,
        item_id: product.slug,
        item_name: product.title,
      });

      setAnnouncement(`Added ${product.title} to cart.`);
      if (openCartDrawer) {
        setIsDrawerOpen(true);
      }
    },
    []
  );

  const removeItem = useCallback((slug: ProductSlug) => {
    const current = parseCartSnapshot(getCartSnapshot());
    const product = current.find((item) => item.slug === slug)?.product;
    writeCartSnapshot(current.filter((item) => item.slug !== slug));
    if (product) {
      setAnnouncement(`Removed ${product.title} from cart.`);
    }
  }, []);

  const updateQuantity = useCallback((slug: ProductSlug, quantity: number) => {
    const current = parseCartSnapshot(getCartSnapshot());
    if (quantity <= 0) {
      writeCartSnapshot(current.filter((item) => item.slug !== slug));
      return;
    }
    const clamped = Math.max(1, Math.min(10, Math.floor(quantity)));
    writeCartSnapshot(
      current.map((item) =>
        item.slug === slug ? { ...item, quantity: clamped } : item
      )
    );
  }, []);

  const clearCart = useCallback(() => {
    writeCartSnapshot([]);
  }, []);

  const resolvedItems = useMemo<ResolvedCartItem[]>(() => {
    return rawItems
      .map((entry) => {
        const product = entry.product ?? getProductBySlug(entry.slug);
        if (!product) {
          return null;
        }
        return {
          product,
          quantity: entry.quantity,
          lineTotalInr: product.priceInr * entry.quantity,
        };
      })
      .filter((entry): entry is ResolvedCartItem => entry !== null);
  }, [rawItems]);

  const itemCount = useMemo(
    () => resolvedItems.reduce((sum, item) => sum + item.quantity, 0),
    [resolvedItems]
  );

  const subtotalInr = useMemo(
    () => resolvedItems.reduce((sum, item) => sum + item.lineTotalInr, 0),
    [resolvedItems]
  );

  const value = useMemo<CartContextValue>(
    () => ({
      items: resolvedItems,
      isHydrated,
      itemCount,
      subtotalInr,
      finalTotalInr: subtotalInr,
      isDrawerOpen,
      openDrawer,
      closeDrawer,
      addItem,
      removeItem,
      updateQuantity,
      clearCart,
      announcement,
    }),
    [
      resolvedItems,
      isHydrated,
      itemCount,
      subtotalInr,
      isDrawerOpen,
      openDrawer,
      closeDrawer,
      addItem,
      removeItem,
      updateQuantity,
      clearCart,
      announcement,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within CartProvider.');
  }
  return ctx;
}
