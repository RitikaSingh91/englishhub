# Complete Neon PostgreSQL + Prisma Setup Guide (EnglishHub)

This document explains how to create, configure, migrate, seed, test, deploy, and maintain the **Neon PostgreSQL** database for **EnglishHub**.

---

## 1. Create a Neon Project & Database

1. Sign in to [Neon Console](https://console.neon.tech/) and click **New Project**.
2. Name the project `englishhub-prod` (or `englishhub-dev`), select **PostgreSQL 16**, and choose the region closest to your learners (for India, **AWS Asia Pacific (Singapore) `ap-southeast-1`** or **Mumbai** when available).
3. Inside your Neon project, create a dedicated database named `englishhub` and a least-privilege application role (e.g. `englishhub_app`) with `CONNECT`, `USAGE`, and table/sequence privileges on `public`.
4. In the Neon **Connection Details** panel, copy both URLs:
   - **Pooled connection** (hostname includes `-pooler`): assign to `DATABASE_URL` in `.env.local`.
   - **Direct connection** (hostname does not include `-pooler`): assign to `DIRECT_URL` in `.env.local`.

> Why both? Serverless Next.js functions on Netlify open many short-lived connections, so `DATABASE_URL` uses Neon's built-in PgBouncer pooler. Prisma migrations and schema introspection require a direct TCP session (`DIRECT_URL`). Confirm the `DIRECT_URL` hostname is not pooled.

---

## 2. Environment Variables (`.env.local`)

Copy `.env.example` to `.env.local` and fill in your real values (never commit `.env.local`; use `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`, keep the secret server-side, and never prefix the secret with `NEXT_PUBLIC_`):

```env
DATABASE_URL="postgresql://USER:PASSWORD@ep-xxxx-pooler.ap-southeast-1.aws.neon.tech/englishhub?sslmode=require"
DIRECT_URL="postgresql://USER:PASSWORD@ep-xxxx.ap-southeast-1.aws.neon.tech/englishhub?sslmode=require"
AUTH_SECRET="generate-with-openssl-rand-hex-32"
DOWNLOAD_TOKEN_SECRET="generate-with-openssl-rand-hex-32"
RAZORPAY_KEY_ID="rzp_test_xxxxxxxx"
RAZORPAY_KEY_SECRET="your-razorpay-secret"
RAZORPAY_WEBHOOK_SECRET="your-razorpay-webhook-secret"
RESEND_API_KEY="re_xxxxxxxx"
EMAIL_FROM="orders@englishhub.in"
PRIVATE_WORKBOOKS_DIR="private/workbooks"
```

---

## 3. Generate Prisma Client, Run Migrations, & Seed

```bash
# 1. Validate schema syntax
npx prisma validate

# 2. Generate Prisma Client types
npm run db:generate

# 3. Apply the SQL migration to your Neon database
npm run db:deploy

# 4. Seed the 3 workbook products, bundle relationships, and admin user
npm run db:seed

# 5. Test live Neon connectivity and query all tables
npm run db:test
```

For future schema edits during local development, create a new migration with:

```bash
npm run db:migrate -- --name describe_your_change
```

---

## 4. Connecting Next.js to Neon

- [src/lib/db/prisma.ts](../src/lib/db/prisma.ts) initializes a server-only singleton `PrismaClient` using `@prisma/adapter-neon` (`PrismaNeon({ connectionString: process.env.DATABASE_URL })`).
- All database access happens strictly inside Server Components or Route Handlers (`src/app/api/**`) using parameterized Prisma queries and `prisma.$transaction(...)`.

---

## 5. Secure Razorpay Payment Processing

1. Client calls `POST /api/checkout` with product slugs and customer details.
2. The server fetches authoritative prices from `src/data/products.ts` / `products` table, creates a Razorpay order, and atomically inserts `orders`, `order_items`, and `payments` (`PENDING`) inside `prisma.$transaction`.
3. After payment in Razorpay Checkout, `POST /api/payment-verification`:
   - Verifies `razorpay_order_id|razorpay_payment_id` HMAC-SHA256 using `crypto.timingSafeEqual`.
   - Fetches the payment from Razorpay's API to verify `amount`, `currency`, `order_id`, and `status`.
   - Calls `fulfillPaidOrderIdempotently(...)` inside a database transaction to update `payments` (`CAPTURED`), `orders` (`CONFIRMED`), and provision `digital_downloads`.
4. `POST /api/webhooks/razorpay` verifies `x-razorpay-signature` and deduplicates via `webhook_events.event_id` so delayed or duplicate callbacks never create duplicate entitlements.

---

## 6. Secure Digital PDF Delivery

- Paid PDFs live in `PRIVATE_WORKBOOKS_DIR` (`private/workbooks/`), **never** inside `public/`.
- After payment confirmation, `issueFreshDownloadLinks` stores a salted HMAC hash (`download_token_hash`) in `digital_downloads` with a 10-minute `expires_at` timestamp and `max_downloads = 10`.
- `GET /api/downloads?token=...` validates the token hash, checks `order_status = CONFIRMED`, `payment_status = CAPTURED`, `download_status = ACTIVE`, expiration, and download limit, increments `download_count`, and streams the PDF with `Cache-Control: private, no-store`.

---

## 7. Deploying to Netlify

1. Add all variables from `.env.example` into **Netlify → Site configuration → Environment variables** (keep `DATABASE_URL`, `DIRECT_URL`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `AUTH_SECRET`, `DOWNLOAD_TOKEN_SECRET`, and `RESEND_API_KEY` secret).
2. `package.json` runs `prisma generate && next build` automatically during Netlify builds.
3. Run `npm run db:deploy` against production Neon before promoting a release with schema changes.

---

## 8. Backups, Branching, & Maintenance

- **Point-in-Time Recovery (PITR):** Neon automatically keeps write-ahead-log history (24 hours on Free, up to 7–30 days on paid plans). Always test schema migrations on a **Neon Branch** first (`neon branches create --name staging`).
- **Logical Backups:** Schedule periodic `pg_dump` exports using `DIRECT_URL`:
  ```bash
  pg_dump "$DIRECT_URL" --format=custom --no-owner --file="englishhub-$(date +%F).dump"
  ```
- **Token Cleanup:** Periodically archive or mark expired `digital_downloads` (`expires_at < now() AND download_status = 'ACTIVE'`) and expired `auth_sessions`.
