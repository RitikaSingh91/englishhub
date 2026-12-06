'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { CheckCircleIcon, RefreshIcon } from '@/components/common/Icons';
import { LoadingState } from '@/components/common/LoadingState';
import { formatInr } from '@/data/products';
import { SITE_CONFIG } from '@/data/site';
import { trackAnalyticsEvent } from '@/lib/analytics/ga4';
import type { OrderLinksResponse } from '@/types/order';
import { PDFDownloadButton } from './PDFDownloadButton';
import styles from './OrderConfirmation.module.css';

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

async function requestOrderLinks(
  orderId: string,
  claimToken: string,
  signal: AbortSignal
): Promise<OrderLinksResponse> {
  const res = await fetch('/api/orders/links', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ orderId, claimToken }),
    signal,
  });

  const json = (await res.json()) as OrderLinksResponse & { error?: string };
  if (!res.ok) {
    throw new Error(json.error || 'Could not verify order status.');
  }
  return json;
}

export function OrderConfirmation() {
  const searchParams = useSearchParams();
  const recentSnapshot = useSyncExternalStore(
    subscribeRecentOrders,
    getRecentOrdersSnapshot,
    getServerRecentOrdersSnapshot
  );

  const { orderId, claimToken } = useMemo(() => {
    const queryOrder = searchParams.get('order') ?? '';
    const queryToken = searchParams.get('token') ?? '';
    if (queryOrder && queryToken) {
      return { orderId: queryOrder, claimToken: queryToken };
    }
    try {
      const parsed = JSON.parse(recentSnapshot);
      if (
        Array.isArray(parsed) &&
        parsed[0]?.orderId &&
        parsed[0]?.claimToken
      ) {
        return {
          orderId: String(parsed[0].orderId),
          claimToken: String(parsed[0].claimToken),
        };
      }
    } catch {
      // Ignore parse error
    }
    return { orderId: '', claimToken: '' };
  }, [searchParams, recentSnapshot]);

  const [data, setData] = useState<OrderLinksResponse | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [refreshTick, setRefreshTick] = useState(0);

  const handleManualRefresh = useCallback(() => {
    setErrorMsg('');
    setRefreshTick((n) => n + 1);
  }, []);

  useEffect(() => {
    if (!orderId || !claimToken) {
      return;
    }

    let cancelled = false;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 15_000);

    requestOrderLinks(orderId, claimToken, controller.signal)
      .then((json) => {
        if (cancelled) {
          return;
        }
        setData(json);
        setErrorMsg('');
        if (json.status === 'paid') {
          trackAnalyticsEvent('purchase', {
            transaction_id: json.orderId,
            currency: 'INR',
            value: json.amountInr ?? 0,
          });
        }
      })
      .catch((error: unknown) => {
        if (cancelled) {
          return;
        }
        setErrorMsg(
          controller.signal.aborted
            ? 'Order verification timed out. Please refresh your download links or try Order Recovery.'
            : error instanceof Error
            ? error.message
            : 'Connection error while checking your order.'
        );
      });

    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [orderId, claimToken, refreshTick]);

  // Poll automatically while payment is still pending confirmation
  useEffect(() => {
    if (data?.status !== 'pending') {
      return;
    }
    const timer = window.setTimeout(() => {
      setRefreshTick((n) => n + 1);
    }, 4500);
    return () => window.clearTimeout(timer);
  }, [data?.status]);

  if (!orderId || !claimToken) {
    return (
      <div className={styles.card}>
        <h1>Order verification needed</h1>
        <p className={styles.errorText}>
          No active order token was found in this link. Use Order Recovery to
          verify your purchase.
        </p>
        <div className={styles.actions}>
          <Link href="/order-recovery" className="btn btn-primary">
            Go to Order Recovery
          </Link>
          <Link href="/contact" className="btn btn-outline">
            Contact Support
          </Link>
        </div>
      </div>
    );
  }

  if (!data && !errorMsg) {
    return <LoadingState label="Verifying your order and download links" variant="detail" />;
  }

  if (errorMsg || !data) {
    return (
      <div className={styles.card}>
        <h1>Order verification needed</h1>
        <p className={styles.errorText}>
          {errorMsg || 'We could not locate this order.'}
        </p>
        <div className={styles.actions}>
          <Link href="/order-recovery" className="btn btn-primary">
            Go to Order Recovery
          </Link>
          <Link href="/contact" className="btn btn-outline">
            Contact Support
          </Link>
        </div>
      </div>
    );
  }

  if (data.status === 'pending') {
    return (
      <div className={styles.card}>
        <h1>Confirming your payment…</h1>
        <p className={styles.muted}>
          {data.message ||
            'Your bank is still confirming the transaction. This page refreshes automatically.'}
        </p>
        <p className={styles.ref}>Order reference: {data.orderId}</p>
        <div className={styles.actions}>
          <button
            type="button"
            className="btn btn-outline"
            onClick={handleManualRefresh}
          >
            <RefreshIcon size={18} />
            <span>Check Status Now</span>
          </button>
          <Link href="/order-recovery" className="btn btn-ghost">
            Find My Order Later
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.card}>
      <div className={styles.successHeader}>
        <CheckCircleIcon size={28} className={styles.successIcon} />
        <div>
          <p className={styles.eyebrow}>Payment Verified</p>
          <h1 className={styles.title}>
            Payment Successful! Your English Workbook is Ready to Download.
          </h1>
        </div>
      </div>

      <div className={styles.metaBox}>
        <div>
          <span className={styles.metaLabel}>Order Reference</span>
          <strong className={styles.metaValue}>{data.orderId}</strong>
        </div>
        {typeof data.amountInr === 'number' ? (
          <div>
            <span className={styles.metaLabel}>Amount Paid</span>
            <strong className={styles.metaValue}>
              {formatInr(data.amountInr)}
            </strong>
          </div>
        ) : null}
      </div>

      {data.items && data.items.length > 0 ? (
        <div className={styles.sectionBlock}>
          <h2>Purchased Workbooks</h2>
          <ul className={styles.itemList}>
            {data.items.map((item) => (
              <li key={item.slug}>
                <span>{item.title}</span>
                <span>
                  Qty {item.quantity} · {formatInr(item.unitPriceInr)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className={styles.sectionBlock}>
        <h2>Your PDF Downloads</h2>
        <div className={styles.downloadStack}>
          {data.links.map((link) =>
            link.unavailableReason || !link.url ? (
              <div key={link.label} className={styles.missingNotice}>
                <strong>{link.label}</strong>
                <p>
                  {link.unavailableReason === 'limit_reached' ? (
                    'The download limit for this workbook has been reached.'
                  ) : link.unavailableReason === 'revoked' ? (
                    'This download permission is no longer active. Please contact support if you need help.'
                  ) : (
                    <>
                      The purchased PDF is currently unavailable. Please contact{' '}
                      <a href={`mailto:${SITE_CONFIG.supportEmail}`}>
                        {SITE_CONFIG.supportEmail}
                      </a>{' '}
                      with order reference <code>{data.orderId}</code>.
                    </>
                  )}
                </p>
              </div>
            ) : (
              <PDFDownloadButton
                key={link.label}
                label={link.label}
                url={link.url}
                orderId={data.orderId}
              />
            )
          )}
        </div>
      </div>

      <div className={styles.expiryNote}>
        <p>
          Download links expire after 10 minutes. If a link
          expires, click Refresh Links below or visit{' '}
          <Link href="/order-recovery">Order Recovery</Link> with your Order ID
          and purchase email.
        </p>
        <div className={styles.actions}>
          <button
            type="button"
            className="btn btn-outline"
            onClick={handleManualRefresh}
          >
            <RefreshIcon size={18} />
            <span>Refresh Download Links</span>
          </button>
          <Link href="/workbooks" className="btn btn-ghost">
            Back to Workbooks
          </Link>
        </div>
      </div>
    </div>
  );
}
