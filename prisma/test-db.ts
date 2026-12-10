import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
dotenv.config();
import { lookup } from 'node:dns/promises';
import { PrismaNeon } from '@prisma/adapter-neon';
import { PrismaClient } from '@prisma/client';

const connectionString = process.env.DATABASE_URL?.trim();

if (!connectionString) {
  console.error('Database health check failed: DATABASE_URL is not configured.');
  process.exit(1);
}

let databaseHostname: string;
try {
  const parsedUrl = new URL(connectionString);
  if (
    !['postgres:', 'postgresql:'].includes(parsedUrl.protocol) ||
    !parsedUrl.hostname
  ) {
    throw new Error('Invalid database URL.');
  }
  databaseHostname = parsedUrl.hostname;
} catch {
  console.error('Database health check failed: DATABASE_URL is not a valid PostgreSQL URL.');
  process.exit(1);
}

function getSafeErrorCode(error: unknown): string | undefined {
  if (!error || typeof error !== 'object' || !('code' in error)) return undefined;
  return typeof error.code === 'string' ? error.code : undefined;
}

async function runDatabaseHealthCheck() {
  try {
    await lookup(databaseHostname);
  } catch (error) {
    const code = getSafeErrorCode(error);
    console.error(
      `Database hostname DNS lookup failed${code ? ` (${code})` : ''}. Check local DNS/network connectivity.`
    );
    process.exitCode = 1;
    return;
  }

  const adapter = new PrismaNeon({ connectionString });
  const prisma = new PrismaClient({ adapter });

  try {
    const result = await prisma.$queryRaw<{ ok: number }[]>`SELECT 1 AS ok`;
    if (result[0]?.ok !== 1) {
      console.error('Database health check failed: SELECT 1 returned an unexpected result.');
      process.exitCode = 1;
      return;
    }

    console.log('Database health check passed (SELECT 1).');
  } catch (error) {
    const code = getSafeErrorCode(error);
    console.error(
      `Database health check failed${code ? ` (${code})` : ''}. Check Neon connectivity and database configuration.`
    );
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

void runDatabaseHealthCheck();
