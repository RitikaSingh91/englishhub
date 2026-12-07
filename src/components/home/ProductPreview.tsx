import { connection } from 'next/server';
import { getPublishedProducts } from '@/lib/products/catalog';
import { ProductPreviewClient } from './ProductPreviewClient';

export async function ProductPreview() {
  await connection();
  const products = await getPublishedProducts();

  return <ProductPreviewClient products={products} />;
}
