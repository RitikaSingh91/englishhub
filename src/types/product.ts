export type ProductSlug = string;

export type LearningLevel =
  | 'Basic'
  | 'Intermediate'
  | 'Advanced'
  | 'Beginner to Intermediate'
  | 'Intermediate to Advanced'
  | 'All Levels (Beginner to Advanced)';

export interface ProductFAQ {
  question: string;
  answer: string;
}

export interface Product {
  id: string;
  slug: ProductSlug;
  title: string;
  coverTitle: string;
  coverSubtitle: string;
  shortTitle: string;
  shortDescription: string;
  longDescription: string;
  level: LearningLevel;
  category: 'single' | 'bundle';
  priceInr: number;
  comparisonPriceInr?: number;
  savingsInr?: number;
  productType: 'Digital PDF';
  formatNote: string;
  featured: boolean;
  isBundle: boolean;
  includedSlugs: ProductSlug[];
  storageObjectKeys: {
    key: string;
    label: string;
  }[];
  samplePdfPath?: string;
  coverImageUrl?: string;
  samplePreviewImage?: string;
  samplePreviewAlt?: string;
  coverAccent: 'blue' | 'peach' | 'bundle';
  whatYouReceive: string[];
  topicsCovered: string[];
  learningOutcomes: string[];
  howToUse: {
    title: string;
    detail: string;
  }[];
  faqs: ProductFAQ[];
}

export interface CartItem {
  slug: ProductSlug;
  quantity: number;
  product?: Product;
}

export interface FAQItem {
  id: string;
  question: string;
  answer: string;
  linkHref?: string;
  linkLabel?: string;
}

export interface BlogSection {
  heading: string;
  paragraphs: string[];
  subsections?: {
    heading: string;
    paragraphs: string[];
    bullets?: string[];
  }[];
  bullets?: string[];
}

export interface BlogPost {
  slug: string;
  title: string;
  description: string;
  category: string;
  publishedAt: string;
  readingTime: string;
  targetKeyword: string;
  coverAccent: 'blue' | 'peach' | 'sky';
  intro: string;
  sections: BlogSection[];
  recommendedProductSlug: ProductSlug;
  relatedSlugs: string[];
}
