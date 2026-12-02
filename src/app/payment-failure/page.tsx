import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Payment Not Completed',
  description: 'Your EnglishHub payment was not completed. You can return to checkout and try again.',
  robots: { index: false, follow: false },
};

export default function PaymentFailurePage() {
  return (
    <section className="section">
      <div className="container-narrow">
        <div
          style={{
            background: '#ffffff',
            border: '1px solid #dfd8c3',
            borderRadius: '20px',
            padding: '2rem',
          }}
        >
          <h1>Payment not completed</h1>
          <p>
            Your payment was not confirmed, and your cart is still available.
            You can return to checkout and try again.
          </p>
          <p>
            If your bank shows a debit, allow a few minutes for the payment
            status to update, then use Order Recovery to check your purchase.
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem' }}>
            <Link className="button button-primary" href="/checkout">
              Return to checkout
            </Link>
            <Link className="button button-secondary" href="/order-recovery">
              Check an existing order
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
