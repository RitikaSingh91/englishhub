'use client';

import { FormEvent, useEffect, useState } from 'react';
import { LoadingState } from '@/components/common/LoadingState';

type Coupon = { id: string; couponCode: string; discountType: string; discountValue: string; isActive: boolean; usedCount: number; expiresAt: string | null };

export default function CouponsPage() {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [updatingCouponId, setUpdatingCouponId] = useState<string | null>(null);

  async function load() {
    const response = await fetch('/api/admin/coupons');
    if (!response.ok) { setError('Unable to load coupons.'); return; }
    setCoupons((await response.json()).coupons);
    setError('');
  }

  useEffect(() => {
    let active = true;
    fetch('/api/admin/coupons')
      .then(async (response) => {
        if (!response.ok) throw new Error('Unable to load coupons.');
        return response.json();
      })
      .then((data) => { if (active) setCoupons(data.coupons); })
      .catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : 'Unable to load coupons.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    setSaving(true); setError('');
    try {
      const response = await fetch('/api/admin/coupons', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          couponCode: form.get('code'),
          discountType: form.get('type'),
          discountValue: Number(form.get('value')),
          minimumOrderAmount: Number(form.get('minimum') || 0),
          usageLimit: form.get('limit') ? Number(form.get('limit')) : null,
          expiresAt: form.get('expires') ? new Date(String(form.get('expires'))).toISOString() : null,
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? 'Could not create coupon.');
      setOpen(false);
      formElement.reset();
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not create coupon.');
    } finally {
      setSaving(false);
    }
  }

  async function toggle(coupon: Coupon) {
    setUpdatingCouponId(coupon.id);
    setError('');
    try {
      const response = await fetch(`/api/admin/coupons/${coupon.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !coupon.isActive }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? 'Could not update coupon.');
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not update coupon.');
    } finally {
      setUpdatingCouponId(null);
    }
  }

  return <>
    <div className="admin-page-head"><div><h1>Coupons</h1><p>Create and manage store discount codes.</p></div><button className="admin-primary" onClick={() => setOpen((value) => !value)}>+ New Coupon</button></div>
    {error ? <p className="admin-error" role="alert">{error}</p> : null}
    {open ? <section className="admin-panel"><form className="admin-form" onSubmit={submit}>
      <label>Coupon code<input name="code" required minLength={3} maxLength={40} pattern="[A-Za-z0-9_-]+" placeholder="SAVE20" /></label>
      <label>Discount type<select name="type"><option value="PERCENTAGE">Percentage</option><option value="FIXED_AMOUNT">Fixed amount</option></select></label>
      <label>Discount value<input name="value" type="number" min="0.01" step="0.01" required /></label>
      <label>Minimum order (INR)<input name="minimum" type="number" min="0" step="0.01" defaultValue="0" /></label>
      <label>Usage limit<input name="limit" type="number" min="1" step="1" /></label>
      <label>Expiry date<input name="expires" type="date" /></label>
      <div className="full"><button className="admin-primary" type="submit" disabled={saving}>{saving ? 'Creating…' : 'Create Coupon'}</button></div>
    </form></section> : null}
    <section className="admin-panel">
      {loading ? <LoadingState label="Loading coupons" variant="table" /> : <div className="admin-table-wrap">
      <table className="admin-table"><thead><tr><th>Code</th><th>Discount</th><th>Used</th><th>Expires</th><th>Status</th><th>Action</th></tr></thead>
        <tbody>{coupons.map((coupon) => <tr key={coupon.id}>
          <td><b>{coupon.couponCode}</b></td><td>{coupon.discountType === 'PERCENTAGE' ? `${Number(coupon.discountValue)}%` : `₹${Number(coupon.discountValue)}`}</td>
          <td>{coupon.usedCount}</td><td>{coupon.expiresAt ? new Date(coupon.expiresAt).toLocaleDateString('en-IN') : 'No expiry'}</td>
          <td><span className={`admin-status ${coupon.isActive ? '' : 'draft'}`}>{coupon.isActive ? 'Active' : 'Inactive'}</span></td>
          <td><button className="admin-secondary-button" disabled={updatingCouponId === coupon.id} onClick={() => void toggle(coupon)}>{updatingCouponId === coupon.id ? 'Updating…' : coupon.isActive ? 'Deactivate' : 'Activate'}</button></td>
        </tr>)}</tbody>
      </table>
      {coupons.length === 0 ? <p className="admin-empty">No coupons yet.</p> : null}
    </div>}
    </section>
  </>;
}
