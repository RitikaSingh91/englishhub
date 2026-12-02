import { OrdersTable } from '@/components/admin/OrdersTable';

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; status?: string }>;
}) {
  const params = await searchParams;
  return <OrdersTable key={`${params.search ?? ''}-${params.status ?? ''}`} initialSearch={params.search ?? ''} initialStatus={params.status === 'PENDING' ? 'PENDING' : ''} />;
}
