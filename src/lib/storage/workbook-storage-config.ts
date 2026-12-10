const S3_STORAGE_ENVIRONMENT_VARIABLES = [
  'WORKBOOK_STORAGE_BUCKET',
  'WORKBOOK_STORAGE_REGION',
  'WORKBOOK_STORAGE_ACCESS_KEY_ID',
  'WORKBOOK_STORAGE_SECRET_ACCESS_KEY',
] as const;

export function getWorkbookStorageConfigurationIssues(
  environment: NodeJS.ProcessEnv = process.env
): string[] {
  const configured = environment.WORKBOOK_STORAGE_DRIVER?.trim().toLowerCase();
  const driver = configured || (environment.NODE_ENV === 'production' ? 's3' : 'local');

  if (driver !== 'local' && driver !== 's3') {
    return ['WORKBOOK_STORAGE_DRIVER (set to "local" or "s3")'];
  }
  if (driver === 'local') {
    return environment.NODE_ENV === 'production'
      ? ['WORKBOOK_STORAGE_DRIVER=s3 (local storage is not durable in production)']
      : [];
  }

  return [
    ...(!configured && environment.NODE_ENV === 'production'
      ? ['WORKBOOK_STORAGE_DRIVER=s3']
      : []),
    ...S3_STORAGE_ENVIRONMENT_VARIABLES.filter(
      (name) => !environment[name]?.trim()
    ),
  ];
}
