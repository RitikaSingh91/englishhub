import { CustomersTable } from '@/components/admin/CustomersTable';

export default async function CustomersPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string }>;
}) {
  const params = await searchParams;
  return <CustomersTable key={params.search ?? ''} initialSearch={params.search ?? ''} />;
}
