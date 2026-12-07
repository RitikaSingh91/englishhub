export const SITE_CONFIG = {
  brandName: 'EnglishHub',
  parentBrand: 'Ritiora',
  creatorName: 'Ritika Singh',
  tagline: 'Build Your English Confidence, One Day at a Time.',
  description:
    'Practical English-learning PDF workbooks on EnglishHub designed by Ritika Singh to help learners build vocabulary, grammar, speaking, and writing skills through daily practice.',
  supportEmail: 'ritikasingh9125@gmail.com',
  supportPhone: '',
  location: '',
  creatorPhoto: '',
  logoPath: '/images/logo.jpg',
  social: {
    youtubePersonal: {
      label: 'Personal YouTube Channel',
      handle: '@ritikasinghvlogs-30',
      url: 'https://youtube.com/@ritikasinghvlogs-30',
    },
    instagram: {
      label: 'Instagram',
      handle: '@er_ritikasingh',
      url: 'https://www.instagram.com/er_ritikasingh',
    },
  },
  currency: 'INR' as const,
  currencySymbol: '₹',
  signedUrlExpirySeconds: 600,
} as const;

function isLoopbackSiteUrl(value: string): boolean {
  const absoluteUrl = /^https?:\/\//i.test(value) ? value : `https://${value}`;
  const hostname = new URL(absoluteUrl).hostname.toLowerCase();
  return hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]';
}

export function getSiteUrl(): string {
  const vercelUrl =
    process.env.VERCEL_ENV === 'production'
      ? process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL
      : process.env.VERCEL_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const configuredPublicUrl = process.env.NEXT_PUBLIC_SITE_URL;
  const useConfiguredPublicUrl =
    configuredPublicUrl &&
    !(process.env.VERCEL_URL && isLoopbackSiteUrl(configuredPublicUrl));
  const configured =
    (useConfiguredPublicUrl ? configuredPublicUrl : undefined) ||
    vercelUrl ||
    process.env.URL ||
    'https://englishhub.netlify.app';
  const absoluteUrl = /^https?:\/\//i.test(configured)
    ? configured
    : `https://${configured}`;
  return absoluteUrl.replace(/\/+$/, '');
}
