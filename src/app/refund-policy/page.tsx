import type { Metadata } from 'next';
import Link from 'next/link';
import { Breadcrumbs } from '@/components/common/Breadcrumbs';
import { SITE_CONFIG } from '@/data/site';

export const metadata: Metadata = {
  title: 'Refund and Cancellation Policy',
  description:
    'Refund and Cancellation Policy for digital PDF workbook purchases at EnglishHub.',
  alternates: {
    canonical: '/refund-policy',
  },
};

export default function RefundPolicyPage() {
  return (
    <section className="section">
      <div className="container-narrow">
        <Breadcrumbs
          items={[{ label: 'Home', href: '/' }, { label: 'Refund Policy' }]}
        />
        <h1>Refund and Cancellation Policy</h1>
        <div className="prose">
          <h2>Digital downloads</h2>
          <p>
            Because all workbooks are instant-access digital PDF files, we do
            not offer refunds or returns once the PDF has been delivered,
            except in the specific situations listed below.
          </p>

          <h2>When a refund or resolution applies</h2>
          <ul>
            <li>
              You were charged for an order, could not access your PDF
              download, and our support team is unable to restore access.
            </li>
            <li>
              You were accidentally charged twice for the same order (the
              duplicate charge will be refunded).
            </li>
            <li>You received the wrong PDF file for your order.</li>
          </ul>

          <h2>How to request support or an eligible refund</h2>
          <p>
            First check{' '}
            <Link href="/order-recovery">Order Recovery</Link> with your
            checkout email and Razorpay Order/Payment ID. If you still need
            assistance, email{' '}
            <a href={`mailto:${SITE_CONFIG.supportEmail}`}>
              {SITE_CONFIG.supportEmail}
            </a>{' '}
            with your Razorpay Payment ID (starts with <code>pay_</code>).
            Approved refunds are issued back to the original payment method and
            typically take 5 to 7 business days to reflect, depending on your
            bank or card issuer.
          </p>

          <h2>Order cancellation</h2>
          <p>
            Orders cannot be cancelled once digital PDF access has been
            granted. If you open checkout and close it before completing
            payment, no amount is charged.
          </p>
        </div>
      </div>
    </section>
  );
}
