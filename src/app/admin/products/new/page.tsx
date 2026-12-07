import { ProductEditor } from '@/components/admin/ProductEditor';
import { requireAdmin } from '@/lib/auth/admin';
import { canManageProductLifecycle } from '@/lib/products/lifecycle';

export default async function NewProductPage() {
  const admin = await requireAdmin();
  return <>
    <div className="admin-page-head"><div><p className="admin-eyebrow">EnglishHub product library</p><h1>Upload New PDF</h1><p>Add a workbook for learners or save it as a draft.</p></div></div>
    <ProductEditor product={null} canPublish={Boolean(admin && canManageProductLifecycle(admin.role))} />
  </>;
}
