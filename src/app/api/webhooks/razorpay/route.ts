import { NextResponse } from 'next/server';

export async function POST() {
  return NextResponse.json(
    { error: 'Razorpay webhooks are disabled. Use the verified checkout callback.' },
    { status: 410 }
  );
}
