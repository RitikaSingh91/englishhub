import type { Metadata } from 'next';
import { Breadcrumbs } from '@/components/common/Breadcrumbs';
import { SITE_CONFIG } from '@/data/site';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description:
    'Privacy Policy explaining what checkout and order information EnglishHub collects and how it is protected.',
  alternates: {
    canonical: '/privacy-policy',
  },
};

export default function PrivacyPolicyPage() {
  return (
    <section className="section">
      <div className="container-narrow">
        <Breadcrumbs
          items={[{ label: 'Home', href: '/' }, { label: 'Privacy Policy' }]}
        />
        <h1>Privacy Policy</h1>
        <div className="prose">
          <p>
            {SITE_CONFIG.brandName} sells downloadable English-learning PDF
            workbooks. This Privacy Policy explains what information is used
            when you browse the store or purchase a workbook.
          </p>

          <h2>Information we collect</h2>
          <ul>
            <li>
              <strong>Checkout and contact details:</strong> When you place an
              order, we collect the name, email address, and optional phone
              number you enter so we can issue your receipt, verify ownership
              during order recovery, and provide customer support.
            </li>
            <li>
              <strong>Payment records:</strong> Payments are processed securely
              by Razorpay. We never see or store your card number, UPI PIN, or
              banking credentials. Razorpay shares payment verification details
              such as the Razorpay order ID, payment ID, amount, and payment
              status.
            </li>
            <li>
              <strong>Order records:</strong> We store your order reference,
              purchased products, amount paid, and fulfillment status in our
              secured database so you can download your PDFs and recover lost
              links.
            </li>
            <li>
              <strong>Technical logs & analytics:</strong> Our hosting provider
              (Netlify) may log standard technical metadata such as IP address
              and browser type for security and reliability. If Google Analytics
              is enabled, only privacy-safe storefront events (such as page
              views or sample previews) are recorded—never personal emails or
              payment credentials.
            </li>
          </ul>

          <h2>How we use your information</h2>
          <p>
            We use your information strictly to process orders, verify payments,
            deliver secure PDF download links, respond to support requests,
            prevent fraud, and comply with applicable accounting or legal
            obligations. We do not sell or rent your personal data.
          </p>

          <h2>Third-party processors</h2>
          <p>
            Your order information is processed only by the services required
            to operate this digital store: Razorpay (payment processing), Neon
            PostgreSQL (secured order and delivery records), Resend
            (transactional order emails), and Netlify (website hosting).
          </p>

          <h2>Your choices and contact</h2>
          <p>
            To ask about, update, or request deletion of your order details
            (subject to accounting retention requirements), email{' '}
            <a href={`mailto:${SITE_CONFIG.supportEmail}`}>
              {SITE_CONFIG.supportEmail}
            </a>
            .
          </p>
        </div>
      </div>
    </section>
  );
}
