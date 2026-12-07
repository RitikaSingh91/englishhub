import assert from 'node:assert/strict';
import test from 'node:test';
import { AdminRole, ProductStatus } from '@prisma/client';
import {
  areBundleComponentsPublished,
  canManageProductLifecycle,
  transitionProductStatus,
} from './lifecycle';

test('publish and unpublish move between draft and published', () => {
  assert.deepEqual(
    transitionProductStatus(
      { status: ProductStatus.DRAFT, archivedFromStatus: null },
      'publish'
    ),
    { status: ProductStatus.PUBLISHED, archivedFromStatus: null }
  );
  assert.deepEqual(
    transitionProductStatus(
      { status: ProductStatus.PUBLISHED, archivedFromStatus: null },
      'unpublish'
    ),
    { status: ProductStatus.DRAFT, archivedFromStatus: null }
  );
});

test('archive and restore preserve the prior publication state', () => {
  for (const previousStatus of [
    ProductStatus.DRAFT,
    ProductStatus.PUBLISHED,
  ]) {
    const archived = transitionProductStatus(
      { status: previousStatus, archivedFromStatus: null },
      'archive'
    );
    assert.deepEqual(archived, {
      status: ProductStatus.ARCHIVED,
      archivedFromStatus: previousStatus,
    });
    assert.ok(archived);
    assert.deepEqual(
      transitionProductStatus(archived, 'restore'),
      { status: previousStatus, archivedFromStatus: null }
    );
  }
});

test('invalid lifecycle transitions are rejected', () => {
  assert.equal(
    transitionProductStatus(
      { status: ProductStatus.DRAFT, archivedFromStatus: null },
      'restore'
    ),
    null
  );
});

test('publishing an archived product makes it live', () => {
  assert.deepEqual(
    transitionProductStatus(
      {
        status: ProductStatus.ARCHIVED,
        archivedFromStatus: ProductStatus.DRAFT,
      },
      'publish'
    ),
    { status: ProductStatus.PUBLISHED, archivedFromStatus: null }
  );
});

test('only store managers and super admins can manage product lifecycle', () => {
  assert.equal(canManageProductLifecycle(AdminRole.SUPER_ADMIN), true);
  assert.equal(canManageProductLifecycle(AdminRole.STORE_MANAGER), true);
  assert.equal(canManageProductLifecycle(AdminRole.SUPPORT_AGENT), false);
});

test('a bundle is purchasable only when every component is published', () => {
  assert.equal(areBundleComponentsPublished([]), false);
  assert.equal(
    areBundleComponentsPublished([ProductStatus.PUBLISHED]),
    true
  );
  assert.equal(
    areBundleComponentsPublished([
      ProductStatus.PUBLISHED,
      ProductStatus.ARCHIVED,
    ]),
    false
  );
});
