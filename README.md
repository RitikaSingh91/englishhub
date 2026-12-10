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
      health/database/route.ts       # Server-side SELECT 1 health check; returns status only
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
    products.ts                 # Presentation data and bootstrap catalog for core products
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
    samples/                    # Public sample PDFs and preview images
private/
  workbooks/pdf/
    basic/
    intermediate/
    advanced/                   # Paid workbooks; excluded from Git
products.json                   # Editorial and sample-PDF defaults for the original workbooks
prisma/
  schema.prisma                 # Complete 13+ table Neon PostgreSQL relational schema
  migrations/                   # SQL migrations
  seed.ts                       # Initial workbook, bundle, coupon, and admin seed
  test-db.ts                    # Safe DATABASE_URL + SELECT 1 health check
docs/
  NEON_DATABASE_GUIDE.md        # Complete Neon + Prisma setup, security, and backup guide
```

---

## Admin Dashboard

The protected dashboard is available at `/admin`; sign in at `/admin/login`. The admin account is created by `prisma/seed.ts`. Set `SEED_ADMIN_EMAIL` (defaults to `ritikasingh9125@gmail.com`) and `SEED_ADMIN_PASSWORD` before seeding a new database, then use those values to sign in. Admins can update their password in **Settings** or request a one-hour email reset link at `/admin/forgot-password`.

The dashboard uses Neon/Prisma records for products, orders, customers, payments, downloads, and coupons. Published Prisma product rows are the runtime source of truth for storefront pricing, publication status, and PDF paths. The root `products.json` supplies editorial and sample-PDF defaults only; it does not contain prices. Admin-created products are saved to the database and do not require editing JSON or redeploying.

For a new database, configure `DATABASE_URL`, `DIRECT_URL`, `SEED_ADMIN_EMAIL`, and `SEED_ADMIN_PASSWORD` in the local environment, then run `npm run db:migrate` and `npm run db:seed`. Seeding a missing workbook also requires explicit `SEED_BASIC_PRICE_INR` / `SEED_BASIC_ORIGINAL_PRICE_INR`, `SEED_ADV_PRICE_INR` / `SEED_ADV_ORIGINAL_PRICE_INR`, and `SEED_BUNDLE_PRICE_INR` / `SEED_BUNDLE_ORIGINAL_PRICE_INR` values. Existing workbook prices are never changed by seeding. For an existing database, review the additive admin-dashboard migration and apply it once with `npm run db:deploy` before using the new category, learning-level, and original-price fields. The database password is the value of `SEED_ADMIN_PASSWORD`—it is not stored in plaintext in the source code. Do not run migrations against production without reviewing the migration and taking a database backup.

Run `npm run db:test` to resolve the runtime `DATABASE_URL` hostname and execute only `SELECT 1`; the check does not query or print customer, product, or credential data. `GET /api/health/database` provides the same safe status-only check in a deployed environment. Local `.env.local` values are not copied to Vercel: configure the pooled `DATABASE_URL` separately in Vercel's server-side environment settings and redeploy.

### PDF storage and visibility

Paid workbook PDFs are stored as binary PostgreSQL `BYTEA` values in Neon’s `workbook_files` table. Product and download-entitlement rows keep their existing relative keys such as `workbooks/pdf/basic/basic-english.pdf`; no product IDs or purchase records are replaced. Admin uploads choose the category from the selected learning level and use a unique filename. Public sample PDFs remain in `public/pdf/samples/`.

The order-success and download APIs verify captured payment, purchase entitlement, token expiry, and download limits before streaming private PDF bytes. Paid PDFs must never be copied into `public/` or exposed through a storage URL. Only free sample materials are public.

Uploads, admin previews, publishing checks, checkout preflight, payment email attachments, and secure customer downloads all read/write PDF bytes through the server-side Neon Prisma client. The database connection string is never exposed to the browser. The existing private filesystem is only a source for the one-time migration of already-referenced PDFs; new uploads are stored in Neon.

The upload limit is 4 MB to stay below the serverless request-body ceiling, including multipart overhead. PDFs are validated as binary data and stored using PostgreSQL `BYTEA`, not Base64.

Apply the additive Prisma migration with `npm run db:deploy`, then migrate existing referenced local files with `npm run db:migrate-workbook-pdfs`. The migration script verifies every referenced file and its PDF header before writing; it does not change product or entitlement keys and aborts without inserts if any source file is missing.

### Current data-model limits

The existing Prisma schema does not record file page counts, refund transactions, product-page conversion events, website content blocks, SEO metadata, or admin activity logs. The dashboard therefore reports only fields and events that are actually persisted; it does not fabricate those values.

## Updating Products, Prices, and Content

Use **Admin → My PDFs** to upload a PDF, create or edit its database product record, and publish it. The public homepage, workbook listing, product detail pages, and checkout read active product records from Prisma. A successful publish revalidates the affected pages; the product appears without a code change or redeployment. The original entries in `products.json` remain bootstrap data for the existing storefront workbooks, not the publishing path for new dashboard products.

Uploaded PDFs are saved in Neon under the selected private category key before the product row is created. New products begin as drafts; the Publish action verifies the stored binary before changing status. Use unique product slugs; duplicate slugs are rejected. Product details and the uploaded filename are confirmed in the admin UI after the database save succeeds.
1. **Brand & Contact Details:** Edit `src/data/site.ts`. To add Ritika's photo, save the image to `public/images/ritika.jpg` and set `creatorPhoto: '/images/ritika.jpg'`.
2. **Blog Articles:** Add entries to `BLOG_POSTS` in `src/data/blog.ts`. New posts automatically appear on `/blog` and `/sitemap.xml`.
3. **FAQs:** Edit `src/data/faq.ts`.

---

## Security & Digital PDF Delivery Setup

The download API requires a valid expiring token linked to a confirmed, captured order, checks the purchase entitlement and download limit, and streams the mapped private PDF. Paid workbook files are not publicly addressable; only free samples under `public/pdf/samples/` are public.

1. **Store workbook PDFs**
   - Existing local migration sources: `private/workbooks/pdf/basic/`, `private/workbooks/pdf/intermediate/`, and `private/workbooks/pdf/advanced/`
   - New uploads: PostgreSQL `BYTEA` in Neon’s `workbook_files` table
   - Public free samples: `public/pdf/samples/`
2. **Configure product data**
   - Use **Admin → My PDFs** to upload and publish products. Product rows store private relative keys; the catalog and checkout read published rows from Prisma and do not expose those keys to customers.
3. **Deployment storage**
   - Configure `DATABASE_URL` for the Neon database in Vercel’s server-side environment settings. No external file-storage provider or `WORKBOOK_STORAGE_*` variables are used.
4. **Configure Razorpay in test mode**
   - Configure `NEXT_PUBLIC_RAZORPAY_KEY_ID` and server-only `RAZORPAY_SECRET_KEY_ID`. Test keys are recommended for development; live keys can create real charges, including from a local checkout.
   - The checkout callback verifies the payment signature server-side and confirms payment through Razorpay's API. The checkout flow does not require a Razorpay webhook secret.
5. **Configure confirmation email**
   - Configure `RESEND_API_KEY` and a verified sender in `EMAIL_FROM`. Successful payments are still recorded and fulfilled if email delivery is not configured, but the receipt/download email will not be sent.
6. **Review and apply database migrations**
   - Back up the Neon database and review both additive migrations: `202612020001_admin_dashboard_products` and `202612020002_payment_delivery`.
   - Once reviewed, run `npm run db:deploy` to add the product metadata and expiring email-download-token table/receipt tracking fields. These migrations do not delete existing tables or customer records.

---

## Environment Variables

Configure local values in `.env.local` and production values in the deployment platform’s environment settings. Never commit `.env.local`.

| Variable | Visibility | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Public | Optional canonical domain URL (used for SEO metadata, Open Graph, sitemap, robots.txt). On Vercel, enable System Environment Variables; production uses `VERCEL_PROJECT_PRODUCTION_URL`, previews use `VERCEL_URL`, and a localhost value is ignored. |
| `NEXT_PUBLIC_RAZORPAY_KEY_ID` | Public | Razorpay Key ID passed to Checkout from the server-created order response |
| `RAZORPAY_SECRET_KEY_ID` | **Secret** | Server-only API secret used to create/verify Razorpay orders and payments. Never prefix it with `NEXT_PUBLIC_`. |
| `RESEND_API_KEY` | **Secret** | Server-only API key for payment confirmation and download-link emails |
| `EMAIL_FROM` | Server | Verified Resend sender address |
| `DATABASE_URL` | **Secret** | Neon PostgreSQL pooled connection string used by Prisma |
| `DIRECT_URL` | **Secret** | Neon direct connection string for Prisma migrations |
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

1. Configure Neon, Razorpay **test** keys, and Resend settings in `.env.local`. Do not commit `.env.local`.
2. Review and back up the target database, then apply the two additive migrations using `npm run db:deploy`. For a new empty database, use `npm run db:migrate` instead, then seed the admin/products as needed.
3. Start the app with `npm run dev`. Ensure each published database product references an existing relative key under `private/workbooks/pdf/<level>/`.
4. Complete a Razorpay test checkout. Verify that only a server-confirmed captured payment marks the order paid, the order-success page exposes downloads, and the customer receives expiring links by email.
5. Test failed/cancelled checkout and retry behavior. The checkout callback does not use a webhook secret.
6. Confirm the admin Sales Analytics/Orders pages show recorded test payments. Do not switch to live keys until you review these results and explicitly decide to go live.

The storefront does not expose a separate authenticated customer purchase library; customers access downloads from the verified order-success page, confirmation email, or existing Order Recovery flow. Download endpoints require a valid expiring token and a captured, confirmed order.

---

## Deploying to Netlify or Vercel

1. Push the repository to GitHub/GitLab/Bitbucket.
2. Import the repository in **Netlify** (includes `netlify.toml` configured with `@netlify/plugin-nextjs`) or deploy to Vercel.
3. Set Build Command to `npm run build` and Publish Directory to `.next` where applicable.
4. Configure the existing server-side Neon `DATABASE_URL` in the deployment platform. PDF bytes are stored in Neon PostgreSQL; no S3-compatible bucket or `WORKBOOK_STORAGE_*` variables are used.
5. Deploy and verify:
   - `https://YOUR-DOMAIN/sitemap.xml`
   - `https://YOUR-DOMAIN/robots.txt`
   - Test ₹1 workbook orders using Razorpay Test Mode keys before switching to Live Mode.
