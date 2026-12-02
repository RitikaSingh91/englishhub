'use client';

import { useRouter } from 'next/navigation';
import { ProductEditor } from '@/components/admin/ProductEditor';

export default function NewProductPage() {
  const router = useRouter();
  return <>
    <div className="admin-page-head"><div><p className="admin-eyebrow">EnglishHub product library</p><h1>Upload New PDF</h1><p>Add a workbook for learners or save it as a draft.</p></div></div>
    <ProductEditor product={null} onCancel={() => router.push('/admin/products')} onSaved={(message) => router.push(`/admin/products?success=${message.includes('published') ? 'published' : 'draft'}`)} />
  </>;
}
