'use client';

import { FormEvent, Fragment, useCallback, useEffect, useState } from 'react';
import { LoadingState } from '@/components/common/LoadingState';

type Order = {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string | null;
  totalAmount: string;
  orderStatus: string;
  paymentStatus: string;
  createdAt: string;
  orderItems: { productName: string; quantity: number; totalPrice: string }[];
  payments: { gatewayPaymentId: string | null; gatewayOrderId: string; paymentMethod: string | null; paymentStatus: string; amount: string; paidAt: string | null }[];
};

export function OrdersTable({ initialSearch = '', initialStatus = '' }: { initialSearch?: string; initialStatus?: string }) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [search, setSearch] = useState(initialSearch);
  const [paymentStatus, setPaymentStatus] = useState(initialStatus);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [selected, setSelected] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const query = new URLSearchParams();
    if (search) query.set('search', search);
    if (paymentStatus) query.set('paymentStatus', paymentStatus);
    if (from) query.set('from', from);
    if (to) query.set('to', to);
    try {
      const response = await fetch(`/api/admin/orders?${query}`);
      if (!response.ok) throw new Error('Unable to load orders.');
      setOrders((await response.json()).orders);
      setError('');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to load orders.');
    } finally {
      setLoading(false);
    }
  }, [from, paymentStatus, search, to]);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const query = new URLSearchParams();
    if (initialSearch) query.set('search', initialSearch);
    if (initialStatus) query.set('paymentStatus', initialStatus);
    fetch(`/api/admin/orders?${query}`, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error('Unable to load orders.');
        return response.json();
      })
      .then((data) => { if (active) setOrders(data.orders); })
      .catch((cause: unknown) => { if (active && !controller.signal.aborted) setError(cause instanceof Error ? cause.message : 'Unable to load orders.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; controller.abort(); };
  }, [initialSearch, initialStatus]);

  function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void load();
  }

  return <>
    <div className="admin-page-head"><div><h1>Orders</h1><p>Search orders and inspect purchase and Razorpay payment details.</p></div></div>
    <section className="admin-panel">
      <form className="admin-toolbar" onSubmit={applyFilters}>
        <input aria-label="Search order or customer" placeholder="Order ID or customer name" value={search} onChange={(event) => setSearch(event.target.value)} />
        <select aria-label="Filter payment status" value={paymentStatus} onChange={(event) => setPaymentStatus(event.target.value)}>
          <option value="">All payment states</option>{['PENDING', 'AUTHORIZED', 'CAPTURED', 'FAILED', 'REFUNDED'].map((status) => <option key={status}>{status}</option>)}
        </select>
        <input aria-label="From date" type="date" value={from} onChange={(event) => setFrom(event.target.value)} />
        <input aria-label="To date" type="date" value={to} onChange={(event) => setTo(event.target.value)} />
        <button className="admin-primary" type="submit" disabled={loading}>{loading ? 'Loading…' : 'Filter'}</button>
      </form>
      {error ? <p className="admin-error" role="alert">{error}</p> : null}
      {loading ? <LoadingState label="Loading orders" variant="table" /> : <>
      <div className="admin-table-wrap">
        <table className="admin-table"><thead><tr><th>Order ID</th><th>Customer</th><th>Products</th><th>Amount</th><th>Payment</th><th>Razorpay transaction</th><th>Date</th><th>Details</th></tr></thead>
          <tbody>{orders.map((order) => <Fragment key={order.id}>
            <tr>
              <td><b>{order.orderNumber}</b></td>
              <td>{order.customerName || 'Guest customer'}<br /><small>{order.customerEmail}</small>{order.customerPhone ? <><br /><small>{order.customerPhone}</small></> : null}</td>
              <td>{order.orderItems.map((item) => `${item.productName} × ${item.quantity}`).join(', ') || '—'}</td>
              <td>₹{Number(order.totalAmount).toLocaleString('en-IN')}</td>
              <td><span className={`admin-status ${order.paymentStatus === 'CAPTURED' ? '' : 'draft'}`}>{order.paymentStatus}</span><br /><small>{order.orderStatus}</small></td>
              <td>{order.payments.map((payment) => payment.gatewayPaymentId ?? payment.gatewayOrderId).join(', ') || '—'}</td>
              <td>{new Date(order.createdAt).toLocaleDateString('en-IN')}</td>
              <td><button className="admin-secondary-button" onClick={() => setSelected(selected === order.id ? null : order.id)}>{selected === order.id ? 'Hide' : 'View'}</button></td>
            </tr>
            {selected === order.id ? <tr><td colSpan={8}><div className="admin-order-detail"><b>Payment history</b><ul>{order.payments.map((payment, i) => <li key={`${payment.gatewayOrderId}-${i}`}>{payment.paymentStatus}: {payment.gatewayPaymentId ?? payment.gatewayOrderId} · {payment.paymentMethod ?? 'method not supplied'} · {payment.paidAt ? new Date(payment.paidAt).toLocaleString('en-IN') : 'not paid'}</li>)}</ul>{order.customerPhone ? <p>Phone: {order.customerPhone}</p> : null}</div></td></tr> : null}
          </Fragment>)}</tbody>
        </table>
        {orders.length === 0 && !error ? <p className="admin-empty">No orders match these filters.</p> : null}
      </div>
      </>}
    </section>
  </>;
}
