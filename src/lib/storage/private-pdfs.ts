import 'server-only';
import fs from 'node:fs/promises';
import path from 'node:path';

export class PrivatePdfNotFoundError extends Error {
  constructor() {
    super('PDF file was not found in private storage.');
    this.name = 'PrivatePdfNotFoundError';
  }
}

function getSupabaseConfig() {
  const url = process.env.SUPABASE_URL?.replace(/\/+$/, '');
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const bucket = process.env.SUPABASE_STORAGE_BUCKET || 'workbooks';
  if (!url && !serviceKey) return null;
  if (!url || !serviceKey) throw new Error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must both be configured.');
  return { url, serviceKey, bucket };
}

function encodeObjectPath(key: string) {
  return key.split('/').map(encodeURIComponent).join('/');
}

function getLocalPrivatePdfPath(key: string) {
  const privateDir = path.resolve(
    /*turbopackIgnore: true*/
    process.env.PRIVATE_WORKBOOKS_DIR || path.join(process.cwd(), 'private', 'workbooks')
  );
  const filePath = path.resolve(privateDir, ...key.split('/'));
  const relativePath = path.relative(privateDir, filePath);
  if (
    !relativePath ||
    relativePath === '..' ||
    relativePath.startsWith(`..${path.sep}`) ||
    path.isAbsolute(relativePath)
  ) {
    throw new Error('Invalid private PDF storage key.');
  }
  return filePath;
}

async function downloadLocalPrivatePdf(key: string) {
  try {
    return await fs.readFile(getLocalPrivatePdfPath(key));
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
      throw new PrivatePdfNotFoundError();
    }
    throw error;
  }
}

export async function uploadPrivatePdf(key: string, bytes: Uint8Array) {
  const config = getSupabaseConfig();
  if (!config) return false;

  const response = await fetch(`${config.url}/storage/v1/object/${encodeURIComponent(config.bucket)}/${encodeObjectPath(key)}`, {
    method: 'POST',
    headers: {
      apikey: config.serviceKey,
      Authorization: `Bearer ${config.serviceKey}`,
      'Content-Type': 'application/pdf',
      'x-upsert': 'false',
    },
    body: new Uint8Array(bytes),
    cache: 'no-store',
  });
  if (!response.ok) {
    const body = await response.text();
    console.error('Private PDF storage upload failed:', response.status, body.slice(0, 500));
    throw new Error('Private PDF storage rejected the upload.');
  }
  return true;
}

export async function downloadPrivatePdf(key: string) {
  const config = getSupabaseConfig();
  if (config) {
    const response = await fetch(`${config.url}/storage/v1/object/authenticated/${encodeURIComponent(config.bucket)}/${encodeObjectPath(key)}`, {
      headers: {
        apikey: config.serviceKey,
        Authorization: `Bearer ${config.serviceKey}`,
      },
      cache: 'no-store',
    });
    if (response.status !== 404 && !response.ok) {
      console.error('Private PDF storage download failed:', response.status);
      throw new Error('Private PDF storage could not deliver the file.');
    }
    if (response.ok) return Buffer.from(await response.arrayBuffer());
  }

  return downloadLocalPrivatePdf(key);
}
