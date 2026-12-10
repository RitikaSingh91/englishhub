import { NextResponse } from 'next/server';
import { getPrisma } from '@/lib/db/prisma';

export async function GET() {
  try {
    const result = await getPrisma().$queryRaw<{ ok: number }[]>`SELECT 1 AS ok`;
    if (result[0]?.ok !== 1) {
      throw new Error('Database health query returned an unexpected result.');
    }

    return NextResponse.json(
      { status: 'ok' },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    const errorCode =
      error && typeof error === 'object' && 'code' in error &&
      typeof error.code === 'string'
        ? error.code
        : undefined;
    console.error('Database health check failed:', {
      errorType: error instanceof Error ? error.name : 'UnknownDatabaseError',
      ...(errorCode ? { errorCode } : {}),
    });

    return NextResponse.json(
      { status: 'unavailable' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
