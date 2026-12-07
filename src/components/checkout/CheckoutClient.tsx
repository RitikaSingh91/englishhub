'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCart } from '@/components/cart/CartContext';
import {
  LockIcon,
  MinusIcon,
  PlusIcon,
  TrashIcon,
} from '@/components/common/Icons';
import { formatInr } from '@/data/products';
import { SITE_CONFIG } from '@/data/site';
import { LoadingState } from '@/components/common/LoadingState';
import { trackAnalyticsEvent } from '@/lib/analytics/ga4';
import { isAvailablePriceInr } from '@/lib/products/pricing';
import type { CheckoutResponse } from '@/types/order';
import styles from './CheckoutClient.module.css';

interface RazorpayHandlerResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayInstance {
  open: () => void;
  on: (
    event: 'payment.failed',
    cb: (response: { error?: { description?: string; metadata?: { order_id?: string; payment_id?: string } } }) => void
  ) => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

function loadRazorpayCheckoutScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (typeof window !== 'undefined' && window.Razorpay) {
      resolve();
      return;
    }
    const existing = document.querySelector<HTMLScriptElement>(
      'script[data-razorpay-checkout="true"]'
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener(
        'error',
        () => reject(new Error('Failed to load Razorpay checkout.')),
        { once: true }
      );
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.dataset.razorpayCheckout = 'true';
    script.onload = () => resolve();
    script.onerror = () =>
      reject(new Error('Could not load Razorpay checkout script.'));
    document.head.appendChild(script);
  });
}

function saveRecentOrderLocally(orderId: string, claimToken: string) {
  try {
    const raw = window.localStorage.getItem('ler_recent_orders');
    const list = raw ? (JSON.parse(raw) as unknown[]) : [];
    const safeList = Array.isArray(list) ? list : [];
    const next = [
      { orderId, claimToken, savedAt: Date.now() },
      ...safeList.filter(
        (entry): entry is { orderId: string; claimToken: string; savedAt: number } =>
          Boolean(entry) &&
          typeof entry === 'object' &&
          (entry as { orderId?: string }).orderId !== orderId
      ),
    ].slice(0, 8);
    window.localStorage.setItem('ler_recent_orders', JSON.stringify(next));
  } catch {
    // Ignore localStorage failure
  }
}

export function CheckoutClient() {
  const {
    items,
    isHydrated,
    subtotalInr,
    finalTotalInr,
    canCheckout,
    catalogStatus,
    updateQuantity,
    removeItem,
    clearCart,
  } = useCart();
  const router = useRouter();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMsg('');
    setStatusMsg('');

    if (items.length === 0) {
      setErrorMsg('Your cart is empty. Please add a workbook first.');
      return;
    }

    if (!canCheckout || finalTotalInr === null) {
      setErrorMsg(
        'Current workbook prices are unavailable. Please refresh your cart before checkout.'
      );
      return;
    }

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedPhone = phone.trim();

    if (trimmedName.length < 2) {
      setErrorMsg('Please enter your full name.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMsg('Please enter a valid email address for your receipt.');
      return;
    }

    setSubmitting(true);
    setStatusMsg('Creating secure Razorpay order…');

    try {
      trackAnalyticsEvent('begin_checkout', {
        currency: 'INR',
        value: finalTotalInr,
      });

      const createRes = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: items.map((entry) => ({
            slug: entry.product.slug,
            quantity: entry.quantity,
          })),
          customer: {
            name: trimmedName,
            email: trimmedEmail,
            phone: trimmedPhone || undefined,
          },
        }),
      });

      const createJson = (await createRes.json()) as Partial<CheckoutResponse> & {
        error?: string;
      };

      if (
        !createRes.ok ||
        !createJson.orderId ||
        !createJson.keyId ||
        !createJson.claimToken
      ) {
        throw new Error(
          createJson.error || 'Could not initialize payment. Please try again.'
        );
      }

      await loadRazorpayCheckoutScript();

      if (!window.Razorpay) {
        throw new Error('Razorpay checkout failed to initialize.');
      }

      const orderId = createJson.orderId;
      const claimToken = createJson.claimToken;
      let paymentHandlerStarted = false;

      const rzp = new window.Razorpay({
        key: createJson.keyId,
        amount: createJson.amount,
        currency: createJson.currency || 'INR',
        name: SITE_CONFIG.brandName,
        description: createJson.description || 'English Practice Workbooks (PDF)',
        order_id: orderId,
        prefill: {
          name: trimmedName,
          email: trimmedEmail,
          contact: trimmedPhone || undefined,
        },
        theme: {
          color: '#8E4352',
        },
        modal: {
          ondismiss: () => {
            setSubmitting(false);
            setStatusMsg('');
            if (!paymentHandlerStarted) {
              router.push('/payment-failure');
            }
          },
        },
        handler: async (response: RazorpayHandlerResponse) => {
          paymentHandlerStarted = true;
          setStatusMsg('Payment received. Verifying on server…');
          saveRecentOrderLocally(orderId, claimToken);

          try {
            const verifyRes = await fetch('/api/payment-verification', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                claimToken,
              }),
            });

            if (verifyRes.ok) {
              clearCart();
            }
          } catch {
            // Order confirmation page also reconciles pending orders safely.
          }

          router.push(
            `/order-success?order=${encodeURIComponent(orderId)}&token=${encodeURIComponent(claimToken)}`
          );
        },
      });

      rzp.on('payment.failed', (failure) => {
        const paymentId = failure.error?.metadata?.payment_id;
        const failedOrderId = failure.error?.metadata?.order_id;
        if (paymentId && failedOrderId) {
          void fetch('/api/payment-failure', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ orderId: failedOrderId, paymentId, claimToken }),
          }).catch((failureError: unknown) => {
            console.error('Unable to verify failed payment:', failureError);
          });
        }
        setSubmitting(false);
        setStatusMsg('');
        setErrorMsg(
          failure.error?.description
            ? `Payment failed: ${failure.error.description}. You have not been charged.`
            : 'Payment did not complete. Please try again.'
        );
        router.push('/payment-failure');
      });

      rzp.open();
    } catch (error) {
      setSubmitting(false);
      setStatusMsg('');
      setErrorMsg(
        error instanceof Error
          ? error.message
          : 'Unable to start checkout. Please try again.'
      );
    }
  }

  if (!isHydrated) {
    return <LoadingState label="Loading your cart" variant="detail" />;
  }

  if (items.length === 0) {
    return (
      <div className={styles.emptyCard}>
        <h2>Your cart is empty</h2>
        <p>
          Select one of our 60-day English PDF workbooks or the complete bundle
          before checking out.
        </p>
        <Link href="/workbooks" className="btn btn-primary">
          Browse Workbooks
        </Link>
      </div>
    );
  }

  return (
    <div className={styles.grid}>
      <section className={styles.card} aria-labelledby="checkout-form-heading">
        <h2 id="checkout-form-heading">Your Details</h2>
        <p className={styles.helperText}>
          Enter the name and email address to attach to your Razorpay payment
          receipt and order recovery record.
        </p>

        <form onSubmit={handleSubmit} className={styles.form} noValidate>
          <div className={styles.field}>
            <label htmlFor="checkout-name">Full Name *</label>
            <input
              id="checkout-name"
              name="name"
              type="text"
              autoComplete="name"
              required
              maxLength={100}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Ananya Sharma"
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="checkout-email">Email Address *</label>
            <input
              id="checkout-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              maxLength={150}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="checkout-phone">Phone Number (optional)</label>
            <input
              id="checkout-phone"
              name="phone"
              type="tel"
              autoComplete="tel"
              maxLength={20}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98765 43210"
            />
          </div>

          {!canCheckout ? (
            <div className={styles.errorBox} role="alert">
              {catalogStatus === 'error'
                ? 'Current prices could not be verified. Refresh the page to try again.'
                : 'Checkout is unavailable until every workbook has a valid current price.'}
            </div>
          ) : null}

          {errorMsg ? (
            <div className={styles.errorBox} role="alert">
              {errorMsg}
            </div>
          ) : null}

          {statusMsg ? (
            <div className={styles.statusBox} role="status" aria-live="polite">
              {statusMsg}
            </div>
          ) : null}

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%' }}
            disabled={submitting || !canCheckout}
          >
            <LockIcon size={18} />
            <span>
              {submitting
                ? 'Processing Secure Checkout…'
                : finalTotalInr === null
                  ? 'Price unavailable'
                  : `Pay ${formatInr(finalTotalInr)} Securely with Razorpay`}
            </span>
          </button>

          <p className={styles.securityNote}>
            Supports UPI, cards, net banking, and wallets. Prices are verified
            on our server before payment starts.
          </p>
        </form>
      </section>

      <aside className={styles.card} aria-labelledby="order-summary-heading">
        <h2 id="order-summary-heading">Order Summary</h2>

        <ul className={styles.summaryList}>
          {items.map(({ product, quantity, lineTotalInr }) => (
            <li key={product.slug} className={styles.summaryItem}>
              <div className={styles.summaryTop}>
                <div>
                  <p className={styles.itemTitle}>{product.title}</p>
                  <p className={styles.itemMeta}>
                    {product.productType} ·{' '}
                    {isAvailablePriceInr(product.priceInr, product.currency)
                      ? `${formatInr(product.priceInr)} each`
                      : catalogStatus === 'loading'
                        ? 'Checking price…'
                        : 'Price unavailable'}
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

              <div className={styles.summaryBottom}>
                <div className={styles.qtyControl}>
                  <button
                    type="button"
                    className={styles.qtyBtn}
                    onClick={() => updateQuantity(product.slug, quantity - 1)}
                    aria-label={`Decrease quantity for ${product.title}`}
                  >
                    <MinusIcon size={14} />
                  </button>
                  <span className={styles.qtyValue}>{quantity}</span>
                  <button
                    type="button"
                    className={styles.qtyBtn}
                    onClick={() => updateQuantity(product.slug, quantity + 1)}
                    aria-label={`Increase quantity for ${product.title}`}
                  >
                    <PlusIcon size={14} />
                  </button>
                </div>
                <span className={styles.lineTotal}>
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

        <div className={styles.totals}>
          <div className={styles.totalRow}>
            <span>Subtotal</span>
            <span>
              {subtotalInr === null
                ? 'Price unavailable'
                : formatInr(subtotalInr)}
            </span>
          </div>
          <div className={styles.totalRow}>
            <span>Digital Delivery</span>
            <span className={styles.freeTag}>₹0 (Instant PDF)</span>
          </div>
          <div className={`${styles.totalRow} ${styles.grandTotal}`}>
            <span>Final Payable Amount</span>
            <span>
              {finalTotalInr === null
                ? 'Price unavailable'
                : formatInr(finalTotalInr)}
            </span>
          </div>
        </div>
      </aside>
    </div>
  );
}
