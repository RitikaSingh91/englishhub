import type { Metadata } from 'next';
import Link from 'next/link';
import { Breadcrumbs } from '@/components/common/Breadcrumbs';
import { InstagramIcon, MailIcon } from '@/components/common/Icons';
import { SITE_CONFIG } from '@/data/site';
import { buildBreadcrumbJsonLd } from '@/lib/seo/structured-data';

export const metadata: Metadata = {
  title: 'Contact & Order Support',
  description:
    'Contact EnglishHub for workbook questions, payment help, or PDF download support.',
  alternates: {
    canonical: '/contact',
  },
};

export default function ContactPage() {
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: 'Home', path: '/' },
    { name: 'Contact', path: '/contact' },
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(breadcrumbJsonLd).replace(/</g, '\\u003c'),
        }}
      />

      <section className="section">
        <div className="container-narrow">
          <Breadcrumbs
            items={[{ label: 'Home', href: '/' }, { label: 'Contact' }]}
          />

          <h1>Contact Us</h1>
          <div className="prose">
            <p>
              Have a question about choosing a workbook, or need help accessing a
              purchased PDF? Reach out anytime using the official support
              details below.
            </p>

            <h2>Order & Payment Support</h2>
            <p>
              If you have already completed a payment, you can also try our{' '}
              <Link href="/order-recovery">Order Recovery page</Link> using your
              checkout email and Razorpay order or payment ID.
            </p>
            <p>
              For direct assistance, email{' '}
              <a href={`mailto:${SITE_CONFIG.supportEmail}`}>
                {SITE_CONFIG.supportEmail}
              </a>{' '}
              and include your Razorpay Payment ID (it starts with{' '}
              <code>pay_</code>) or Order ID (starts with <code>order_</code>)
              along with the email address used at checkout.
            </p>

            <h2>Business & Creator Details</h2>
            <ul>
              <li>
                <strong>Brand Name:</strong> {SITE_CONFIG.brandName}
              </li>
              <li>
                <strong>Creator:</strong> {SITE_CONFIG.creatorName}
              </li>
              <li>
                <strong>Support Email:</strong>{' '}
                <a href={`mailto:${SITE_CONFIG.supportEmail}`}>
                  {SITE_CONFIG.supportEmail}
                </a>
              </li>
              {SITE_CONFIG.supportPhone ? (
                <li>
                  <strong>Phone:</strong> {SITE_CONFIG.supportPhone}
                </li>
              ) : null}
              {SITE_CONFIG.location ? (
                <li>
                  <strong>Location:</strong> {SITE_CONFIG.location}
                </li>
              ) : null}
            </ul>

            <h2>Official Channels</h2>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '0.75rem',
                marginTop: '0.75rem',
              }}
            >
              <a
                href={`mailto:${SITE_CONFIG.supportEmail}`}
                className="btn btn-primary"
              >
                <MailIcon size={18} />
                <span>Email Support</span>
              </a>
              <a
                href={SITE_CONFIG.social.instagram.url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-peach"
              >
                <InstagramIcon size={18} />
                <span>Instagram ({SITE_CONFIG.social.instagram.handle})</span>
              </a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
