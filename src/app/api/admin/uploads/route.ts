import fs from 'node:fs/promises';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth/admin';
import { uploadPrivatePdf } from '@/lib/storage/private-pdfs';

export async function POST(request: Request) {
  if (!await requireAdmin()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const form = await request.formData();
    const file = form.get('file');
    if (!(file instanceof File)) return NextResponse.json({ error: 'PDF file is required.' }, { status: 400 });
    if (file.type !== 'application/pdf') return NextResponse.json({ error: 'Only PDF files are accepted.' }, { status: 400 });
    if (file.size > 25 * 1024 * 1024) return NextResponse.json({ error: 'PDF must be 25 MB or smaller.' }, { status: 400 });
    if (file.size < 5) return NextResponse.json({ error: 'The uploaded file is not a valid PDF.' }, { status: 400 });

    const safeName = path.basename(file.name).replace(/[^a-zA-Z0-9._-]/g, '-');
    const uniqueName = `${Date.now()}-${safeName}`;
    const bytes = Buffer.from(await file.arrayBuffer());
    if (bytes.subarray(0, 5).toString('ascii') !== '%PDF-') {
      return NextResponse.json({ error: 'The uploaded file does not have a valid PDF header.' }, { status: 400 });
    }
    const storedInCloud = await uploadPrivatePdf(uniqueName, bytes);
    if (!storedInCloud) {
      if (process.env.NODE_ENV === 'production') {
        return NextResponse.json({ error: 'Configure Supabase private storage before uploading PDFs in production.' }, { status: 503 });
      }
      const privateDir = path.resolve(process.env.PRIVATE_WORKBOOKS_DIR || path.join(process.cwd(), 'private', 'workbooks'));
      await fs.mkdir(privateDir, { recursive: true });
      await fs.writeFile(path.join(privateDir, uniqueName), bytes, { flag: 'wx' });
    }
    return NextResponse.json({ fileKey: uniqueName, fileName: file.name, size: file.size });
  } catch (error) {
    console.error('Admin PDF upload error:', error);
    return NextResponse.json({ error: 'Unable to upload PDF.' }, { status: 500 });
  }
}
