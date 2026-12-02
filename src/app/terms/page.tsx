import type { Metadata } from 'next';
import { connection } from 'next/server';
import Link from 'next/link';
import { Breadcrumbs } from '@/components/common/Breadcrumbs';
import { formatInr } from '@/data/products';
import { getPublishedProducts } from '@/lib/products/catalog';
import { SITE_CONFIG } from '@/data/site';

export const metadata: Metadata = {
  title: 'Terms and Conditions',
  description:
    'Terms and Conditions governing digital PDF workbook purchases, licensing, pricing, and use at EnglishHub.',
  alternates: {
    canonical: '/terms',
  },
};

export const instant = false;

export default async function TermsPage() {
  await connection();
  const products = await getPublishedProducts();

  return (
    <section className="section">
      <div className="container-narrow">
        <Breadcrumbs
          items={[
            { label: 'Home', href: '/' },
            { label: 'Terms and Conditions' },
          ]}
        />
        <h1>Terms and Conditions</h1>
        <div className="prose">
          <h2>Digital products</h2>
          <p>
            Every purchase on {SITE_CONFIG.brandName} is a downloadable digital
            PDF workbook (or both workbooks for the Complete Bundle) for your
            personal English learning. No physical book is printed or shipped.
          </p>

          <h2>Pricing</h2>
          <p>
            Current listed prices in Indian Rupees (INR) are:
          </p>
          <ul>{products.map((product) => <li key={product.slug}>{product.title}: {formatInr(product.priceInr)}</li>)}</ul>
          <p>
            Prices are verified on the server at checkout and there are no
            shipping fees.
          </p>

          <h2>Personal use licence</h2>
          <p>
            Each workbook is licensed strictly for your own personal,
            non-commercial study. You may save the PDF on your personal devices
            and print pages for your own practice, but you may not resell,
            redistribute, upload publicly, or share the paid PDF files with
            others.
          </p>

          <h2>Educational disclaimer</h2>
          <p>
            These workbooks are structured practice materials. Progress depends
            on consistent individual practice, and we do not promise fluency or
            specific exam scores within a fixed number of days.
          </p>

          <h2>Payments, delivery, and refunds</h2>
          <p>
            Payments are handled via Razorpay. Please review our{' '}
            <Link href="/delivery-policy">Digital Delivery Policy</Link> and{' '}
            <Link href="/refund-policy">Refund Policy</Link> before completing
            your order.
          </p>

          <h2>Contact</h2>
          <p>
            Questions regarding these terms may be sent to{' '}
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
