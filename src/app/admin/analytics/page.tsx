'use client';

import { useEffect, useState } from 'react';
import { LoadingState } from '@/components/common/LoadingState';

type SalesRecord = {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  totalAmount: string;
  createdAt: string;
  orderItems: { productName: string; quantity: number }[];
};

type AnalyticsData = {
  metrics: {
    revenueInRange: number;
    successfulPayments: number;
    customersInRange: number;
    todaySales: number;
    ordersInRange: number;
  };
  series: { label: string; revenue: number; orders: number }[];
  salesRecords: SalesRecord[];
};

const periods = [['today', 'Today'], ['7d', 'Last 7 days'], ['30d', 'Last 30 days'], ['all', 'All time']];
const currency = (amount: number) => `₹${amount.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

export default function AnalyticsPage() {
  const [range, setRange] = useState('30d');
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    fetch(`/api/admin/overview?range=${range}`, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error('Unable to load sales analytics.');
        return response.json();
      })
      .then((result) => {
        if (active) {
          setData(result);
          setError('');
        }
      })
      .catch((cause: unknown) => {
        if (active && !controller.signal.aborted) setError(cause instanceof Error ? cause.message : 'Unable to load sales analytics.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; controller.abort(); };
  }, [range]);

  const metrics = data?.metrics;
  const bars = data?.series ?? [];
  const max = Math.max(...bars.map((item) => item.revenue), 1);
  const width = Math.max(360, bars.length * 44);

  return <>
    <div className="admin-page-head">
      <div><p className="admin-eyebrow">Your store performance</p><h1>Sales Analytics</h1><p>Track completed sales and revenue from your PDFs.</p></div>
      <label className="admin-range-label">Date range
        <select value={range} onChange={(event) => { setLoading(true); setError(''); setRange(event.target.value); }}>{periods.map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select>
      </label>
    </div>
    {error ? <p className="admin-error" role="alert">{error}</p> : null}
    {loading ? <LoadingState label="Loading sales analytics" variant="metrics" /> : null}
    {metrics ? <>
      <section className="admin-grid admin-overview-grid" aria-label="Sales summary">
        <article className="admin-card admin-metric-card"><span className="admin-metric-icon blue" aria-hidden="true">↗</span><div><small>Total Sales</small><strong>{metrics.ordersInRange}</strong></div></article>
        <article className="admin-card admin-metric-card"><span className="admin-metric-icon gold" aria-hidden="true">₹</span><div><small>Total Revenue</small><strong>{currency(metrics.revenueInRange)}</strong></div></article>
        <article className="admin-card admin-metric-card"><span className="admin-metric-icon green" aria-hidden="true">♡</span><div><small>Total Customers</small><strong>{metrics.customersInRange}</strong></div></article>
        <article className="admin-card admin-metric-card"><span className="admin-metric-icon rose" aria-hidden="true">◷</span><div><small>Today&apos;s Sales</small><strong>{metrics.todaySales}</strong></div></article>
      </section>

      <section className="admin-panel">
        <div className="admin-panel-heading"><div><h2>Revenue over time</h2><p>Only completed purchases are included.</p></div></div>
        {bars.length ? <div className="admin-chart-scroll"><svg className="admin-sales-chart" viewBox={`0 0 ${width} 190`} role="img" aria-label="Revenue per day or month">
          {[0, 1, 2, 3].map((line) => <line key={line} x1="0" x2={width} y1={18 + line * 42} y2={18 + line * 42} stroke="#eee5df" />)}
          {bars.map((point, index) => {
            const height = point.revenue / max * 120;
            return <g key={`${point.label}-${index}`}><rect x={index * 44 + 12} y={150 - height} width="20" height={Math.max(height, 2)} rx="5" fill="#762c3d"><title>{`${point.label}: ${currency(point.revenue)} (${point.orders} sales)`}</title></rect><text x={index * 44 + 22} y="174" textAnchor="middle">{point.label}</text></g>;
          })}
        </svg></div> : <p className="admin-empty">No completed sales in this period yet.</p>}
      </section>

      <section className="admin-panel">
        <div className="admin-panel-heading"><div><h2>Sales records</h2><p>Completed purchases in the selected date range.</p></div></div>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>Product</th><th>Customer</th><th>Amount</th><th>Payment</th><th>Date</th></tr></thead>
            <tbody>{data.salesRecords.map((sale) => <tr key={sale.id}>
              <td>{sale.orderItems.map((item) => `${item.productName}${item.quantity > 1 ? ` × ${item.quantity}` : ''}`).join(', ') || 'PDF purchase'}</td>
              <td>{sale.customerName || 'Guest customer'}<br /><small>{sale.customerEmail}</small></td>
              <td>{currency(Number(sale.totalAmount))}</td>
              <td><span className="admin-status">Completed</span></td>
              <td>{new Date(sale.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</td>
            </tr>)}</tbody>
          </table>
          {!data.salesRecords.length ? <p className="admin-empty">No sales recorded in this period.</p> : null}
        </div>
      </section>
      <p className="admin-note">Sales records show the latest 100 completed purchases in the selected date range.</p>
    </> : null}
  </>;
}
