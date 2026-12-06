import 'server-only';
import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import fs from 'node:fs/promises';
import path from 'node:path';
import {
  isValidPrivatePdfKey,
  MAX_PDF_UPLOAD_BYTES,
} from '@/lib/products/learning-level';

export class WorkbookPdfNotFoundError extends Error {
  constructor() {
    super('Configured workbook PDF was not found.');
    this.name = 'WorkbookPdfNotFoundError';
  }
}

export class InvalidWorkbookPdfError extends Error {
  constructor() {
    super('Stored file is not a valid PDF.');
    this.name = 'InvalidWorkbookPdfError';
  }
}

export class WorkbookStorageConfigurationError extends Error {
  constructor() {
    super('Private workbook storage is not configured.');
    this.name = 'WorkbookStorageConfigurationError';
  }
}

type StorageDriver = 'local' | 's3';

let s3Client: S3Client | undefined;

function getStorageDriver(): StorageDriver {
  const configured = process.env.WORKBOOK_STORAGE_DRIVER?.trim().toLowerCase();
  const driver = configured || (process.env.NODE_ENV === 'production' ? 's3' : 'local');
  if (driver === 'local' || driver === 's3') return driver;
  throw new WorkbookStorageConfigurationError();
}

function getBucketName(): string {
  const bucket = process.env.WORKBOOK_STORAGE_BUCKET?.trim();
  if (!bucket) throw new WorkbookStorageConfigurationError();
  return bucket;
}

function getS3Client(): S3Client {
  if (s3Client) return s3Client;

  const region = process.env.WORKBOOK_STORAGE_REGION?.trim();
  const accessKeyId = process.env.WORKBOOK_STORAGE_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.WORKBOOK_STORAGE_SECRET_ACCESS_KEY?.trim();
  if (!region || !accessKeyId || !secretAccessKey) {
    throw new WorkbookStorageConfigurationError();
  }

  const endpoint = process.env.WORKBOOK_STORAGE_ENDPOINT?.trim();
  const forcePathStyle = process.env.WORKBOOK_STORAGE_FORCE_PATH_STYLE
    ? process.env.WORKBOOK_STORAGE_FORCE_PATH_STYLE.trim().toLowerCase() === 'true'
    : Boolean(endpoint);

  s3Client = new S3Client({
    region,
    ...(endpoint ? { endpoint } : {}),
    forcePathStyle,
    credentials: { accessKeyId, secretAccessKey },
  });
  return s3Client;
}

function getLocalPath(fileKey: string): string {
  const root = path.resolve(process.cwd(), 'private');
  const target = path.resolve(root, ...fileKey.split('/'));
  const relative = path.relative(root, target);
  if (!relative || relative.startsWith('..') || path.isAbsolute(relative)) {
    throw new Error('Workbook key is outside private storage.');
  }
  return target;
}

function verifyPdf(bytes: Uint8Array): Buffer {
  const buffer = Buffer.from(bytes);
  if (
    buffer.length < 5 ||
    buffer.length > MAX_PDF_UPLOAD_BYTES ||
    buffer.subarray(0, 5).toString('ascii') !== '%PDF-'
  ) {
    throw new InvalidWorkbookPdfError();
  }
  return buffer;
}

export async function downloadWorkbookPdf(
  fileKey: string
): Promise<Buffer> {
  if (!isValidPrivatePdfKey(fileKey)) {
    throw new Error('Workbook key is not a valid private PDF key.');
  }

  let bytes: Buffer;
  if (getStorageDriver() === 'local') {
    try {
      bytes = await fs.readFile(getLocalPath(fileKey));
    } catch (error) {
      if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
        throw new WorkbookPdfNotFoundError();
      }
      throw error;
    }
  } else {
    try {
      const response = await getS3Client().send(new GetObjectCommand({
        Bucket: getBucketName(),
        Key: fileKey,
      }));
      if (!response.Body) throw new WorkbookPdfNotFoundError();
      bytes = verifyPdf(await response.Body.transformToByteArray());
    } catch (error) {
      if (
        error instanceof WorkbookPdfNotFoundError ||
        (error instanceof Error &&
          ('name' in error && error.name === 'NoSuchKey' ||
            '$metadata' in error &&
              typeof error.$metadata === 'object' &&
              error.$metadata !== null &&
              'httpStatusCode' in error.$metadata &&
              error.$metadata.httpStatusCode === 404))
      ) {
        throw new WorkbookPdfNotFoundError();
      }
      throw error;
    }
  }

  return verifyPdf(bytes);
}

export async function saveWorkbookPdf(
  fileKey: string,
  bytes: Uint8Array
): Promise<void> {
  if (!isValidPrivatePdfKey(fileKey)) {
    throw new Error('Workbook key is not a valid private PDF key.');
  }
  const pdf = verifyPdf(bytes);

  if (getStorageDriver() === 'local') {
    const absolutePath = getLocalPath(fileKey);
    await fs.mkdir(path.dirname(absolutePath), { recursive: true });
    await fs.writeFile(absolutePath, pdf, { flag: 'wx' });
    return;
  }

  await getS3Client().send(new PutObjectCommand({
    Bucket: getBucketName(),
    Key: fileKey,
    Body: pdf,
    ContentType: 'application/pdf',
    CacheControl: 'private, no-store',
    IfNoneMatch: '*',
  }));
}

export async function deleteWorkbookPdf(fileKey: string): Promise<void> {
  if (!isValidPrivatePdfKey(fileKey)) {
    throw new Error('Workbook key is not a valid private PDF key.');
  }

  if (getStorageDriver() === 'local') {
    try {
      await fs.unlink(getLocalPath(fileKey));
    } catch (error) {
      if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
        return;
      }
      throw error;
    }
    return;
  }

  await getS3Client().send(new DeleteObjectCommand({
    Bucket: getBucketName(),
    Key: fileKey,
  }));
}
