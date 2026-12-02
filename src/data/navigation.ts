import { getWorkbookConfigById } from '@/data/products';

export interface NavLink {
  label: string;
  href: string;
}

const BASIC_BOOK = getWorkbookConfigById('basic');
const ADVANCED_BOOK = getWorkbookConfigById('adv');
const BUNDLE_BOOK = getWorkbookConfigById('bundle');

export const PRIMARY_NAV_LINKS: NavLink[] = [
  { label: 'Home', href: '/' },
  { label: 'Workbooks', href: '/workbooks' },
  { label: 'Free Resources', href: '/free-resources' },
  { label: 'About', href: '/about' },
  { label: 'Blog', href: '/blog' },
  { label: 'Contact', href: '/contact' },
];

export const FOOTER_WORKBOOK_LINKS: NavLink[] = [
  {
    label: 'All Workbooks',
    href: '/workbooks',
  },
  {
    label: `${BASIC_BOOK?.title ?? 'Basic Workbook'} (₹${BASIC_BOOK?.price ?? 0})`,
    href: '/workbooks/basic-to-intermediate-english-workbook',
  },
  {
    label: `${ADVANCED_BOOK?.title ?? 'Advanced Workbook'} (₹${ADVANCED_BOOK?.price ?? 0})`,
    href: '/workbooks/intermediate-to-advanced-english-workbook',
  },
  {
    label: `${BUNDLE_BOOK?.title ?? 'Workbook Bundle'} (₹${BUNDLE_BOOK?.price ?? 0})`,
    href: '/workbooks/complete-english-workbook-bundle',
  },
  {
    label: 'Find My Order',
    href: '/order-recovery',
  },
];

export const FOOTER_RESOURCE_LINKS: NavLink[] = [
  { label: 'Free Sample PDFs', href: '/free-resources' },
  { label: 'English Learning Blog', href: '/blog' },
  {
    label: 'Improve Vocabulary',
    href: '/blog/how-to-improve-english-vocabulary',
  },
  {
    label: 'Grammar Practice Guide',
    href: '/blog/english-grammar-practice-for-beginners',
  },
  {
    label: 'Speak English at Home',
    href: '/blog/how-to-practice-speaking-english-at-home',
  },
];

export const LEGAL_LINKS: NavLink[] = [
  { label: 'Privacy Policy', href: '/privacy-policy' },
  { label: 'Terms and Conditions', href: '/terms' },
  { label: 'Refund Policy', href: '/refund-policy' },
  { label: 'Digital Delivery Policy', href: '/delivery-policy' },
];
