import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getLearningLevelFolder,
  getLearningLevelGroup,
  isUploadedPrivatePdfKeyForLevel,
  isValidPrivatePdfKey,
  normalizeLearningLevel,
} from './learning-level';

test('learning levels map only to their corresponding private folders', () => {
  assert.equal(getLearningLevelFolder('BASIC'), 'basic');
  assert.equal(getLearningLevelFolder('INTERMEDIATE'), 'intermediate');
  assert.equal(getLearningLevelFolder('ADVANCED'), 'advanced');
  assert.equal(getLearningLevelFolder('ALL_LEVELS'), undefined);
});

test('uploaded PDF keys require a UUID filename in the selected level folder', () => {
  const fileKey = 'workbooks/pdf/intermediate/123e4567-e89b-12d3-a456-426614174000-practice.pdf';

  assert.equal(isValidPrivatePdfKey(fileKey), true);
  assert.equal(isUploadedPrivatePdfKeyForLevel(fileKey, 'INTERMEDIATE'), true);
  assert.equal(isUploadedPrivatePdfKeyForLevel(fileKey, 'BASIC'), false);
  assert.equal(isValidPrivatePdfKey('workbooks/pdf/intermediate/../basic/file.pdf'), false);
  assert.equal(isValidPrivatePdfKey('/private/workbooks/pdf/intermediate/file.pdf'), false);
  assert.equal(isUploadedPrivatePdfKeyForLevel('workbooks/pdf/intermediate/file.pdf', 'INTERMEDIATE'), false);
  assert.equal(isValidPrivatePdfKey('/pdf/intermediate/public.pdf'), false);
});

test('legacy learning levels normalize without changing their public grouping', () => {
  assert.equal(normalizeLearningLevel('BASIC_TO_INTERMEDIATE'), 'BASIC');
  assert.equal(normalizeLearningLevel('INTERMEDIATE_TO_ADVANCED'), 'ADVANCED');
  assert.equal(getLearningLevelGroup('INTERMEDIATE_TO_ADVANCED'), 'Advanced');
  assert.equal(getLearningLevelGroup('ALL_LEVELS'), 'All Levels');
});
