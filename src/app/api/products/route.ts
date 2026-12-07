import { NextResponse } from 'next/server';
import { connection } from 'next/server';
import { getPublishedProducts } from '@/lib/products/catalog';

export async function GET() {
  await connection();

  try {
    const products = await getPublishedProducts();
    return NextResponse.json(
      { products },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    console.error('Public product catalog error:', error);
    return NextResponse.json(
      { error: 'Unable to load current workbook prices.' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
