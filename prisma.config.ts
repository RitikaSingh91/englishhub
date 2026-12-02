import dotenv from 'dotenv';
import { defineConfig } from 'prisma/config';

dotenv.config({ path: '.env.local' });
dotenv.config();

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  datasource: {
    // Migrations and schema changes use the direct (non-pooled) Neon connection.
    url: process.env.DIRECT_URL ?? process.env.DATABASE_URL ?? '',
  },
});
