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
      downloads/route.ts             # Checks paid entitlement & streams configured workbook PDFs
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
    products.ts                 # Product presentation catalog backed by root products.json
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
  pdf/
    basic/basic-english.pdf     # Basic workbook PDF (public URL)
    advance/advance-english.pdf # Advanced workbook PDF (public URL)
  samples/                      # Free sample PDFs and preview images
products.json                   # Product IDs, names, prices, availability, and PDF file paths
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

The dashboard uses Neon/Prisma records for products, orders, customers, payments, downloads, and coupons. The root `products.json` file is authoritative for workbook IDs, names, prices, file paths, bundle contents, and active status. Existing database product rows remain the order/FK records; missing rows for active JSON products are created automatically when the catalog or checkout is loaded.

For a new database, copy `.env.example` to `.env.local`, configure `DATABASE_URL`, `DIRECT_URL`, `SEED_ADMIN_EMAIL`, and `SEED_ADMIN_PASSWORD`, then run `npm run db:migrate` and `npm run db:seed`. For an existing database, review the additive admin-dashboard migration and apply it once with `npm run db:deploy` before using the new category, learning-level, and original-price fields. The database password is the value of `SEED_ADMIN_PASSWORD`—it is not stored in plaintext in the source code. Do not run migrations against production without reviewing the migration and taking a database backup.

### PDF storage and visibility

The current configured workbook PDFs are in `public/pdf/` as requested. The download API verifies the paid-order entitlement and streams the configured file; when Supabase private storage is configured, it tries that bucket first and falls back to the matching file under `public/` if the private object is missing. Keep `SUPABASE_SERVICE_ROLE_KEY` server-only and never use a `NEXT_PUBLIC_` prefix.

**Important:** any file in `public/` is also directly accessible by URL (for example, `/pdf/basic/basic-english.pdf`) without payment. The protected download API does not make a public-folder file private. For paid-only access, upload the PDFs to a private Supabase bucket using the same object paths and remove the public copies after verifying the private delivery works.

### Current data-model limits

The existing Prisma schema does not record file page counts, refund transactions, product-page conversion events, website content blocks, SEO metadata, or admin activity logs. The dashboard therefore reports only fields and events that are actually persisted; it does not fabricate those values.

## Updating Products, Prices, and Content

Use **Admin → My PDFs** for database-managed product records and private uploads. For the three configured storefront workbooks, edit `products.json`; its `active` flag controls whether a workbook is listed and purchasable, and its values override database product name, price, ID, and file keys. Product descriptions and editorial page content remain in the existing source catalog.

To add a workbook, place the real PDF under `public/pdf/`, add a unique product object to `products.json` (including its existing database `slug`, `id`, INR `price`, exact `fileName`/`filePath`, and `active` flag), then reload the catalog. An active JSON product gets its minimal Prisma product row created automatically if it does not already exist. For a bundle, list each included PDF in `files`; each file is issued as its own download button.
1. **Brand & Contact Details:** Edit `src/data/site.ts`. To add Ritika's photo, save the image to `public/images/ritika.jpg` and set `creatorPhoto: '/images/ritika.jpg'`.
2. **Blog Articles:** Add entries to `BLOG_POSTS` in `src/data/blog.ts`. New posts automatically appear on `/blog` and `/sitemap.xml`.
3. **FAQs:** Edit `src/data/faq.ts`.

---

## Security & Digital PDF Delivery Setup

Configured PDFs currently live under `public/pdf/` as requested. Those URLs are public and cannot be protected from direct access. The API still requires a valid expiring download token linked to a confirmed, captured order, and only serves file paths listed for a product in `products.json`.

1. **Place the workbook PDFs**
   - Basic: `public/pdf/basic/basic-english.pdf`
   - Advance: `public/pdf/advance/advance-english.pdf`
   - Do not substitute sample PDFs for paid workbook files. The current files at these paths are copies of the existing full workbook PDFs.
2. **Configure product data**
   - Edit the root `products.json`; paths are relative to `public/` and are checked against the configured product's purchased files by the download API.
3. **Optional private delivery**
   - Configure a private Supabase bucket with `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `SUPABASE_STORAGE_BUCKET`, then upload objects using the same `pdf/...` keys. Remove the public copies only after private delivery is verified. Public fallback is intentionally retained while files remain in `public/`.
4. **Configure Razorpay in test mode**
   - In the Razorpay Dashboard, create test keys and configure `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` as server environment variables. Do not use live keys until test payments have been reviewed and you explicitly approve switching.
   - Set up a webhook at `https://YOUR-DOMAIN/api/webhooks/razorpay` with the same webhook secret in `RAZORPAY_WEBHOOK_SECRET`. Subscribe to `payment.captured`, `payment.failed`, `payment.authorized`, and `order.paid`.
   - For local webhook testing, expose the local development server through a temporary HTTPS tunnel and configure that test URL in the Razorpay test dashboard. Never publish the webhook secret.
5. **Configure confirmation email**
   - Configure `RESEND_API_KEY` and a verified sender in `EMAIL_FROM`. Successful payments are still recorded and fulfilled if email delivery is not configured, but the receipt/download email will not be sent.
6. **Review and apply database migrations**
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
| `SUPABASE_SERVICE_ROLE_KEY` | **Secret** | Server-only key for private PDF storage access |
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
3. Start the app with `npm run dev`. Ensure each active entry in `products.json` references an existing PDF under `public/` (or in the configured private bucket).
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
   - Test ₹1 workbook orders using Razorpay Test Mode keys before switching to Live Mode.
