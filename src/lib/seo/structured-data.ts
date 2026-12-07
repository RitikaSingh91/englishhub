import type { BlogPost, Product } from '@/types/product';
import { getSiteUrl, SITE_CONFIG } from '@/data/site';
import { isAvailablePriceInr } from '@/lib/products/pricing';

export function buildOrganizationJsonLd() {
  const siteUrl = getSiteUrl();
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: SITE_CONFIG.brandName,
    url: siteUrl,
    email: SITE_CONFIG.supportEmail,
    founder: {
      '@type': 'Person',
      name: SITE_CONFIG.creatorName,
    },
    sameAs: [
      SITE_CONFIG.social.youtubePersonal.url,
      SITE_CONFIG.social.instagram.url,
    ],
  };
}

export function buildWebSiteJsonLd() {
  const siteUrl = getSiteUrl();
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_CONFIG.brandName,
    url: siteUrl,
    description: SITE_CONFIG.description,
    inLanguage: 'en-IN',
  };
}

export function buildBreadcrumbJsonLd(
  items: { name: string; path: string }[]
) {
  const siteUrl = getSiteUrl();
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: `${siteUrl}${item.path}`,
    })),
  };
}

export function buildProductJsonLd(product: Product) {
  const siteUrl = getSiteUrl();
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.title,
    description: product.longDescription,
    url: `${siteUrl}/workbooks/${product.slug}`,
    brand: {
      '@type': 'Brand',
      name: SITE_CONFIG.brandName,
    },
    category: 'Digital Educational Workbook (PDF)',
    ...(product.samplePreviewImage
      ? { image: `${siteUrl}${product.samplePreviewImage}` }
      : {}),
    ...(isAvailablePriceInr(product.priceInr, product.currency)
      ? {
          offers: {
            '@type': 'Offer',
            price: String(product.priceInr),
            priceCurrency: 'INR',
            availability: 'https://schema.org/InStock',
            url: `${siteUrl}/workbooks/${product.slug}`,
          },
        }
      : {}),
  };
}

export function buildArticleJsonLd(post: BlogPost) {
  const siteUrl = getSiteUrl();
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.title,
    description: post.description,
    datePublished: post.publishedAt,
    dateModified: post.publishedAt,
    mainEntityOfPage: `${siteUrl}/blog/${post.slug}`,
    author: {
      '@type': 'Person',
      name: SITE_CONFIG.creatorName,
    },
    publisher: {
      '@type': 'Organization',
      name: SITE_CONFIG.brandName,
      url: siteUrl,
    },
    inLanguage: 'en',
  };
}
