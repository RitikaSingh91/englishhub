import assert from 'node:assert/strict';
import test from 'node:test';
import { getProductIdsCoveredByPurchase } from './pdf-mapping';

test('bundle purchase entitlements include component product IDs', () => {
  const productIds = getProductIdsCoveredByPurchase({
    id: 'bundle-id',
    productType: 'BUNDLE_PDF',
    bundleComponents: [
      { product: { id: 'basic-id' } },
      { product: { id: 'advanced-id' } },
    ],
  });

  assert.deepEqual(productIds, ['bundle-id', 'basic-id', 'advanced-id']);
});

test('single product purchase does not claim unrelated bundle components', () => {
  const productIds = getProductIdsCoveredByPurchase({
    id: 'basic-id',
    productType: 'WORKBOOK_PDF',
    bundleComponents: [{ product: { id: 'unrelated-id' } }],
  });

  assert.deepEqual(productIds, ['basic-id']);
});
