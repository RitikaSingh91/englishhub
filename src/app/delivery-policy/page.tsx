import type { Metadata } from 'next';
import Link from 'next/link';
import { Breadcrumbs } from '@/components/common/Breadcrumbs';
import { SITE_CONFIG } from '@/data/site';

export const metadata: Metadata = {
  title: 'Digital Delivery Policy',
  description:
    'How digital PDF workbooks are delivered electronically after payment verification at EnglishHub.',
  alternates: {
    canonical: '/delivery-policy',
  },
};

export default function DeliveryPolicyPage() {
  return (
    <section className="section">
      <div className="container-narrow">
        <Breadcrumbs
          items={[
            { label: 'Home', href: '/' },
            { label: 'Digital Delivery Policy' },
          ]}
        />
        <h1>Digital Delivery Policy</h1>
        <div className="prose">
          <p>
            All workbooks sold on {SITE_CONFIG.brandName} are digital PDF
            downloads. Nothing is shipped physically, and there are no delivery
            or courier charges.
          </p>

          <ul>
            <li>
              <strong>Instant electronic delivery:</strong> Immediately after
              your Razorpay payment is verified on our server, you are taken to
              your Order Confirmation page with secure PDF download buttons.
            </li>
            <li>
              <strong>Short-lived secure links:</strong> For security, each
              signed download link expires after 10 minutes. If a link expires
              before you finish downloading, refresh the order page to generate
              a new link.
            </li>
            <li>
              <strong>Order recovery anytime:</strong> If you close your
              browser before saving the PDF, open{' '}
              <Link href="/order-recovery">Find My Order</Link> and verify your
              checkout email together with your Razorpay Order ID or Payment ID.
            </li>
            <li>
              <strong>Need personal help?</strong> Write to{' '}
              <a href={`mailto:${SITE_CONFIG.supportEmail}`}>
                {SITE_CONFIG.supportEmail}
              </a>{' '}
              with your Payment ID (starts with <code>pay_</code>).
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}
