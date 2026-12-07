'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { getProductBySlug } from '@/data/products';
import { trackAnalyticsEvent } from '@/lib/analytics/ga4';
import { isAvailablePriceInr } from '@/lib/products/pricing';
import type { CartItem, Product, ProductSlug } from '@/types/product';

const STORAGE_KEY = 'ler_cart_v1';
const CART_EVENT = 'ler-cart-updated';
const EMPTY_CART_SNAPSHOT = '[]';

export interface ResolvedCartItem {
  product: Product;
  quantity: number;
  lineTotalInr: number | null;
}

type CatalogStatus = 'loading' | 'ready' | 'error';

interface CartContextValue {
  items: ResolvedCartItem[];
  isHydrated: boolean;
  itemCount: number;
  subtotalInr: number | null;
  finalTotalInr: number | null;
  canCheckout: boolean;
  catalogStatus: CatalogStatus;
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
        typeof saved.shortTitle === 'string' &&
        (typeof saved.priceInr === 'number' || saved.priceInr === null) &&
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
  const [catalogProducts, setCatalogProducts] = useState<Map<string, Product>>(
    () => new Map()
  );
  const [catalogStatus, setCatalogStatus] =
    useState<CatalogStatus>('loading');

  const rawItems = useMemo(() => parseCartSnapshot(snapshot), [snapshot]);
  const catalogRequestId = useRef(0);

  const requestCatalog = useCallback(async () => {
    const requestId = ++catalogRequestId.current;
    const response = await fetch('/api/products', { cache: 'no-store' });
    if (!response.ok) {
      throw new Error('Unable to verify current workbook prices.');
    }

    const payload = (await response.json()) as { products?: Product[] };
    if (!Array.isArray(payload.products)) {
      throw new Error('The workbook catalog response is invalid.');
    }

    const products = new Map(
      payload.products
        .filter(
          (product) =>
            product &&
            typeof product.slug === 'string' &&
            typeof product.title === 'string' &&
            (typeof product.priceInr === 'number' ||
              product.priceInr === null)
        )
        .map((product) => [product.slug, product])
    );
    return { requestId, products };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const requestId = catalogRequestId.current + 1;
    void requestCatalog()
      .then(({ requestId, products }) => {
        if (!cancelled && requestId === catalogRequestId.current) {
          setCatalogProducts(products);
          setCatalogStatus('ready');
        }
      })
      .catch((error) => {
        console.error('Unable to refresh cart product prices:', error);
        if (!cancelled && requestId === catalogRequestId.current) {
          setCatalogStatus('error');
        }
      });
    return () => {
      cancelled = true;
    };
  }, [requestCatalog]);

  const refreshCatalog = useCallback(async () => {
    setCatalogStatus('loading');
    const requestId = catalogRequestId.current + 1;
    try {
      const { requestId, products } = await requestCatalog();
      if (requestId === catalogRequestId.current) {
        setCatalogProducts(products);
        setCatalogStatus('ready');
      }
    } catch (error) {
      console.error('Unable to refresh cart product prices:', error);
      if (requestId === catalogRequestId.current) {
        setCatalogStatus('error');
      }
    }
  }, [requestCatalog]);

  const openDrawer = useCallback(() => {
    setIsDrawerOpen(true);
    void refreshCatalog();
  }, [refreshCatalog]);
  const closeDrawer = useCallback(() => setIsDrawerOpen(false), []);

  const addItem = useCallback(
    (slug: ProductSlug, productData?: Product, openCartDrawer = true) => {
      const product =
        productData ?? catalogProducts.get(slug) ?? getProductBySlug(slug);
      if (!product || !isAvailablePriceInr(product.priceInr, product.currency)) {
        setAnnouncement(
          'This workbook price is unavailable. Please try again later.'
        );
        return;
      }

      setCatalogProducts((current) => new Map(current).set(slug, product));
      void refreshCatalog();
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
    [catalogProducts, refreshCatalog]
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
        const fallbackProduct = entry.product ?? getProductBySlug(entry.slug);
        const product =
          (catalogStatus === 'ready'
            ? catalogProducts.get(entry.slug)
            : undefined) ??
          (fallbackProduct
            ? {
                ...fallbackProduct,
                priceInr: null,
                comparisonPriceInr: undefined,
                savingsInr: undefined,
              }
            : undefined);
        if (!product) {
          return null;
        }
        return {
          product,
          quantity: entry.quantity,
          lineTotalInr: isAvailablePriceInr(product.priceInr, product.currency)
            ? product.priceInr * entry.quantity
            : null,
        };
      })
      .filter((entry): entry is ResolvedCartItem => entry !== null);
  }, [catalogProducts, catalogStatus, rawItems]);

  const itemCount = useMemo(
    () => resolvedItems.reduce((sum, item) => sum + item.quantity, 0),
    [resolvedItems]
  );

  const canCheckout = catalogStatus === 'ready' &&
    resolvedItems.length > 0 &&
    resolvedItems.every((item) => item.lineTotalInr !== null);
  const subtotalInr = useMemo(
    () =>
      canCheckout
        ? resolvedItems.reduce((sum, item) => sum + (item.lineTotalInr ?? 0), 0)
        : null,
    [canCheckout, resolvedItems]
  );

  const value = useMemo<CartContextValue>(
    () => ({
      items: resolvedItems,
      isHydrated,
      itemCount,
      subtotalInr,
      finalTotalInr: subtotalInr,
      canCheckout,
      catalogStatus,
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
      canCheckout,
      catalogStatus,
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
