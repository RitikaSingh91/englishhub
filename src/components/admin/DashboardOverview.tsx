'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { LoadingState } from '@/components/common/LoadingState';

type DashboardData = {
  metrics: {
    revenue: number;
    orders: number;
    customers: number;
    activeProducts: number;
  };
  recentOrders: {
    id: string;
    orderNumber: string;
    customerName: string;
    customerEmail: string;
    totalAmount: string;
    createdAt: string;
    orderItems: { productName: string; quantity: number }[];
  }[];
  recentProducts: {
    id: string;
    productName: string;
    slug: string;
    category: string;
    price: string;
    status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
    createdAt: string;
  }[];
};

const currency = (amount: number) => `₹${amount.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

export function DashboardOverview() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch('/api/admin/overview?range=30d')
      .then(async (response) => {
        if (!response.ok) throw new Error('Unable to load dashboard data.');
        return response.json();
      })
      .then((result) => {
        if (active) {
          setData(result);
          setError('');
          setLoading(false);
        }
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(cause instanceof Error ? cause.message : 'Unable to load dashboard data.');
          setLoading(false);
        }
      });
    return () => { active = false; };
  }, []);

  const cards = data ? [
    { label: 'Published PDFs', value: data.metrics.activeProducts, icon: 'PDF', tone: 'rose' },
    { label: 'Total Sales', value: data.metrics.orders, icon: '↗', tone: 'blue' },
    { label: 'Total Revenue', value: currency(data.metrics.revenue), icon: '₹', tone: 'gold' },
    { label: 'Total Customers', value: data.metrics.customers, icon: '♡', tone: 'green' },
  ] : [];

  return <>
    <div className="admin-page-head">
      <div>
        <p className="admin-eyebrow">Ritirora · EnglishHub</p>
        <h1>Dashboard</h1>
        <p>A quick look at your English-learning store.</p>
      </div>
      <Link className="admin-primary admin-upload-cta" href="/admin/products/new">
        <span aria-hidden="true">＋</span> Upload New PDF
      </Link>
    </div>

    {error ? <p className="admin-error" role="alert">{error}</p> : null}
    {loading ? <LoadingState label="Loading your store overview" variant="metrics" /> : null}

    {data ? <>
      <section className="admin-grid admin-overview-grid" aria-label="Business summary">
        {cards.map(({ label, value, icon, tone }) => <article className="admin-card admin-metric-card" key={label}>
          <span className={`admin-metric-icon ${tone}`} aria-hidden="true">{icon}</span>
          <div><small>{label}</small><strong>{value}</strong></div>
        </article>)}
      </section>

      <div className="admin-overview-columns">
        <section className="admin-panel">
          <div className="admin-panel-heading">
            <div><h2>Recent sales</h2><p>Your latest completed purchases</p></div>
            <Link href="/admin/analytics" className="admin-text-link">View analytics <span aria-hidden="true">→</span></Link>
          </div>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>Product</th><th>Customer</th><th>Amount</th><th>Date</th></tr></thead>
              <tbody>{data.recentOrders.map((order) => <tr key={order.id}>
                <td>{order.orderItems.map((item) => `${item.productName}${item.quantity > 1 ? ` × ${item.quantity}` : ''}`).join(', ') || 'PDF purchase'}</td>
                <td>{order.customerName || 'Guest customer'}<br /><small>{order.customerEmail}</small></td>
                <td>{currency(Number(order.totalAmount))}</td>
                <td>{new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</td>
              </tr>)}</tbody>
            </table>
            {data.recentOrders.length === 0 ? <p className="admin-empty">Your completed sales will appear here.</p> : null}
          </div>
        </section>

        <section className="admin-panel">
          <div className="admin-panel-heading">
            <div><h2>Recently added</h2><p>Your latest PDF workbooks</p></div>
            <Link href="/admin/products" className="admin-text-link">My PDFs <span aria-hidden="true">→</span></Link>
          </div>
          <div className="admin-recent-products">
            {data.recentProducts.map((product) => <article className="admin-recent-product" key={product.id}>
              <span className="admin-recent-pdf-icon" aria-hidden="true">PDF</span>
              <div className="admin-recent-product-info">
                <strong>{product.productName}</strong>
                <small>{product.category} · ₹{Number(product.price).toLocaleString('en-IN')}</small>
              </div>
              <span className={`admin-status ${product.status.toLowerCase()}`}>{product.status === 'PUBLISHED' ? 'Published' : product.status === 'ARCHIVED' ? 'Archived' : 'Draft'}</span>
            </article>)}
            {data.recentProducts.length === 0 ? <p className="admin-empty">Upload your first PDF to get started.</p> : null}
          </div>
        </section>
      </div>
    </> : null}
  </>;
}
