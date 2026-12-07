import type { Metadata } from 'next';
import localFont from 'next/font/local';
import Script from 'next/script';
import type { ReactNode } from 'react';
import { CartProvider } from '@/components/cart/CartContext';
import { CartDrawer } from '@/components/cart/CartDrawer';
import { Footer } from '@/components/layout/Footer';
import { Header } from '@/components/layout/Header';
import { getSiteUrl, SITE_CONFIG } from '@/data/site';
import './globals.css';

const lora = localFont({
  src: [
    {
      path: './fonts/lora-latin-wght-normal.woff2',
      weight: '400 700',
      style: 'normal',
    },
    {
      path: './fonts/lora-latin-wght-italic.woff2',
      weight: '400 700',
      style: 'italic',
    },
  ],
  variable: '--font-lora',
  display: 'swap',
});

const plusJakarta = localFont({
  src: [
    {
      path: './fonts/plus-jakarta-sans-latin-wght-normal.woff2',
      weight: '400 700',
      style: 'normal',
    },
    {
      path: './fonts/plus-jakarta-sans-latin-wght-italic.woff2',
      weight: '400 700',
      style: 'italic',
    },
  ],
  variable: '--font-jakarta',
  display: 'swap',
});

const siteUrl = getSiteUrl();
const ogImageUrl = new URL('/images/englishhub-og.png', `${siteUrl}/`).toString();
const pageTitle = 'EnglishHub | Learn English with Confidence';
const pageDescription =
  'Explore practical English learning workbooks, grammar resources and digital learning materials designed to improve your English skills.';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: pageTitle,
    template: `%s | ${SITE_CONFIG.brandName}`,
  },
  description: pageDescription,
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: siteUrl,
    siteName: SITE_CONFIG.brandName,
    title: pageTitle,
    description: pageDescription,
    images: [
      {
        url: ogImageUrl,
        width: 1200,
        height: 630,
        type: 'image/png',
        alt: 'EnglishHub — Learn English with Confidence',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: pageTitle,
    description: pageDescription,
    images: [ogImageUrl],
  },
  alternates: {
    canonical: '/',
  },
  verification: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
    ? { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION }
    : undefined,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  const gaId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;

  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${lora.variable} ${plusJakarta.variable}`}
    >
      <body>
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>

        <CartProvider>
          <Header />
          <main id="main-content">{children}</main>
          <Footer />
          <CartDrawer />
        </CartProvider>

        {gaId ? (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`}
              strategy="afterInteractive"
            />
            <Script id="ga4-init" strategy="afterInteractive">
              {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', '${gaId}', { anonymize_ip: true });`}
            </Script>
          </>
        ) : null}
      </body>
    </html>
  );
}
