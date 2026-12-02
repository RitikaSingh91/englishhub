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

export function getSiteUrl(): string {
  const configured =
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.URL ||
    'https://englishhub.netlify.app';
  return configured.replace(/\/+$/, '');
}
