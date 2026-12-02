-- Complete Neon PostgreSQL Migration for EnglishHub (Ritiora)
-- Generated for PostgreSQL 15+ / Neon Serverless

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ---------------------------------------------------------------------------
-- 1. Enum Types
-- ---------------------------------------------------------------------------

CREATE TYPE "AccountStatus" AS ENUM ('ACTIVE', 'SUSPENDED', 'DELETED');
CREATE TYPE "AddressType" AS ENUM ('BILLING', 'PERSONAL', 'WORK');
CREATE TYPE "ProductType" AS ENUM ('WORKBOOK_PDF', 'BUNDLE_PDF');
CREATE TYPE "SkillLevel" AS ENUM ('BASIC_TO_INTERMEDIATE', 'INTERMEDIATE_TO_ADVANCED', 'ALL_LEVELS');
CREATE TYPE "OrderStatus" AS ENUM ('PENDING', 'CONFIRMED', 'CANCELLED', 'REFUNDED');
CREATE TYPE "PaymentStatus" AS ENUM ('PENDING', 'AUTHORIZED', 'CAPTURED', 'FAILED', 'REFUNDED');
CREATE TYPE "PaymentGateway" AS ENUM ('RAZORPAY');
CREATE TYPE "DownloadStatus" AS ENUM ('ACTIVE', 'EXPIRED', 'REVOKED', 'LIMIT_REACHED');
CREATE TYPE "ContactMessageStatus" AS ENUM ('NEW', 'IN_PROGRESS', 'RESOLVED', 'ARCHIVED');
CREATE TYPE "SubscriptionStatus" AS ENUM ('ACTIVE', 'UNSUBSCRIBED', 'BOUNCED');
CREATE TYPE "ReviewStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');
CREATE TYPE "DiscountType" AS ENUM ('PERCENTAGE', 'FIXED_AMOUNT');
CREATE TYPE "AdminRole" AS ENUM ('SUPER_ADMIN', 'STORE_MANAGER', 'SUPPORT_AGENT');

-- ---------------------------------------------------------------------------
-- 2. Tables
-- ---------------------------------------------------------------------------

CREATE TABLE "users" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "full_name" VARCHAR(120) NOT NULL,
  "email" VARCHAR(255) NOT NULL,
  "password_hash" TEXT,
  "phone_number" VARCHAR(24),
  "profile_image" TEXT,
  "email_verified" BOOLEAN NOT NULL DEFAULT FALSE,
  "email_verified_at" TIMESTAMPTZ(6),
  "account_status" "AccountStatus" NOT NULL DEFAULT 'ACTIVE',
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "auth_accounts" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "user_id" UUID NOT NULL,
  "type" VARCHAR(50) NOT NULL,
  "provider" VARCHAR(50) NOT NULL,
  "provider_account_id" VARCHAR(255) NOT NULL,
  "refresh_token" TEXT,
  "access_token" TEXT,
  "expires_at" INTEGER,
  "token_type" VARCHAR(50),
  "scope" TEXT,
  "id_token" TEXT,
  "session_state" TEXT,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "auth_accounts_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "auth_sessions" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "session_token" VARCHAR(255) NOT NULL,
  "user_id" UUID NOT NULL,
  "expires" TIMESTAMPTZ(6) NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "auth_sessions_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "auth_verification_tokens" (
  "identifier" VARCHAR(255) NOT NULL,
  "token" VARCHAR(255) NOT NULL,
  "expires" TIMESTAMPTZ(6) NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "auth_verification_tokens_pkey" PRIMARY KEY ("identifier", "token")
);

CREATE TABLE "customer_addresses" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "user_id" UUID NOT NULL,
  "address_type" "AddressType" NOT NULL DEFAULT 'BILLING',
  "full_name" VARCHAR(120) NOT NULL,
  "phone_number" VARCHAR(24) NOT NULL,
  "address_line_1" VARCHAR(255) NOT NULL,
  "address_line_2" VARCHAR(255),
  "city" VARCHAR(100) NOT NULL,
  "state" VARCHAR(100) NOT NULL,
  "postal_code" VARCHAR(20) NOT NULL,
  "country" VARCHAR(100) NOT NULL DEFAULT 'India',
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "customer_addresses_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "products" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "product_name" VARCHAR(180) NOT NULL,
  "slug" VARCHAR(180) NOT NULL,
  "description" TEXT NOT NULL,
  "product_type" "ProductType" NOT NULL DEFAULT 'WORKBOOK_PDF',
  "skill_level" "SkillLevel" NOT NULL,
  "price" NUMERIC(10, 2) NOT NULL CHECK ("price" >= 0),
  "currency" VARCHAR(3) NOT NULL DEFAULT 'INR',
  "product_image" TEXT,
  "pdf_file_key" VARCHAR(255) NOT NULL,
  "is_active" BOOLEAN NOT NULL DEFAULT TRUE,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "products_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "product_bundle_items" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "bundle_id" UUID NOT NULL,
  "product_id" UUID NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "product_bundle_items_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "orders" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "order_number" VARCHAR(40) NOT NULL,
  "user_id" UUID,
  "customer_email" VARCHAR(255) NOT NULL,
  "customer_name" VARCHAR(120) NOT NULL DEFAULT '',
  "customer_phone" VARCHAR(24),
  "claim_token_hash" VARCHAR(128) NOT NULL,
  "subtotal" NUMERIC(10, 2) NOT NULL CHECK ("subtotal" >= 0),
  "discount_amount" NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK ("discount_amount" >= 0),
  "tax_amount" NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK ("tax_amount" >= 0),
  "total_amount" NUMERIC(10, 2) NOT NULL CHECK ("total_amount" >= 0),
  "currency" VARCHAR(3) NOT NULL DEFAULT 'INR',
  "order_status" "OrderStatus" NOT NULL DEFAULT 'PENDING',
  "payment_status" "PaymentStatus" NOT NULL DEFAULT 'PENDING',
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "orders_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "order_items" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "order_id" UUID NOT NULL,
  "product_id" UUID NOT NULL,
  "product_name" VARCHAR(180) NOT NULL,
  "quantity" INTEGER NOT NULL CHECK ("quantity" > 0),
  "unit_price" NUMERIC(10, 2) NOT NULL CHECK ("unit_price" >= 0),
  "total_price" NUMERIC(10, 2) NOT NULL CHECK ("total_price" >= 0),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "order_items_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "payments" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "order_id" UUID NOT NULL,
  "payment_gateway" "PaymentGateway" NOT NULL DEFAULT 'RAZORPAY',
  "gateway_order_id" VARCHAR(100) NOT NULL,
  "gateway_payment_id" VARCHAR(100),
  "gateway_signature" VARCHAR(255),
  "amount" NUMERIC(10, 2) NOT NULL CHECK ("amount" > 0),
  "currency" VARCHAR(3) NOT NULL DEFAULT 'INR',
  "payment_status" "PaymentStatus" NOT NULL DEFAULT 'PENDING',
  "payment_method" VARCHAR(50),
  "paid_at" TIMESTAMPTZ(6),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "payments_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "digital_downloads" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "user_id" UUID,
  "order_id" UUID NOT NULL,
  "product_id" UUID NOT NULL,
  "download_token_hash" VARCHAR(128) NOT NULL,
  "download_url_key" VARCHAR(255) NOT NULL,
  "expires_at" TIMESTAMPTZ(6) NOT NULL,
  "download_count" INTEGER NOT NULL DEFAULT 0 CHECK ("download_count" >= 0),
  "max_downloads" INTEGER NOT NULL DEFAULT 10 CHECK ("max_downloads" > 0),
  "download_status" "DownloadStatus" NOT NULL DEFAULT 'ACTIVE',
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "digital_downloads_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "contact_messages" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "full_name" VARCHAR(120) NOT NULL,
  "email" VARCHAR(255) NOT NULL,
  "phone_number" VARCHAR(24),
  "subject" VARCHAR(200) NOT NULL,
  "message" TEXT NOT NULL,
  "message_status" "ContactMessageStatus" NOT NULL DEFAULT 'NEW',
  "admin_notes" TEXT,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "contact_messages_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "newsletter_subscribers" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "full_name" VARCHAR(120),
  "email" VARCHAR(255) NOT NULL,
  "subscription_status" "SubscriptionStatus" NOT NULL DEFAULT 'ACTIVE',
  "consent_date" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "unsubscribe_token_hash" VARCHAR(128) NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "newsletter_subscribers_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "reviews" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "user_id" UUID NOT NULL,
  "product_id" UUID NOT NULL,
  "order_id" UUID NOT NULL,
  "rating" INTEGER NOT NULL CHECK ("rating" BETWEEN 1 AND 5),
  "review_title" VARCHAR(160) NOT NULL,
  "review_content" TEXT NOT NULL,
  "review_status" "ReviewStatus" NOT NULL DEFAULT 'PENDING',
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "reviews_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "coupons" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "coupon_code" VARCHAR(40) NOT NULL,
  "discount_type" "DiscountType" NOT NULL,
  "discount_value" NUMERIC(10, 2) NOT NULL CHECK ("discount_value" > 0),
  "minimum_order_amount" NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK ("minimum_order_amount" >= 0),
  "maximum_discount_amount" NUMERIC(10, 2) CHECK ("maximum_discount_amount" >= 0),
  "usage_limit" INTEGER CHECK ("usage_limit" > 0),
  "used_count" INTEGER NOT NULL DEFAULT 0 CHECK ("used_count" >= 0),
  "starts_at" TIMESTAMPTZ(6) NOT NULL,
  "expires_at" TIMESTAMPTZ(6),
  "is_active" BOOLEAN NOT NULL DEFAULT TRUE,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "coupons_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "coupon_redemptions" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "coupon_id" UUID NOT NULL,
  "order_id" UUID NOT NULL,
  "user_id" UUID,
  "discount_amount" NUMERIC(10, 2) NOT NULL CHECK ("discount_amount" >= 0),
  "redeemed_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "coupon_redemptions_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "admin_users" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "user_id" UUID NOT NULL,
  "admin_role" "AdminRole" NOT NULL DEFAULT 'SUPPORT_AGENT',
  "is_active" BOOLEAN NOT NULL DEFAULT TRUE,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "admin_users_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "webhook_events" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "event_id" VARCHAR(120) NOT NULL,
  "event_type" VARCHAR(80) NOT NULL,
  "payload" JSONB NOT NULL,
  "processed_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "webhook_events_pkey" PRIMARY KEY ("id")
);

-- ---------------------------------------------------------------------------
-- 3. Unique Constraints & Performance Indexes
-- ---------------------------------------------------------------------------

CREATE UNIQUE INDEX "users_email_key" ON "users"("email");
CREATE INDEX "users_account_status_idx" ON "users"("account_status");

CREATE UNIQUE INDEX "auth_accounts_provider_provider_account_id_key" ON "auth_accounts"("provider", "provider_account_id");
CREATE INDEX "auth_accounts_user_id_idx" ON "auth_accounts"("user_id");

CREATE UNIQUE INDEX "auth_sessions_session_token_key" ON "auth_sessions"("session_token");
CREATE INDEX "auth_sessions_user_id_idx" ON "auth_sessions"("user_id");

CREATE UNIQUE INDEX "auth_verification_tokens_token_key" ON "auth_verification_tokens"("token");

CREATE INDEX "customer_addresses_user_id_idx" ON "customer_addresses"("user_id");

CREATE UNIQUE INDEX "products_slug_key" ON "products"("slug");
CREATE INDEX "products_is_active_product_type_idx" ON "products"("is_active", "product_type");

CREATE UNIQUE INDEX "product_bundle_items_bundle_id_product_id_key" ON "product_bundle_items"("bundle_id", "product_id");
CREATE INDEX "product_bundle_items_product_id_idx" ON "product_bundle_items"("product_id");

CREATE UNIQUE INDEX "orders_order_number_key" ON "orders"("order_number");
CREATE INDEX "orders_user_id_idx" ON "orders"("user_id");
CREATE INDEX "orders_customer_email_idx" ON "orders"("customer_email");
CREATE INDEX "orders_order_status_payment_status_idx" ON "orders"("order_status", "payment_status");

CREATE INDEX "order_items_order_id_idx" ON "order_items"("order_id");
CREATE INDEX "order_items_product_id_idx" ON "order_items"("product_id");

CREATE UNIQUE INDEX "payments_gateway_order_id_key" ON "payments"("gateway_order_id");
CREATE UNIQUE INDEX "payments_gateway_payment_id_key" ON "payments"("gateway_payment_id");
CREATE INDEX "payments_order_id_idx" ON "payments"("order_id");
CREATE INDEX "payments_payment_status_idx" ON "payments"("payment_status");

CREATE UNIQUE INDEX "digital_downloads_download_token_hash_key" ON "digital_downloads"("download_token_hash");
CREATE UNIQUE INDEX "digital_downloads_order_id_product_id_download_url_key_key" ON "digital_downloads"("order_id", "product_id", "download_url_key");
CREATE INDEX "digital_downloads_user_id_idx" ON "digital_downloads"("user_id");
CREATE INDEX "digital_downloads_order_id_idx" ON "digital_downloads"("order_id");
CREATE INDEX "digital_downloads_download_status_expires_at_idx" ON "digital_downloads"("download_status", "expires_at");

CREATE INDEX "contact_messages_email_idx" ON "contact_messages"("email");
CREATE INDEX "contact_messages_message_status_idx" ON "contact_messages"("message_status");

CREATE UNIQUE INDEX "newsletter_subscribers_email_key" ON "newsletter_subscribers"("email");
CREATE UNIQUE INDEX "newsletter_subscribers_unsubscribe_token_hash_key" ON "newsletter_subscribers"("unsubscribe_token_hash");
CREATE INDEX "newsletter_subscribers_subscription_status_idx" ON "newsletter_subscribers"("subscription_status");

CREATE UNIQUE INDEX "reviews_user_id_product_id_order_id_key" ON "reviews"("user_id", "product_id", "order_id");
CREATE INDEX "reviews_product_id_review_status_idx" ON "reviews"("product_id", "review_status");

CREATE UNIQUE INDEX "coupons_coupon_code_key" ON "coupons"("coupon_code");
CREATE INDEX "coupons_is_active_starts_at_expires_at_idx" ON "coupons"("is_active", "starts_at", "expires_at");

CREATE UNIQUE INDEX "coupon_redemptions_coupon_id_order_id_key" ON "coupon_redemptions"("coupon_id", "order_id");
CREATE INDEX "coupon_redemptions_user_id_idx" ON "coupon_redemptions"("user_id");

CREATE UNIQUE INDEX "admin_users_user_id_key" ON "admin_users"("user_id");

CREATE UNIQUE INDEX "webhook_events_event_id_key" ON "webhook_events"("event_id");

-- ---------------------------------------------------------------------------
-- 4. Foreign Keys
-- ---------------------------------------------------------------------------

ALTER TABLE "auth_accounts"
  ADD CONSTRAINT "auth_accounts_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "auth_sessions"
  ADD CONSTRAINT "auth_sessions_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "customer_addresses"
  ADD CONSTRAINT "customer_addresses_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "product_bundle_items"
  ADD CONSTRAINT "product_bundle_items_bundle_id_fkey"
  FOREIGN KEY ("bundle_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "product_bundle_items"
  ADD CONSTRAINT "product_bundle_items_product_id_fkey"
  FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "orders"
  ADD CONSTRAINT "orders_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "order_items"
  ADD CONSTRAINT "order_items_order_id_fkey"
  FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "order_items"
  ADD CONSTRAINT "order_items_product_id_fkey"
  FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "payments"
  ADD CONSTRAINT "payments_order_id_fkey"
  FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "digital_downloads"
  ADD CONSTRAINT "digital_downloads_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "digital_downloads"
  ADD CONSTRAINT "digital_downloads_order_id_fkey"
  FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "digital_downloads"
  ADD CONSTRAINT "digital_downloads_product_id_fkey"
  FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "reviews"
  ADD CONSTRAINT "reviews_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "reviews"
  ADD CONSTRAINT "reviews_product_id_fkey"
  FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "reviews"
  ADD CONSTRAINT "reviews_order_id_fkey"
  FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "coupon_redemptions"
  ADD CONSTRAINT "coupon_redemptions_coupon_id_fkey"
  FOREIGN KEY ("coupon_id") REFERENCES "coupons"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "coupon_redemptions"
  ADD CONSTRAINT "coupon_redemptions_order_id_fkey"
  FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "coupon_redemptions"
  ADD CONSTRAINT "coupon_redemptions_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "admin_users"
  ADD CONSTRAINT "admin_users_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- ---------------------------------------------------------------------------
-- 5. Automatic updated_at Trigger
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'users',
    'auth_accounts',
    'auth_sessions',
    'auth_verification_tokens',
    'customer_addresses',
    'products',
    'product_bundle_items',
    'orders',
    'order_items',
    'payments',
    'digital_downloads',
    'contact_messages',
    'newsletter_subscribers',
    'reviews',
    'coupons',
    'coupon_redemptions',
    'admin_users',
    'webhook_events'
  ]
  LOOP
    EXECUTE format(
      'CREATE TRIGGER trg_%I_updated_at BEFORE UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION set_updated_at();',
      tbl,
      tbl
    );
  END LOOP;
END $$;
