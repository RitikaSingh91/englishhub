import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
dotenv.config();
import { PrismaNeon } from '@prisma/adapter-neon';
import { PrismaClient, ProductStatus } from '@prisma/client';

const connectionString = process.env.DATABASE_URL ?? process.env.DIRECT_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL is missing in .env.local.');
}

const adapter = new PrismaNeon({ connectionString });
const prisma = new PrismaClient({ adapter });

async function runDatabaseChecks() {
  console.log('Testing Neon PostgreSQL connection and relational queries...');

  await prisma.$queryRaw`SELECT 1 AS ok`;
  console.log('1. Database connectivity: OK');

  const products = await prisma.product.findMany({
    where: { status: ProductStatus.PUBLISHED },
    include: {
      bundleComponents: {
        include: { product: true },
      },
    },
    orderBy: { price: 'asc' },
  });

  console.log(
    `2. Active products (${products.length}):`,
    products.map((p) => `${p.slug} (₹${p.price})`)
  );

  const [
    userCount,
    addressCount,
    orderCount,
    paymentCount,
    downloadCount,
    contactCount,
    subscriberCount,
    reviewCount,
    couponCount,
    adminCount,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.customerAddress.count(),
    prisma.order.count(),
    prisma.payment.count(),
    prisma.digitalDownload.count(),
    prisma.contactMessage.count(),
    prisma.newsletterSubscriber.count(),
    prisma.review.count(),
    prisma.coupon.count(),
    prisma.adminUser.count(),
  ]);

  console.log('3. Table row counts:', {
    users: userCount,
    customer_addresses: addressCount,
    products: products.length,
    orders: orderCount,
    payments: paymentCount,
    digital_downloads: downloadCount,
    contact_messages: contactCount,
    newsletter_subscribers: subscriberCount,
    reviews: reviewCount,
    coupons: couponCount,
    admin_users: adminCount,
  });
}

runDatabaseChecks()
  .catch((err) => {
    console.error('Database verification failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
