import { ProductLibrary } from '@/components/admin/ProductLibrary';

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; new?: string; success?: string }>;
}) {
  const params = await searchParams;
  const initialMessage = params.success === 'published'
    ? 'PDF published successfully.'
    : params.success === 'draft'
      ? 'PDF saved as a draft.'
      : '';
  return <ProductLibrary key={`${params.search ?? ''}-${params.new ?? ''}-${params.success ?? ''}`} initialSearch={params.search ?? ''} initialNew={params.new === '1'} initialMessage={initialMessage} />;
}
