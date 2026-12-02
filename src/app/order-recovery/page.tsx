import type { Metadata } from 'next';
import { OrderRecoveryForm } from '@/components/checkout/OrderRecoveryForm';

export const metadata: Metadata = {
  title: 'Order Recovery — Find Your Workbook',
  description: 'Verify your purchase email and Razorpay order or payment ID to restore PDF download access.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function OrderRecoveryPage() {
  return (
    <section className="section">
      <div className="container-narrow">
        <OrderRecoveryForm />
      </div>
    </section>
  );
}
