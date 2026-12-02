'use client';

import Link from 'next/link';
import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import styles from '../login/login.module.css';

export function ResetPasswordForm({ token }: { token: string }) {
  const router = useRouter();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const password = new FormData(event.currentTarget).get('password');
    setBusy(true); setError('');
    try {
      const response = await fetch('/api/admin/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? 'Unable to reset password.');
      router.replace('/admin/login?reset=1');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to reset password.');
      setBusy(false);
    }
  }

  return <div className={styles.loginPage}><section className={styles.loginCard}>
    <div className={styles.brandMark}>EH</div><p className={styles.eyebrow}>Account recovery</p><h1>Choose a new password</h1>
    <form onSubmit={submit}><label htmlFor="password">New password</label><input id="password" name="password" type="password" minLength={12} required autoComplete="new-password" />
      {error ? <p className={styles.error} role="alert">{error}</p> : null}
      <button type="submit" disabled={busy || !token}>{busy ? 'Saving…' : 'Set new password'}</button>
    </form>
    <Link href="/admin/login">Back to sign in</Link>
  </section></div>;
}
