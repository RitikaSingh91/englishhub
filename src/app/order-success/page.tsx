import type { Metadata } from 'next';
import { Suspense } from 'react';
import { OrderConfirmation } from '@/components/checkout/OrderConfirmation';
import { LoadingState } from '@/components/common/LoadingState';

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
          fallback={<LoadingState label="Verifying your order and download links" variant="detail" />}
        >
          <OrderConfirmation />
        </Suspense>
      </div>
    </section>
  );
}
