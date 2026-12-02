import type { Metadata } from 'next';
import { CheckoutClient } from '@/components/checkout/CheckoutClient';
import { Breadcrumbs } from '@/components/common/Breadcrumbs';

export const metadata: Metadata = {
  title: 'Checkout',
  description: 'Complete your digital PDF workbook purchase securely via Razorpay.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function CheckoutPage() {
  return (
    <section className="section">
      <div className="container">
        <Breadcrumbs
          items={[
            { label: 'Home', href: '/' },
            { label: 'Workbooks', href: '/workbooks' },
            { label: 'Checkout' },
          ]}
        />
        <h1 style={{ marginBottom: '1.5rem' }}>Secure Digital Checkout</h1>
        <CheckoutClient />
      </div>
    </section>
  );
}
