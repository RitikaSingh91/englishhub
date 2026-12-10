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

Set the required local values in `.env.local` (never commit it; keep `RAZORPAY_SECRET_KEY_ID` server-side and never prefix it with `NEXT_PUBLIC_`):

```env
DATABASE_URL="postgresql://USER:PASSWORD@ep-xxxx-pooler.ap-southeast-1.aws.neon.tech/englishhub?sslmode=require"
DIRECT_URL="postgresql://USER:PASSWORD@ep-xxxx.ap-southeast-1.aws.neon.tech/englishhub?sslmode=require"
AUTH_SECRET="generate-with-openssl-rand-hex-32"
DOWNLOAD_TOKEN_SECRET="generate-with-openssl-rand-hex-32"
NEXT_PUBLIC_RAZORPAY_KEY_ID="rzp_test_xxxxxxxx"
RAZORPAY_SECRET_KEY_ID="your-razorpay-secret"
RESEND_API_KEY="re_xxxxxxxx"
EMAIL_FROM="orders@englishhub.in"
WORKBOOK_STORAGE_DRIVER="local"
```

For production, set `WORKBOOK_STORAGE_DRIVER="s3"` and configure the private bucket settings described in Section 6. Do not add storage credentials to source control.

---

## 3. Generate Prisma Client, Run Migrations, & Seed

```bash
# 1. Validate schema syntax
npx prisma validate

# 2. Generate Prisma Client types
npm run db:generate

# 3. Apply the SQL migration to your Neon database
npm run db:deploy

# 4. Seed the workbook products, bundle relationships, and admin user
npm run db:seed

# 5. Test the configured runtime database connection
npm run db:test
```

`npm run db:test` uses only `DATABASE_URL`, checks DNS resolution, and runs
`SELECT 1`. It does not read or print product, customer, or admin records.
For an in-app check, `GET /api/health/database` returns only `{"status":"ok"}`
or a generic `503` status; connection details and credentials stay server-side.

The local `.env.local` file is not deployed to Vercel. Add the pooled
`DATABASE_URL` to the required Vercel environments in **Project Settings →
Environment Variables**, then redeploy. `DIRECT_URL` is used by migrations
and is not needed by runtime admin login. Keep both values server-side.

When a workbook does not yet exist in the database, seeding it requires explicit
`SEED_BASIC_PRICE_INR` / `SEED_BASIC_ORIGINAL_PRICE_INR`,
`SEED_ADV_PRICE_INR` / `SEED_ADV_ORIGINAL_PRICE_INR`, and
`SEED_BUNDLE_PRICE_INR` / `SEED_BUNDLE_ORIGINAL_PRICE_INR` values in `.env.local`.
Existing database prices are preserved; `products.json` contains no pricing.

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
2. The server fetches authoritative prices from the published `products` table, creates a Razorpay order with the rupee total converted to paise, and atomically inserts `orders`, `order_items`, and `payments` (`PENDING`) inside `prisma.$transaction`.
3. After payment in Razorpay Checkout, `POST /api/payment-verification`:
   - Verifies `razorpay_order_id|razorpay_payment_id` HMAC-SHA256 using `crypto.timingSafeEqual`.
   - Fetches the payment from Razorpay's API to verify `amount`, `currency`, `order_id`, and `status`.
   - Calls `fulfillPaidOrderIdempotently(...)` inside a database transaction to update `payments` (`CAPTURED`), `orders` (`CONFIRMED`), and provision `digital_downloads`.
4. Webhook processing is disabled. Payment fulfillment uses the verified checkout callback and Razorpay API confirmation; no webhook secret is required.

---

## 6. Private PDF Storage and Download Endpoint

- Paid workbook PDFs are stored locally under `private/workbooks/pdf/{basic,intermediate,advanced}/` during development. Production uses the S3-compatible private storage adapter; paid PDFs must never be stored under `public/` or exposed through public object URLs. Free sample files remain under `public/pdf/samples/`.
- The product and download-entitlement rows store relative keys such as `workbooks/pdf/basic/basic-english.pdf`; they do not store public URLs or absolute filesystem paths.
- After payment confirmation, `issueFreshDownloadLinks` stores a salted HMAC hash (`download_token_hash`) in `digital_downloads` with a 10-minute `expires_at` timestamp and `max_downloads = 10`.
- `GET /api/downloads?token=...` validates the token hash, checks `order_status = CONFIRMED`, `payment_status = CAPTURED`, `download_status = ACTIVE`, expiration, and download limit, increments `download_count`, and streams the private PDF with `Cache-Control: private, no-store`.
- Admin upload selects the private category from the product's learning level. Local development writes to the private filesystem; production must configure `WORKBOOK_STORAGE_DRIVER=s3`, `WORKBOOK_STORAGE_BUCKET`, `WORKBOOK_STORAGE_REGION`, `WORKBOOK_STORAGE_ACCESS_KEY_ID`, and `WORKBOOK_STORAGE_SECRET_ACCESS_KEY`. Optional `WORKBOOK_STORAGE_ENDPOINT` and `WORKBOOK_STORAGE_FORCE_PATH_STYLE` settings support compatible providers. Keep the bucket private and use least-privilege credentials.
- Before updating existing database paths, back up the database and run `npm run db:migrate-workbook-storage` as a dry run. Apply the reviewed mapping with `npm run db:migrate-workbook-storage -- --apply`. To copy local PDFs to the configured private bucket, run `npm run storage:migrate-to-s3`; this retains local copies. Verify the resulting product mappings and private downloads before removing any local files.

---

## 7. Deploying to Netlify

1. Add all required variables to **Netlify → Site configuration → Environment variables** (keep `DATABASE_URL`, `DIRECT_URL`, `RAZORPAY_SECRET_KEY_ID`, `AUTH_SECRET`, `DOWNLOAD_TOKEN_SECRET`, `RESEND_API_KEY`, and workbook storage credentials secret).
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
