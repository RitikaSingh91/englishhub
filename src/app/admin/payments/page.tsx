'use client';

import { useEffect, useState } from 'react';

type Payment = {
  id: string;
  gatewayPaymentId: string | null;
  gatewayOrderId: string;
  amount: string;
  currency: string;
  paymentMethod: string | null;
  paymentStatus: string;
  paidAt: string | null;
  order: { orderNumber: string; customerName: string; customerEmail: string };
};

export default function PaymentsPage() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [error, setError] = useState('');
  useEffect(() => {
    fetch('/api/admin/payments')
      .then(async (response) => {
        if (!response.ok) throw new Error('Unable to load payment history.');
        return response.json();
      })
      .then((data) => setPayments(data.payments))
      .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : 'Unable to load payment history.'));
  }, []);

  return <>
    <div className="admin-page-head"><div><h1>Payments</h1><p>Payment attempts and captured Razorpay transactions.</p></div></div>
    {error ? <p className="admin-error" role="alert">{error}</p> : null}
    <section className="admin-panel"><div className="admin-table-wrap">
      <table className="admin-table"><thead><tr><th>Payment ID</th><th>Order</th><th>Customer</th><th>Customer email</th><th>Amount</th><th>Method</th><th>Status</th><th>Payment date</th></tr></thead>
        <tbody>{payments.map((payment) => <tr key={payment.id}>
          <td>{payment.gatewayPaymentId ?? 'Pending'}</td>
          <td>{payment.order.orderNumber}</td>
          <td>{payment.order.customerName || 'Guest customer'}</td>
          <td>{payment.order.customerEmail}</td>
          <td>{payment.currency} {Number(payment.amount).toLocaleString('en-IN')}</td>
          <td>{payment.paymentMethod ?? '—'}</td>
          <td><span className={`admin-status ${payment.paymentStatus === 'CAPTURED' ? '' : 'draft'}`}>{payment.paymentStatus}</span></td>
          <td>{payment.paidAt ? new Date(payment.paidAt).toLocaleString('en-IN') : '—'}</td>
        </tr>)}</tbody>
      </table>
      {payments.length === 0 && !error ? <p className="admin-empty">No payment records yet.</p> : null}
    </div></section>
  </>;
}
