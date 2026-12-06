export interface ProductPdfSource {
  id: string;
  productName: string;
  slug: string;
  productType: string;
  pdfFileKey: string;
  bundleComponents?: {
    product: {
      id: string;
      productName: string;
      slug: string;
      pdfFileKey: string;
    };
  }[];
}

export interface ProductPdfMapping {
  productId: string;
  filePath: string;
  label: string;
}

export function getProductIdsCoveredByPurchase(
  product: {
    id: string;
    productType: string;
    bundleComponents?: { product: { id: string } }[];
  }
): string[] {
  const componentIds = product.productType === 'BUNDLE_PDF'
    ? product.bundleComponents?.map(({ product: component }) => component.id) ?? []
    : [];
  return Array.from(new Set([product.id, ...componentIds]));
}

export function getProductPdfMappings(
  product: ProductPdfSource
): ProductPdfMapping[] {
  const bundleComponents = product.bundleComponents ?? [];

  if (product.productType === 'BUNDLE_PDF') {
    if (!bundleComponents.length) {
      throw new Error(`Bundle ${product.slug} has no configured component workbooks.`);
    }
    return bundleComponents.map(({ product: component }) => ({
      productId: product.id,
      filePath: component.pdfFileKey,
      label: component.productName,
    }));
  }

  return [
    {
      productId: product.id,
      filePath: product.pdfFileKey,
      label: product.productName,
    },
  ];
}
