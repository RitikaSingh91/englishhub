'use client';

import { useMemo, useState, useSyncExternalStore, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LockIcon } from '@/components/common/Icons';
import { SITE_CONFIG } from '@/data/site';
import styles from './OrderRecoveryForm.module.css';

interface SavedOrderRef {
  orderId: string;
  claimToken: string;
  savedAt: number;
}

const RECENT_ORDERS_KEY = 'ler_recent_orders';
const EMPTY_LIST = '[]';

function subscribeRecentOrders(cb: () => void): () => void {
  if (typeof window === 'undefined') {
    return () => {};
  }
  const onStorage = (e: StorageEvent) => {
    if (e.key === RECENT_ORDERS_KEY) {
      cb();
    }
  };
  window.addEventListener('storage', onStorage);
  return () => window.removeEventListener('storage', onStorage);
}

function getRecentOrdersSnapshot(): string {
  if (typeof window === 'undefined') {
    return EMPTY_LIST;
  }
  try {
    return window.localStorage.getItem(RECENT_ORDERS_KEY) ?? EMPTY_LIST;
  } catch {
    return EMPTY_LIST;
  }
}

function getServerRecentOrdersSnapshot(): string {
  return EMPTY_LIST;
}

export function OrderRecoveryForm() {
  const router = useRouter();
  const [orderId, setOrderId] = useState('');
  const [paymentId, setPaymentId] = useState('');
  const [email, setEmail] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const recentSnapshot = useSyncExternalStore(
    subscribeRecentOrders,
    getRecentOrdersSnapshot,
    getServerRecentOrdersSnapshot
  );

  const recentOrders = useMemo<SavedOrderRef[]>(() => {
    try {
      const parsed = JSON.parse(recentSnapshot);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }, [recentSnapshot]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMsg('');
    setSubmitting(true);

    try {
      const res = await fetch('/api/orders/recover', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: orderId.trim() || undefined,
          paymentId: paymentId.trim() || undefined,
          email: email.trim(),
        }),
      });

      const json = (await res.json()) as {
        orderId?: string;
        claimToken?: string;
        error?: string;
      };

      if (!res.ok || !json.orderId || !json.claimToken) {
        throw new Error(json.error || 'Could not verify your order details.');
      }

      router.push(
        `/order-success?order=${encodeURIComponent(json.orderId)}&token=${encodeURIComponent(json.claimToken)}`
      );
    } catch (error) {
      setErrorMsg(
        error instanceof Error
          ? error.message
          : 'Unable to recover your order right now.'
      );
      setSubmitting(false);
    }
  }

  return (
    <div className={styles.wrapper}>
      <div className={styles.card}>
        <h1>Find Your Workbook Order</h1>
        <p className={styles.lead}>
          For your security, we verify both your purchase email and your Razorpay
          order or payment reference before restoring download access.
        </p>

        <form onSubmit={handleSubmit} className={styles.form} noValidate>
          <div className={styles.field}>
            <label htmlFor="recovery-email">Email Used at Checkout *</label>
            <input
              id="recovery-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </div>

          <div className={styles.twoCol}>
            <div className={styles.field}>
              <label htmlFor="recovery-order-id">Razorpay Order ID</label>
              <input
                id="recovery-order-id"
                type="text"
                autoComplete="off"
                value={orderId}
                onChange={(e) => setOrderId(e.target.value)}
                placeholder="order_XXXXXXXXXXXXXX"
              />
            </div>

            <div className={styles.field}>
              <label htmlFor="recovery-payment-id">
                Or Razorpay Payment ID
              </label>
              <input
                id="recovery-payment-id"
                type="text"
                autoComplete="off"
                value={paymentId}
                onChange={(e) => setPaymentId(e.target.value)}
                placeholder="pay_XXXXXXXXXXXXXX"
              />
            </div>
          </div>

          {errorMsg ? (
            <div className={styles.errorBox} role="alert">
              {errorMsg}
            </div>
          ) : null}

          <button
            type="submit"
            className="btn btn-primary"
            disabled={submitting}
          >
            <LockIcon size={18} />
            <span>
              {submitting ? 'Verifying Order…' : 'Verify & Open Download Page'}
            </span>
          </button>
        </form>

        <p className={styles.supportNote}>
          Still unable to access your workbook? Email{' '}
          <a href={`mailto:${SITE_CONFIG.supportEmail}`}>
            {SITE_CONFIG.supportEmail}
          </a>{' '}
          with your Razorpay Payment ID and checkout email.
        </p>
      </div>

      {recentOrders.length > 0 ? (
        <div className={styles.savedCard}>
          <h2>Orders Saved on This Browser</h2>
          <ul className={styles.savedList}>
            {recentOrders.map((item) => (
              <li key={item.orderId}>
                <Link
                  href={`/order-success?order=${encodeURIComponent(item.orderId)}&token=${encodeURIComponent(item.claimToken)}`}
                >
                  Open Order {item.orderId}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
