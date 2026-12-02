import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';
import { AdminNavbar } from '@/components/admin/AdminNavbar';
import { requireAdmin } from '@/lib/auth/admin';
import './admin.css';
import './admin-layout.css';

export const instant = false;

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const admin = await requireAdmin();
  if (!admin) redirect('/admin/login');

  return (
    <div className="admin-shell">
      <AdminNavbar adminName={admin.name} />
      <main className="admin-main">{children}</main>
    </div>
  );
}
