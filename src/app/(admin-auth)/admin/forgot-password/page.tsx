'use client';

import Link from 'next/link';
import { FormEvent, useState } from 'react';
import styles from '../login/login.module.css';

export default function ForgotPasswordPage() {
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = new FormData(event.currentTarget).get('email');
    setBusy(true); setMessage(''); setError('');
    try {
      const response = await fetch('/api/admin/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? 'Unable to request a reset.');
      setMessage('If the address belongs to an active admin, a reset link will be sent.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to request a reset.');
    } finally {
      setBusy(false);
    }
  }

  return <div className={styles.loginPage}><section className={styles.loginCard}>
    <div className={styles.brandMark}>EH</div><p className={styles.eyebrow}>Account recovery</p><h1>Reset your password</h1>
    <p className={styles.subtitle}>We’ll email a one-hour password reset link if the address is an active admin account.</p>
    <form onSubmit={submit}><label htmlFor="email">Admin email</label><input id="email" name="email" type="email" required autoComplete="email" />
      {error ? <p className={styles.error} role="alert">{error}</p> : null}
      {message ? <p role="status">{message}</p> : null}
      <button type="submit" disabled={busy}>{busy ? 'Sending…' : 'Send reset link'}</button>
    </form>
    <Link href="/admin/login">Back to sign in</Link>
  </section></div>;
}
