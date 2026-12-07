import type {
  CheckoutItemInput,
  CustomerDetails,
  OrderRecoveryRequest,
} from '@/types/order';
import type { Product } from '@/types/product';
import { isAvailablePriceInr } from '@/lib/products/pricing';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function validateCustomerDetails(input: unknown): {
  valid: boolean;
  data?: CustomerDetails;
  error?: string;
} {
  if (!input || typeof input !== 'object') {
    return { valid: false, error: 'Customer details are required.' };
  }

  const raw = input as Record<string, unknown>;
  const name = typeof raw.name === 'string' ? raw.name.trim() : '';
  const email = typeof raw.email === 'string' ? normalizeEmail(raw.email) : '';
  const phone = typeof raw.phone === 'string' ? raw.phone.trim() : '';

  if (name.length < 2 || name.length > 100) {
    return {
      valid: false,
      error: 'Please enter your full name (2 to 100 characters).',
    };
  }

  if (!EMAIL_REGEX.test(email) || email.length > 150) {
    return { valid: false, error: 'Please enter a valid email address.' };
  }

  if (phone && !/^[+\d\s()-]{7,20}$/.test(phone)) {
    return {
      valid: false,
      error: 'Please enter a valid phone number or leave it blank.',
    };
  }

  return {
    valid: true,
    data: {
      name,
      email,
      ...(phone ? { phone } : {}),
    },
  };
}

export function validateAndResolveCheckoutItems(input: unknown, catalog: Product[]): {
  valid: boolean;
  resolved?: { product: Product & { priceInr: number }; quantity: number }[];
  error?: string;
} {
  if (!Array.isArray(input) || input.length === 0) {
    return { valid: false, error: 'Your cart is empty.' };
  }

  if (input.length > 10) {
    return { valid: false, error: 'Too many line items in a single order.' };
  }

  const merged = new Map<string, number>();

  for (const rawItem of input) {
    if (!rawItem || typeof rawItem !== 'object') {
      return { valid: false, error: 'Invalid cart item format.' };
    }
    const item = rawItem as Partial<CheckoutItemInput>;
    const slug = typeof item.slug === 'string' ? item.slug.trim() : '';
    const qty =
      typeof item.quantity === 'number' && Number.isInteger(item.quantity)
        ? item.quantity
        : 1;

    if (!slug) {
      return { valid: false, error: 'Invalid workbook selection.' };
    }

    if (qty < 1 || qty > 10) {
      return {
        valid: false,
        error: 'Quantity must be between 1 and 10 per workbook.',
      };
    }

    const product = catalog.find((candidate) => candidate.slug === slug);
    if (!product) {
      return { valid: false, error: `Unknown product: ${slug}` };
    }
    if (!isAvailablePriceInr(product.priceInr, product.currency)) {
      return {
        valid: false,
        error: 'One or more workbooks have an unavailable price. Please contact support.',
      };
    }

    merged.set(product.slug, (merged.get(product.slug) ?? 0) + qty);
  }

  const resolved: {
    product: Product & { priceInr: number };
    quantity: number;
  }[] = [];
  for (const [slug, quantity] of merged.entries()) {
    const product = catalog.find((candidate) => candidate.slug === slug);
    if (product) {
      if (!isAvailablePriceInr(product.priceInr, product.currency)) {
        return {
          valid: false,
          error: 'One or more workbooks have an unavailable price. Please contact support.',
        };
      }
      resolved.push({ product: { ...product, priceInr: product.priceInr }, quantity });
    }
  }

  return { valid: true, resolved };
}

export function validateRecoveryInput(input: unknown): {
  valid: boolean;
  data?: OrderRecoveryRequest;
  error?: string;
} {
  if (!input || typeof input !== 'object') {
    return { valid: false, error: 'Order details and email are required.' };
  }

  const raw = input as Record<string, unknown>;
  const orderId = typeof raw.orderId === 'string' ? raw.orderId.trim() : '';
  const paymentId =
    typeof raw.paymentId === 'string' ? raw.paymentId.trim() : '';
  const email = typeof raw.email === 'string' ? normalizeEmail(raw.email) : '';

  if (!EMAIL_REGEX.test(email)) {
    return {
      valid: false,
      error: 'Please enter the email address you used at checkout.',
    };
  }

  if (!orderId && !paymentId) {
    return {
      valid: false,
      error:
        'Please enter your Razorpay Order ID (order_...) or Payment ID (pay_...).',
    };
  }

  if (orderId && !/^order_[A-Za-z0-9]+$/.test(orderId)) {
    return {
      valid: false,
      error: 'Order ID should look like order_XXXXXXXXXXXXXX.',
    };
  }

  if (paymentId && !/^pay_[A-Za-z0-9]+$/.test(paymentId)) {
    return {
      valid: false,
      error: 'Payment ID should look like pay_XXXXXXXXXXXXXX.',
    };
  }

  return {
    valid: true,
    data: {
      ...(orderId ? { orderId } : {}),
      ...(paymentId ? { paymentId } : {}),
      email,
    },
  };
}
