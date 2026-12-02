import type { Metadata } from 'next';
import { Suspense } from 'react';
import { OrderConfirmation } from '@/components/checkout/OrderConfirmation';

export const metadata: Metadata = {
  title: 'Your Order & PDF Download',
  description: 'Verify your order status and download your purchased PDF workbooks.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function OrderSuccessPage() {
  return (
    <section className="section">
      <div className="container-narrow">
        <Suspense
          fallback={
            <div
              style={{
                background: '#ffffff',
                border: '1px solid #dfd8c3',
                borderRadius: '20px',
                padding: '2rem',
              }}
            >
              <h1>Verifying your order…</h1>
              <p>Please wait a moment while we load your download links.</p>
            </div>
          }
        >
          <OrderConfirmation />
        </Suspense>
      </div>
    </section>
  );
}
