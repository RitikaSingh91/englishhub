import type { FAQItem } from '@/types/product';
import {
  COMBINED_INDIVIDUAL_PRICE_INR,
  formatInr,
  getProductById,
  getWorkbookConfigById,
} from './products';
import { SITE_CONFIG } from './site';

const basic = getProductById('basic');
const adv = getProductById('adv');
const bundle = getProductById('bundle');
const basicPrice = getWorkbookConfigById('basic')?.price ?? 0;
const advancedPrice = getWorkbookConfigById('adv')?.price ?? 0;
const bundlePrice = getWorkbookConfigById('bundle')?.price ?? 0;

export const HOMEPAGE_FAQS: FAQItem[] = [
  {
    id: 'included',
    question: 'What is included in each workbook?',
    answer:
      'Each workbook is a structured 60-day Digital PDF divided into 6 ten-day phases. Every day includes Vocabulary with meanings and examples, Grammar explanations and exercises (with an Answer Key), guided Speaking tasks, Writing prompts with a checklist, a Phrase of the Day, and a daily challenge check-in.',
  },
  {
    id: 'which-workbook',
    question: 'Which workbook should I choose?',
    answer:
      'Choose the Basic to Intermediate English Workbook if you want to strengthen your everyday foundation, sentence order, and basic speaking confidence. Choose the Intermediate to Advanced English Workbook if you already speak everyday English and want stronger idioms, nuanced grammar, and professional expression. If you want the complete progression, choose the bundle.',
  },
  {
    id: 'physical-book',
    question: 'Is this a physical book?',
    answer:
      'No. All workbooks are Digital PDFs delivered electronically immediately after payment verification. Nothing is printed or shipped by courier, and there are no shipping charges.',
  },
  {
    id: 'how-to-download',
    question: 'How do I download my PDF?',
    answer:
      'Once your payment is verified on our server, you are redirected to your Order Confirmation page with expiring PDF download links. Reloading your order page or using Order Recovery generates fresh links. Note: PDFs hosted in the public folder are also accessible directly to anyone who knows their URL.',
  },
  {
    id: 'payment-methods',
    question: 'Which payment methods are supported?',
    answer:
      'Payments are processed securely through Razorpay. You can pay using UPI (Google Pay, PhonePe, Paytm, BHIM), debit or credit cards, net banking, and supported wallets.',
  },
  {
    id: 'buy-both',
    question: 'Can I purchase both workbooks together?',
    answer: `Yes! The Complete English Workbook Bundle includes both PDF workbooks together for ${formatInr(bundle?.priceInr ?? bundlePrice)} instead of ${formatInr(COMBINED_INDIVIDUAL_PRICE_INR)} when purchased separately (${formatInr(basic?.priceInr ?? basicPrice)} + ${formatInr(adv?.priceInr ?? advancedPrice)}).`,
  },
  {
    id: 'download-problem',
    question:
      'What happens if my payment succeeds but my download does not work?',
    answer: `If your payment was deducted and the download page did not open, visit our Order Recovery page and verify your order with your Razorpay order/payment ID and the email used at checkout. If you still need help, email ${SITE_CONFIG.supportEmail} with your payment ID (starts with pay_).`,
    linkHref: '/order-recovery',
    linkLabel: 'Open Order Recovery',
  },
  {
    id: 'refund-policy',
    question: 'What is the refund policy?',
    answer:
      'Because these workbooks are instant-access digital PDFs, refunds are not offered once the file has been delivered—except when you were charged without receiving access that we cannot resolve, charged twice for the same order, or sent the wrong file.',
    linkHref: '/refund-policy',
    linkLabel: 'Read Refund Policy',
  },
];
