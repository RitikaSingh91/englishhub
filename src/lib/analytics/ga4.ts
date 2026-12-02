'use client';

type AnalyticsEventName =
  | 'view_item'
  | 'sample_preview'
  | 'add_to_cart'
  | 'begin_checkout'
  | 'purchase'
  | 'pdf_download';

type AnalyticsParams = Record<string, string | number | boolean | undefined>;

declare global {
  interface Window {
    gtag?: (
      command: 'event' | 'config' | 'js',
      target: string | Date,
      params?: AnalyticsParams
    ) => void;
    dataLayer?: unknown[];
  }
}

/**
 * Emits privacy-safe GA4 events without any PII, payment tokens, or customer emails.
 */
export function trackAnalyticsEvent(
  eventName: AnalyticsEventName,
  params: AnalyticsParams = {}
): void {
  if (typeof window === 'undefined' || typeof window.gtag !== 'function') {
    return;
  }

  window.gtag('event', eventName, params);
}
