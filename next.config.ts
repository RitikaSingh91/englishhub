import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  turbopack: {
    root: process.cwd(),
  },
  outputFileTracingIncludes: {
    '/api/downloads': ['./private/workbooks/**/*.pdf'],
    '/api/payment-verification': ['./private/workbooks/**/*.pdf'],
    '/api/orders/links': ['./private/workbooks/**/*.pdf'],
    '/api/orders/recover': ['./private/workbooks/**/*.pdf'],
  },
  serverExternalPackages: [
    '@prisma/client',
    '@prisma/adapter-neon',
    '@neondatabase/serverless',
  ],
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
};

export default nextConfig;
