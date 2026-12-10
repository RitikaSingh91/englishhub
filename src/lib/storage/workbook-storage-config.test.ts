import assert from 'node:assert/strict';
import test from 'node:test';
import { getWorkbookStorageConfigurationIssues } from './workbook-storage-config';

test('production reports the exact missing private S3 settings', () => {
  assert.deepEqual(
    getWorkbookStorageConfigurationIssues({ NODE_ENV: 'production' }),
    [
      'WORKBOOK_STORAGE_DRIVER=s3',
      'WORKBOOK_STORAGE_BUCKET',
      'WORKBOOK_STORAGE_REGION',
      'WORKBOOK_STORAGE_ACCESS_KEY_ID',
      'WORKBOOK_STORAGE_SECRET_ACCESS_KEY',
    ]
  );
});

test('production refuses local storage because it is not durable', () => {
  assert.deepEqual(
    getWorkbookStorageConfigurationIssues({
      NODE_ENV: 'production',
      WORKBOOK_STORAGE_DRIVER: 'local',
    }),
    ['WORKBOOK_STORAGE_DRIVER=s3 (local storage is not durable in production)']
  );
});

test('development keeps the private local storage default', () => {
  assert.deepEqual(
    getWorkbookStorageConfigurationIssues({ NODE_ENV: 'development' }),
    []
  );
});

test('configured private S3 storage has no configuration issues', () => {
  assert.deepEqual(
    getWorkbookStorageConfigurationIssues({
      NODE_ENV: 'production',
      WORKBOOK_STORAGE_DRIVER: 's3',
      WORKBOOK_STORAGE_BUCKET: 'private-bucket',
      WORKBOOK_STORAGE_REGION: 'region',
      WORKBOOK_STORAGE_ACCESS_KEY_ID: 'access-key',
      WORKBOOK_STORAGE_SECRET_ACCESS_KEY: 'secret-key',
    }),
    []
  );
});

test('invalid storage drivers are reported without exposing values', () => {
  assert.deepEqual(
    getWorkbookStorageConfigurationIssues({
      NODE_ENV: 'production',
      WORKBOOK_STORAGE_DRIVER: 'invalid-private-value',
    }),
    ['WORKBOOK_STORAGE_DRIVER (set to "local" or "s3")']
  );
});
