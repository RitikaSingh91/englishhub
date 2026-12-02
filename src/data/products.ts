import type { Product, ProductSlug } from '@/types/product';
import workbookConfig from '../../products.json';

export type WorkbookFileConfig = {
  downloadTitle?: string;
  fileName: string;
  filePath: string;
};

export type WorkbookProductConfig = {
  id: string;
  slug: string;
  title: string;
  price: number;
  currency: string;
  files: WorkbookFileConfig[];
  active: boolean;
};

export const WORKBOOK_PRODUCTS: WorkbookProductConfig[] = workbookConfig.products;

export function getWorkbookConfigBySlug(slug: string): WorkbookProductConfig | undefined {
  return WORKBOOK_PRODUCTS.find((product) => product.slug === slug);
}

export function getWorkbookConfigById(id: string): WorkbookProductConfig | undefined {
  return WORKBOOK_PRODUCTS.find((product) => product.id === id);
}

export function getWorkbookTitleForFile(filePath: string): string {
  for (const product of WORKBOOK_PRODUCTS) {
    const file = product.files.find((candidate) => candidate.filePath === filePath);
    if (file) return file.downloadTitle ?? product.title;
  }
  return filePath;
}

function requireWorkbook(id: string): WorkbookProductConfig {
  const product = getWorkbookConfigById(id);
  if (!product) throw new Error(`Missing workbook configuration for ${id}.`);
  return product;
}

const BASIC_BOOK = requireWorkbook('basic');
const ADVANCED_BOOK = requireWorkbook('adv');
const BUNDLE_BOOK = requireWorkbook('bundle');
const BASIC_PRICE_INR = BASIC_BOOK.price;
const ADVANCED_PRICE_INR = ADVANCED_BOOK.price;
const BUNDLE_PRICE_INR = BUNDLE_BOOK.price;

export const COMBINED_INDIVIDUAL_PRICE_INR = BASIC_PRICE_INR + ADVANCED_PRICE_INR;
export const BUNDLE_SAVINGS_INR = Math.max(
  0,
  COMBINED_INDIVIDUAL_PRICE_INR - BUNDLE_PRICE_INR
);

export const PRODUCTS: Product[] = [
  {
    id: BASIC_BOOK.id,
    slug: BASIC_BOOK.slug,
    title: BASIC_BOOK.title,
    coverTitle: '60 Days to Better English',
    coverSubtitle:
      'A Daily Practice E-Book for Vocabulary, Grammar, Speaking and Writing',
    shortTitle: BASIC_BOOK.title,
    shortDescription:
      'A practical English-learning PDF workbook for learners who want to strengthen their everyday English foundation.',
    longDescription:
      'Designed as a 60-day structured daily practice e-book across 6 progressive phases, this workbook helps beginner to intermediate learners build everyday vocabulary, practice core sentence structures, speak aloud with guided prompts, and write short, clear responses consistently.',
    level: 'Beginner to Intermediate',
    category: 'single',
    priceInr: BASIC_PRICE_INR,
    productType: 'Digital PDF',
    formatNote: 'Instant digital PDF download · 60-day guided routine · Answer Key included',
    featured: true,
    isBundle: false,
    includedSlugs: [BASIC_BOOK.slug],
    storageObjectKeys: BASIC_BOOK.files.map((file) => ({
      key: file.filePath,
      label: BASIC_BOOK.title,
    })),
    samplePdfPath: '/samples/Sample_Basic_English_Workbook.pdf',
    samplePreviewImage: '/samples/sample-basic.jpg',
    samplePreviewAlt:
      'Day 1 sample page from 60 Days to Better English showing Vocabulary, Grammar, and Speaking sections',
    coverAccent: 'blue',
    whatYouReceive: [
      '1 downloadable Digital PDF workbook (60 Days to Better English)',
      '6 structured 10-day phases (Days 1–60) with dedicated phase themes',
      'Daily vocabulary tables with word types, meanings, and real examples',
      'Grammar explanations with common mistake comparisons and practice questions',
      'Answer Key included for self-checking your grammar practice',
      'Guided 30–60 second speaking tasks, writing prompts, and daily check-ins',
    ],
    topicsCovered: [
      'Everyday core vocabulary and useful daily phrases (English Essentials of the Day)',
      'Basic sentence order (Subject + Verb + Object) and everyday grammar structures',
      'Self-introductions and everyday speaking topics with guiding questions',
      'Short guided writing tasks with a 4-point self-check list',
      'Word association, confidence challenges, and review days across 6 phases',
    ],
    learningOutcomes: [
      'Build a reliable 20-minute or 30–45 minute daily English habit without feeling overwhelmed',
      'Form clearer everyday sentences with fewer word-order and grammar slips',
      'Practice speaking aloud every day using structured prompts and self-recording tasks',
      'Track your own progress through daily check-ins and periodic review days',
    ],
    howToUse: [
      {
        title: 'Choose your daily pace',
        detail:
          'Follow the 30–45 minute standard routine, or use the 20-minute busy-day version (5 min vocabulary, 7 min grammar, 3 min speaking, 5 min writing or check-in).',
      },
      {
        title: 'Practice aloud and in writing',
        detail:
          'Read example sentences aloud, answer grammar exercises in a notebook or notes app, check the Answer Key, and record your 30–60 second speaking response on your phone.',
      },
      {
        title: 'Stay consistent across all 6 phases',
        detail:
          'Use the review days to revise what you learned. If you miss a day, simply continue from where you stopped—do not restart from Day 1.',
      },
    ],
    faqs: [
      {
        question: 'Who is the Basic to Intermediate workbook best suited for?',
        answer:
          'It is ideal for learners who understand basic English words or short sentences and want a structured daily routine to strengthen everyday grammar, vocabulary, speaking, and writing.',
      },
      {
        question: 'Will I receive a printed copy by courier?',
        answer:
          'No. This is a digital PDF workbook delivered electronically immediately after payment verification. No physical book is shipped.',
      },
      {
        question: 'Can I preview pages before buying?',
        answer:
          'Yes. You can open the free sample PDF (Cover, How to Use, and Day 1: My English Journey) right on this page or on the Free Resources page.',
      },
    ],
  },
  {
    id: ADVANCED_BOOK.id,
    slug: ADVANCED_BOOK.slug,
    title: ADVANCED_BOOK.title,
    coverTitle: '60 Days to Advanced English Communication',
    coverSubtitle:
      'From Intermediate to Confident, Professional, and Fluent Expression',
    shortTitle: ADVANCED_BOOK.title,
    shortDescription:
      'A structured workbook for learners who want to improve their vocabulary, grammar, expression, speaking, and writing skills.',
    longDescription:
      'Created for intermediate learners ready to move toward natural, professional communication, this 60-day e-book pairs idiomatic and workplace vocabulary, nuanced grammar contrasts, 90-second speaking scenarios, and structured writing practice across 6 focused phases.',
    level: 'Intermediate to Advanced',
    category: 'single',
    priceInr: ADVANCED_PRICE_INR,
    productType: 'Digital PDF',
    formatNote: 'Instant digital PDF download · 60-day communication routine · Answer Key included',
    featured: true,
    isBundle: false,
    includedSlugs: [ADVANCED_BOOK.slug],
    storageObjectKeys: ADVANCED_BOOK.files.map((file) => ({
      key: file.filePath,
      label: ADVANCED_BOOK.title,
    })),
    samplePdfPath: '/samples/Sample_Advanced_English_Workbook.pdf',
    samplePreviewImage: '/samples/sample-advanced.jpg',
    samplePreviewAlt:
      'Day 1 sample page from 60 Days to Advanced English Communication showing Small Talk and Networking',
    coverAccent: 'peach',
    whatYouReceive: [
      '1 downloadable Digital PDF workbook (60 Days to Advanced English Communication)',
      '6 progressive 10-day phases (Days 1–60) focused on natural and professional fluency',
      'Vocabulary covering idioms, phrasal verbs, and workplace/social expressions',
      'Nuanced grammar lessons (such as Present Perfect vs Past Simple in conversation) with Answer Key',
      '90-second speaking prompts for networking, storytelling, and clear expression',
      'Guided professional and reflective writing tasks with self-assessment checklists',
    ],
    topicsCovered: [
      'Idioms, phrasal verbs, and natural expressions (e.g., break the ice, rapport, common ground)',
      'Conversational and professional grammar accuracy with common error checks',
      'Small talk, networking conversations, and structured 90-second speaking practice',
      'Clear professional messages and cohesive written expression',
      'Daily phrases, word association, confidence challenges, and review days',
    ],
    learningOutcomes: [
      'Move beyond textbook sentences to natural, professional English expression',
      'Choose the right tense and phrasing in real conversations and workplace settings',
      'Organize thoughts clearly during 90-second speaking tasks and written follow-ups',
      'Maintain a steady daily habit with practical 20-minute or 30–45 minute routines',
    ],
    howToUse: [
      {
        title: 'Pick your daily study window',
        detail:
          'Dedicate 30–45 minutes a day, or follow the 20-minute busy-day schedule when your day is full.',
      },
      {
        title: 'Speak and write with intention',
        detail:
          'Use each new idiom or phrasal verb in an original sentence, record your 90-second speaking response, and review your writing against the 4-point quality checklist.',
      },
      {
        title: 'Review and build momentum',
        detail:
          'Verify grammar answers in the Answer Key, revisit review days, and keep going smoothly even if you skip a day.',
      },
    ],
    faqs: [
      {
        question: 'Should I choose this workbook or the Basic to Intermediate one?',
        answer:
          'Choose this workbook if you already speak everyday English comfortably and want richer vocabulary, stronger grammar accuracy, and more confident professional communication. If you want to solidify everyday basics first, start with the Basic workbook or get both in the bundle.',
      },
      {
        question: 'Is this a digital PDF or a physical book?',
        answer:
          'It is a digital PDF e-book that you download directly after payment verification. Nothing is shipped physically.',
      },
      {
        question: 'Can I preview a sample before purchasing?',
        answer:
          'Yes. Open the free sample PDF to inspect the Cover, How to Use guide, and Day 1: Small Talk and Networking.',
      },
    ],
  },
  {
    id: BUNDLE_BOOK.id,
    slug: BUNDLE_BOOK.slug,
    title: BUNDLE_BOOK.title,
    coverTitle: 'Complete 120-Day English Bundle',
    coverSubtitle:
      'Basic to Intermediate + Intermediate to Advanced PDF Workbooks',
    shortTitle: BUNDLE_BOOK.title,
    shortDescription:
      'Get both workbooks together and follow a more complete English-learning journey.',
    longDescription:
      'Includes both full 60-day PDF workbooks—60 Days to Better English and 60 Days to Advanced English Communication—so you can progress step by step from building your everyday foundation to expressing yourself with natural, professional confidence.',
    level: 'All Levels (Beginner to Advanced)',
    category: 'bundle',
    priceInr: BUNDLE_PRICE_INR,
    comparisonPriceInr: COMBINED_INDIVIDUAL_PRICE_INR,
    savingsInr: BUNDLE_SAVINGS_INR,
    productType: 'Digital PDF',
    formatNote:
      'Instant download of both Digital PDF workbooks · 120 total days of structured practice',
    featured: true,
    isBundle: true,
    includedSlugs: [BASIC_BOOK.slug, ADVANCED_BOOK.slug],
    storageObjectKeys: BUNDLE_BOOK.files.map((file) => ({
      key: file.filePath,
      label: getWorkbookTitleForFile(file.filePath),
    })),
    samplePdfPath: '/samples/Sample_Basic_English_Workbook.pdf',
    samplePreviewImage: '/samples/sample-basic.jpg',
    samplePreviewAlt:
      'Preview page from the Complete English Workbook Bundle showing Day 1 structure',
    coverAccent: 'bundle',
    whatYouReceive: [
      'Workbook 1: 60 Days to Better English (Basic to Intermediate Digital PDF)',
      'Workbook 2: 60 Days to Advanced English Communication (Intermediate to Advanced Digital PDF)',
      '120 days of structured Vocabulary, Grammar, Speaking, Writing, Phrases, and Check-ins across 12 phases',
      'Answer Keys in both workbooks for independent self-study',
      'Both files delivered instantly in one secure order download page',
    ],
    topicsCovered: [
      'Everyday foundational sentence order, core vocabulary, and self-introductions (Workbook 1)',
      'Idioms, phrasal verbs, tense precision, and workplace networking communication (Workbook 2)',
      'Guided speaking exercises from 30–60 seconds up to 90-second structured responses',
      'Progressive writing prompts with self-check criteria and daily reflection',
    ],
    learningOutcomes: [
      'Follow a complete progression from foundational everyday English to confident professional expression',
      'Avoid outgrowing your study material after 60 days—move smoothly into the advanced workbook',
      'Practice consistently with clear 20-minute or 30–45 minute daily routines',
    ],
    howToUse: [
      {
        title: 'Start at your current comfort level',
        detail:
          'Begin with 60 Days to Better English to remove foundational gaps, or use selected phases as warm-up before advancing.',
      },
      {
        title: 'Progress smoothly into Workbook 2',
        detail:
          'Once you finish Phase 6 of the Basic workbook, transition into 60 Days to Advanced English Communication using the same familiar daily structure.',
      },
      {
        title: 'Save both PDFs securely on your device',
        detail:
          'Download both PDFs from your order confirmation page and keep them on your phone, tablet, or laptop for offline daily practice.',
      },
    ],
    faqs: [
      {
        question: 'How is the bundle price calculated?',
        answer: `Buying both workbooks separately costs ₹${BASIC_PRICE_INR} + ₹${ADVANCED_PRICE_INR} = ₹${COMBINED_INDIVIDUAL_PRICE_INR}. The Complete Bundle includes both digital PDFs together for ₹${BUNDLE_PRICE_INR}.`,
      },
      {
        question: 'Do I receive two separate PDF files?',
        answer:
          'Yes. After payment verification, your order confirmation page provides secure download links for both PDF workbooks.',
      },
      {
        question: 'Can I still recover my bundle links later if I close the browser?',
        answer:
          'Yes. Use the Find My Order page with your order or payment details and purchase email to restore access.',
      },
    ],
  },
];

export function getAllProducts(): Product[] {
  return PRODUCTS.filter((product) => getWorkbookConfigBySlug(product.slug)?.active);
}

export function getProductBySlug(slug: string): Product | undefined {
  const config = getWorkbookConfigBySlug(slug);
  return config?.active ? PRODUCTS.find((product) => product.slug === slug) : undefined;
}

export function getProductById(id: string): Product | undefined {
  const config = getWorkbookConfigById(id);
  return config?.active ? PRODUCTS.find((product) => product.id === id) : undefined;
}

export function getRelatedProducts(slug: ProductSlug): Product[] {
  return getAllProducts().filter((product) => product.slug !== slug);
}

export function formatInr(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}
