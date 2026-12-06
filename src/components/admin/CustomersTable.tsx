'use client';

import { Fragment, useEffect, useState } from 'react';
import { LoadingState } from '@/components/common/LoadingState';

type Customer = {
  id: string;
  fullName: string;
  phoneNumber: string | null;
  accountStatus: string;
  createdAt: string;
  _count: { orders: number };
  orders: { totalAmount: string; orderItems: { productName: string; quantity: number }[] }[];
  digitalDownloads: { product: { productName: string }; downloadCount: number; createdAt: string }[];
};

export function CustomersTable({ initialSearch = '' }: { initialSearch?: string }) {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [query, setQuery] = useState(initialSearch);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/admin/customers', { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error('Unable to load customers.');
        return response.json();
      })
      .then((data) => setCustomers(data.users))
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : 'Unable to load customers.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  const visible = customers.filter((customer) =>
    `${customer.fullName} ${customer.phoneNumber ?? ''}`.toLowerCase().includes(query.toLowerCase()));

  return <>
    <div className="admin-page-head"><div><h1>Customers</h1><p>Customer accounts, captured purchase totals, and download activity.</p></div></div>
    <section className="admin-panel">
      <div className="admin-toolbar"><input aria-label="Search customers" placeholder="Search name or phone" value={query} onChange={(event) => setQuery(event.target.value)} /></div>
      {error ? <p className="admin-error" role="alert">{error}</p> : null}
      {loading ? <LoadingState label="Loading customers" variant="table" /> : <div className="admin-table-wrap">
        <table className="admin-table"><thead><tr><th>Customer ID</th><th>Name / phone</th><th>Purchases</th><th>Total spending</th><th>Account</th><th>Joined</th><th>History</th></tr></thead>
          <tbody>{visible.map((customer) => {
            const spend = customer.orders.reduce((sum, order) => sum + Number(order.totalAmount), 0);
            return <Fragment key={customer.id}>
              <tr>
                <td><code>{customer.id.slice(0, 8)}</code></td>
                <td><b>{customer.fullName}</b><br /><small>{customer.phoneNumber ?? 'No phone provided'}</small></td>
                <td>{customer._count.orders}</td>
                <td>₹{spend.toLocaleString('en-IN')}</td>
                <td>{customer.accountStatus}</td>
                <td>{new Date(customer.createdAt).toLocaleDateString('en-IN')}</td>
                <td><button className="admin-secondary-button" onClick={() => setExpanded(expanded === customer.id ? null : customer.id)}>{expanded === customer.id ? 'Hide' : 'View'}</button></td>
              </tr>
              {expanded === customer.id ? <tr><td colSpan={7}><div className="admin-order-detail">
                <b>Purchased PDFs</b>
                <ul>{customer.orders.flatMap((order) => order.orderItems).map((item, index) => <li key={`${item.productName}-${index}`}>{item.productName} × {item.quantity}</li>)}</ul>
                <b>Download activity</b>
                <ul>{customer.digitalDownloads.map((download, index) => <li key={`${download.product.productName}-${index}`}>{download.product.productName}: {download.downloadCount} download(s), permission created {new Date(download.createdAt).toLocaleDateString('en-IN')}</li>)}</ul>
              </div></td></tr> : null}
            </Fragment>;
          })}</tbody>
        </table>
        {visible.length === 0 && !error ? <p className="admin-empty">No customers match your search.</p> : null}
      </div>}
    </section>
  </>;
}
