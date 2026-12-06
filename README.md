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
  samples/                      # Free sample PDFs and preview images
private/
  workbooks/pdf/                # Paid PDFs (served only after purchase verification)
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

Paid workbook PDFs are stored outside `public/` under `private/workbooks/`, using the relative keys in `products.json`. The download API verifies the captured order entitlement before streaming a PDF. If Supabase private storage is configured, it is checked first; a missing object falls back to the bundled private file. Never put paid PDFs in `public/`, and keep `SUPABASE_SERVICE_ROLE_KEY` server-only.

The local private PDF files are included in the Next.js server traces for the download and payment-fulfillment routes. For deployment, either ship those traced files with the server functions or configure a private Supabase bucket with the same object keys. Do not configure `PRIVATE_WORKBOOKS_DIR` to an external path unless that path is provisioned in the production runtime.

### Current data-model limits

The existing Prisma schema does not record file page counts, refund transactions, product-page conversion events, website content blocks, SEO metadata, or admin activity logs. The dashboard therefore reports only fields and events that are actually persisted; it does not fabricate those values.

## Updating Products, Prices, and Content

Use **Admin → My PDFs** for database-managed product records and private uploads. For the three configured storefront workbooks, edit `products.json`; its `active` flag controls whether a workbook is listed and purchasable, and its values override database product name, price, ID, and file keys. Product descriptions and editorial page content remain in the existing source catalog.

To add a workbook, place its PDF under `private/workbooks/` and add a unique product object to `products.json` (including its existing database `slug`, `id`, INR `price`, exact `fileName`/`filePath`, and `active` flag), then redeploy. `filePath` is a private storage key relative to `private/workbooks/`, not a public URL. An active JSON product gets its minimal Prisma product row created automatically if it does not already exist. For a bundle, list each included PDF in `files`; each file is issued as its own download button.
1. **Brand & Contact Details:** Edit `src/data/site.ts`. To add Ritika's photo, save the image to `public/images/ritika.jpg` and set `creatorPhoto: '/images/ritika.jpg'`.
2. **Blog Articles:** Add entries to `BLOG_POSTS` in `src/data/blog.ts`. New posts automatically appear on `/blog` and `/sitemap.xml`.
3. **FAQs:** Edit `src/data/faq.ts`.

---

## Security & Digital PDF Delivery Setup

Paid PDFs must remain outside `public/`. The API requires a valid expiring download token linked to a confirmed, captured order, and only serves file paths listed for a product in `products.json`.

1. **Place the workbook PDFs**
   - Basic: `private/workbooks/pdf/basic/basic-english.pdf`
   - Advance: `private/workbooks/pdf/advance/advance-english.pdf`
   - Do not substitute sample PDFs for paid workbook files.
2. **Configure product data**
   - Edit the root `products.json`; `filePath` values are relative keys under `private/workbooks/` and are checked against the configured product's purchased files by the download API.
3. **Optional private cloud delivery**
   - Configure a private Supabase bucket with `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `SUPABASE_STORAGE_BUCKET`, then upload objects using the same `pdf/...` keys. The server falls back to the bundled private files if a bucket object is missing.
4. **Configure Razorpay in test mode**
   - Configure `NEXT_PUBLIC_RAZORPAY_KEY_ID` and server-only `RAZORPAY_SECRET_KEY_ID`. Test keys are recommended for development; live keys can create real charges, including from a local checkout.
   - Webhooks are disabled. Fulfillment relies on the checkout callback, which verifies the signature and confirms the payment through Razorpay's API.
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
| `NEXT_PUBLIC_RAZORPAY_KEY_ID` | Public | Razorpay Key ID passed to Checkout from the server-created order response |
| `RAZORPAY_SECRET_KEY_ID` | **Secret** | Server-only API secret used to create/verify Razorpay orders and payments. Never prefix it with `NEXT_PUBLIC_`. |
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
3. Start the app with `npm run dev`. Ensure each active entry in `products.json` references an existing PDF under `private/workbooks/` (or in the configured private bucket).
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
