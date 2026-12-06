import type { ProductSlug } from './product';

export type OrderStatus = 'pending' | 'paid' | 'failed';

export interface CustomerDetails {
  name: string;
  email: string;
  phone?: string;
}

export interface CheckoutItemInput {
  slug: ProductSlug;
  quantity: number;
}

export interface CheckoutRequest {
  items: CheckoutItemInput[];
  customer: CustomerDetails;
}

export interface CheckoutResponse {
  orderId: string;
  amount: number;
  currency: 'INR';
  keyId: string;
  claimToken: string;
  description: string;
  customer: CustomerDetails;
}

export interface PaymentVerificationRequest {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
  claimToken: string;
}

export interface DownloadLinkItem {
  label: string;
  url: string;
  expiresInSeconds: number;
  unavailableReason?: 'file_missing' | 'limit_reached' | 'revoked';
}

export interface OrderLinksResponse {
  status: OrderStatus;
  orderId: string;
  amountInr?: number;
  customerName?: string;
  customerEmail?: string;
  items?: {
    slug: string;
    title: string;
    quantity: number;
    unitPriceInr: number;
  }[];
  links: DownloadLinkItem[];
  message?: string;
}

export interface OrderRecoveryRequest {
  orderId?: string;
  paymentId?: string;
  email: string;
}

export interface OrderRecoveryResponse {
  orderId: string;
  claimToken: string;
}
