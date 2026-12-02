# EnglishHub (Ritiora) — Digital Workbook Storefront

A responsive, SEO-optimized digital product storefront built with **Next.js (App Router)**, **TypeScript**, **CSS Modules**, **Neon PostgreSQL + Prisma**, and **Razorpay** for **EnglishHub** (Ritiora, founded by Ritika Singh).

---

## Project Structure

```text
src/
  app/
    layout.tsx                  # Root layout, Google Fonts, CartProvider, GA4, Header & Footer
    globals.css                 # Brand color tokens, typography, spacing, and shared prose/buttons
    page.tsx                    # Homepage (Server Component + Organization/WebSite JSON-LD)
    sitemap.ts                  # Dynamic XML sitemap for indexable pages
    robots.ts                   # Robots rules (blocks /checkout, /order-success, /order-recovery, /api/)
    workbooks/
      page.tsx                  # Filterable workbook catalog
      [slug]/page.tsx           # Dynamic workbook detail pages + Product & Breadcrumb JSON-LD
    free-resources/page.tsx     # Free sample PDFs & daily routine guide
    blog/
      page.tsx                  # Blog index
      [slug]/page.tsx           # SEO articles + Article & Breadcrumb JSON-LD
    about/page.tsx              # Creator story
    contact/page.tsx            # Official contact & order support details
    checkout/page.tsx           # Cart review & Razorpay checkout (noindex)
    order-success/page.tsx      # Order verification & signed PDF download page (noindex)
    payment-failure/page.tsx    # Retry and order-recovery guidance (noindex)
    order-recovery/page.tsx     # Email + Order/Payment ID order recovery (noindex)
    privacy-policy/page.tsx     # Privacy Policy
    terms/page.tsx              # Terms and Conditions
    refund-policy/page.tsx      # Refund & Cancellation Policy
    delivery-policy/page.tsx    # Digital Delivery Policy
    api/
      checkout/route.ts         # Server-side price lookup, Razorpay order creation, Neon order insert
      payment-verification/route.ts  # HMAC signature verification + Razorpay API check/capture + fulfillment
      payment-failure/route.ts       # Verifies failed payment details with Razorpay before updating status
      webhooks/razorpay/route.ts     # Raw-body signature verification + idempotent Razorpay webhook handler
      orders/links/route.ts          # Issues 10-min expiring download tokens in Neon
      orders/recover/route.ts        # Verifies email + order/payment ID before restoring access
      downloads/route.ts             # Validates download token & streams private PDFs
  components/
    layout/                     # Header, Footer
    navigation/                 # DesktopNavigation, MobileNavigation, MobileMenuDrawer
    home/                       # HeroSection, FeatureCard, FeatureGrid, HowItWorksSection, ProductPreview, CreatorSection, FAQAccordion, CTASection
    products/                   # ProductCard, ProductGrid, ProductDetails, ProductPrice, SamplePreviewModal, AddToCartButton
    cart/                       # CartContext, CartButton, CartDrawer
    checkout/                   # CheckoutClient, OrderConfirmation, OrderRecoveryForm, PDFDownloadButton
    blog/                       # BlogCard, BlogGrid
    common/                     # Breadcrumbs, SectionHeading, WorkbookCover, Icons
  data/
    site.ts                     # Brand name, support email, social links, URL helper
    navigation.ts               # Header, footer, and legal link lists
    products.ts                 # Single source of truth for all workbooks, prices, and storage keys
    blog.ts                     # Blog articles
    faq.ts                      # Homepage FAQs
  lib/
    db/prisma.ts                # Neon PostgreSQL + PrismaClient singleton
    razorpay/server.ts          # Razorpay client + timing-safe signature verification
    orders/fulfillment.ts       # Idempotent transactional order fulfillment & token issuing
    validation/order.ts         # Request validation helpers
    seo/structured-data.ts      # JSON-LD builders
    analytics/ga4.ts            # Privacy-safe GA4 event wrapper
  types/
    product.ts
    order.ts
public/
  samples/                      # Public Day 1 sample images & free sample PDFs ONLY
prisma/
  schema.prisma                 # Complete 13+ table Neon PostgreSQL relational schema
  migrations/                   # SQL migrations
  seed.ts                       # Initial workbook, bundle, coupon, and admin seed
  test-db.ts                    # Connectivity & table verification script
docs/
  NEON_DATABASE_GUIDE.md        # Complete Neon + Prisma setup, security, and backup guide
```

---

## Admin Dashboard

The protected dashboard is available at `/admin`; sign in at `/admin/login`. The admin account is created by `prisma/seed.ts`. Set `SEED_ADMIN_EMAIL` (defaults to `ritikasingh9125@gmail.com`) and `SEED_ADMIN_PASSWORD` before seeding a new database, then use those values to sign in. Admins can update their password in **Settings** or request a one-hour email reset link at `/admin/forgot-password`.

The dashboard uses the existing Neon/Prisma records for products, bundles, orders, customers, payments, downloads, and coupons. Published products are read from Neon by the storefront and are also used for server-side checkout pricing. The public catalog falls back to the source catalog only when `DATABASE_URL` is not configured.

For a new database, copy `.env.example` to `.env.local`, configure `DATABASE_URL`, `DIRECT_URL`, `SEED_ADMIN_EMAIL`, and `SEED_ADMIN_PASSWORD`, then run `npm run db:migrate` and `npm run db:seed`. For an existing database, review the additive admin-dashboard migration and apply it once with `npm run db:deploy` before using the new category, learning-level, and original-price fields. The database password is the value of `SEED_ADMIN_PASSWORD`—it is not stored in plaintext in the source code. Do not run migrations against production without reviewing the migration and taking a database backup.

### Private PDF storage

Production PDF uploads and downloads require a **private** Supabase Storage bucket. Set `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `SUPABASE_STORAGE_BUCKET` in the deployment environment. The service-role key is server-only and must never use a `NEXT_PUBLIC_` prefix. Local filesystem storage is retained only as a development fallback; uploads are rejected in production if Supabase Storage is not configured. See [`.env.example`](./.env.example) for required variables.

### Current data-model limits

The existing Prisma schema does not record file page counts, refund transactions, product-page conversion events, website content blocks, SEO metadata, or admin activity logs. The dashboard therefore reports only fields and events that are actually persisted; it does not fabricate those values.

## Updating Products, Prices, and Content

Use **Admin → My PDFs** to upload, update, publish, save drafts, preview, or safely delete products. Product updates are saved to Neon and published active products appear in the storefront and sitemap. Products with existing orders, download entitlements, or bundle links cannot be permanently deleted; archive them to preserve customer purchase rights and sales history.

The source catalog in `src/data/products.ts` remains the fallback and supplies editorial content for the original workbook pages. Storefront price and published status are driven by Neon when the database is configured.
1. **Brand & Contact Details:** Edit `src/data/site.ts`. To add Ritika's photo, save the image to `public/images/ritika.jpg` and set `creatorPhoto: '/images/ritika.jpg'`.
2. **Blog Articles:** Add entries to `BLOG_POSTS` in `src/data/blog.ts`. New posts automatically appear on `/blog` and `/sitemap.xml`.
3. **FAQs:** Edit `src/data/faq.ts`.

---

## Security & Digital PDF Delivery Setup

Paid PDF files are **never** stored in `public/`.

1. **Create a private Supabase Storage bucket**
   - In Supabase Dashboard → **Storage**, create a bucket matching `SUPABASE_STORAGE_BUCKET` (defaults to `workbooks`) and keep it private.
   - Configure `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` on the server. Admin uploads are written to this bucket; customer downloads are streamed only after a valid paid-order entitlement is checked.
2. **Configure Razorpay in test mode**
   - In the Razorpay Dashboard, create test keys and configure `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` as server environment variables. Do not use live keys until test payments have been reviewed and you explicitly approve switching.
   - Set up a webhook at `https://YOUR-DOMAIN/api/webhooks/razorpay` with the same webhook secret in `RAZORPAY_WEBHOOK_SECRET`. Subscribe to `payment.captured`, `payment.failed`, `payment.authorized`, and `order.paid`.
   - For local webhook testing, expose the local development server through a temporary HTTPS tunnel and configure that test URL in the Razorpay test dashboard. Never publish the webhook secret.
3. **Configure confirmation email**
   - Configure `RESEND_API_KEY` and a verified sender in `EMAIL_FROM`. Successful payments are still recorded and fulfilled if email delivery is not configured, but the receipt/download email will not be sent.
4. **Review and apply database migrations**
   - Back up the Neon database and review both additive migrations: `202612020001_admin_dashboard_products` and `202612020002_payment_delivery`.
   - Once reviewed, run `npm run db:deploy` to add the product metadata and expiring email-download-token table/receipt tracking fields. These migrations do not delete existing tables or customer records.

---

## Environment Variables

Copy `.env.example` to `.env.local` for local development and configure the same variables in Netlify Site Settings → Environment Variables:

| Variable | Visibility | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Public | Canonical domain URL (used for SEO metadata, Open Graph, sitemap, robots.txt) |
| `RAZORPAY_KEY_ID` | Public-capable | Razorpay test Key ID passed to Checkout from the server-created order response |
| `RAZORPAY_KEY_SECRET` | **Secret** | Server-only key used to create/verify Razorpay orders and payments. Never prefix it with `NEXT_PUBLIC_`. |
| `RAZORPAY_WEBHOOK_SECRET` | **Secret** | Used only on the server to verify `x-razorpay-signature` on webhooks |
| `RESEND_API_KEY` | **Secret** | Server-only API key for payment confirmation and download-link emails |
| `EMAIL_FROM` | Server | Verified Resend sender address |
| `DATABASE_URL` | **Secret** | Neon PostgreSQL pooled connection string used by Prisma |
| `DIRECT_URL` | **Secret** | Neon direct connection string for Prisma migrations |
| `SUPABASE_URL` | Server | Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | **Secret** | Server-only key for reading/writing orders and creating 10-min signed PDF URLs |
| `SUPABASE_STORAGE_BUCKET` | Server | Private storage bucket name (defaults to `workbooks`) |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` | Public (Optional) | Google Analytics 4 measurement ID (`G-...`) |
| `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` | Public (Optional) | Google Search Console meta verification token |

---

## Local Development

```bash
npm install
npm run db:generate
npm run dev
```

Open `http://localhost:3000`.

### Razorpay test-mode payment checklist

1. Copy `.env.example` to `.env.local` and replace placeholders with Neon, Razorpay **test** keys, private storage, and Resend settings. Do not commit `.env.local`.
2. Review and back up the target database, then apply the two additive migrations using `npm run db:deploy`. For a new empty database, use `npm run db:migrate` instead, then seed the admin/products as needed.
3. Start the app with `npm run dev`. Ensure the product is active in Neon and the PDF exists in the configured private storage bucket.
4. Complete a Razorpay test checkout. Verify that only a server-confirmed captured payment marks the order paid, the order-success page exposes downloads, and the customer receives expiring links by email.
5. In Razorpay test mode, send/retry the configured webhook events and verify that duplicate events do not duplicate orders, entitlements, or receipts. Test failed/cancelled checkout and retry behavior too.
6. Confirm the admin Sales Analytics/Orders pages show recorded test payments. Do not switch to live keys until you review these results and explicitly decide to go live.

The storefront does not expose a separate authenticated customer purchase library; customers access downloads from the verified order-success page, confirmation email, or existing Order Recovery flow. Download endpoints require a valid expiring token and a captured, confirmed order.

---

## Deploying to Netlify

1. Push the repository to GitHub/GitLab/Bitbucket.
2. Import the repository in **Netlify** (includes `netlify.toml` configured with `@netlify/plugin-nextjs`).
3. Set Build Command to `npm run build` and Publish Directory to `.next`.
4. Add all environment variables from `.env.example` in Netlify **Site configuration → Environment variables**.
5. Deploy and verify:
   - `https://YOUR-DOMAIN/sitemap.xml`
   - `https://YOUR-DOMAIN/robots.txt`
   - Test a ₹99 / ₹101 / ₹149 order using Razorpay Test Mode keys before switching to Live Mode.
