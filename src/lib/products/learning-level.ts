export const PUBLISHABLE_LEARNING_LEVELS = [
  { value: 'BASIC', label: 'Basic', folder: 'basic' },
  { value: 'INTERMEDIATE', label: 'Intermediate', folder: 'intermediate' },
  { value: 'ADVANCED', label: 'Advanced', folder: 'advanced' },
] as const;

export type PublishableLearningLevel =
  (typeof PUBLISHABLE_LEARNING_LEVELS)[number]['value'];

export type LearningLevelGroup = 'Basic' | 'Intermediate' | 'Advanced' | 'All Levels';

export const MAX_PDF_UPLOAD_BYTES = 25 * 1024 * 1024;
const PRIVATE_PDF_KEY_PATTERN =
  /^workbooks\/pdf\/(basic|intermediate|advanced)\/([a-zA-Z0-9._-]+\.pdf)$/;

export function getLearningLevelFolder(level: unknown): string | undefined {
  return PUBLISHABLE_LEARNING_LEVELS.find((item) => item.value === level)?.folder;
}

export function normalizeLearningLevel(level: string): string | undefined {
  if (PUBLISHABLE_LEARNING_LEVELS.some((item) => item.value === level)) {
    return level;
  }
  if (level === 'BASIC_TO_INTERMEDIATE') return 'BASIC';
  if (level === 'INTERMEDIATE_TO_ADVANCED') return 'ADVANCED';
  if (level === 'ALL_LEVELS') return 'ALL_LEVELS';
  return undefined;
}

export function getLearningLevelGroup(level: string): LearningLevelGroup {
  if (level === 'ALL_LEVELS' || level.startsWith('All Levels')) return 'All Levels';
  if (level === 'INTERMEDIATE' || level === 'Intermediate') return 'Intermediate';
  if (
    level === 'ADVANCED' ||
    level === 'INTERMEDIATE_TO_ADVANCED' ||
    level === 'Intermediate to Advanced' ||
    level === 'Advanced'
  ) {
    return 'Advanced';
  }
  return 'Basic';
}

export function isValidPrivatePdfKey(fileKey: string): boolean {
  return fileKey.length <= 255 && PRIVATE_PDF_KEY_PATTERN.test(fileKey);
}

export function isPrivatePdfKeyForLevel(
  fileKey: string,
  level: unknown
): boolean {
  const folder = getLearningLevelFolder(level);
  return Boolean(
    folder &&
      isValidPrivatePdfKey(fileKey) &&
      fileKey.startsWith(`workbooks/pdf/${folder}/`)
  );
}

export function isUploadedPrivatePdfKeyForLevel(
  fileKey: string,
  level: unknown
): boolean {
  if (!isPrivatePdfKeyForLevel(fileKey, level)) return false;

  const folder = getLearningLevelFolder(level);
  if (!folder) return false;
  const prefix = `workbooks/pdf/${folder}/`;
  const filename = fileKey.slice(prefix.length);
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}-[a-zA-Z0-9._-]+\.pdf$/i.test(
    filename
  );
}

export function isManagedUploadedPrivatePdfKey(fileKey: string): boolean {
  return PUBLISHABLE_LEARNING_LEVELS.some(({ value }) =>
    isUploadedPrivatePdfKeyForLevel(fileKey, value)
  );
}
