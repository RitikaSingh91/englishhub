'use client';

import { useRouter } from 'next/navigation';
import { FormEvent, useState } from 'react';
import styles from './login.module.css';

export default function AdminLoginPage() {
  const router = useRouter();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError('');
    const form = new FormData(event.currentTarget);

    try {
      const response = await fetch('/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: String(form.get('email') ?? ''),
          password: String(form.get('password') ?? ''),
        }),
      });

      if (!response.ok) {
        const body = await response.json();
        setError(body.error || 'Unable to sign in.');
        setLoading(false);
        return;
      }

      router.push('/admin');
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to sign in.');
      setLoading(false);
    }
  }

  return (
    <div className={styles.loginPage}>
      <section className={styles.loginCard}>
        <div className={styles.brandMark}>EH</div>
        <p className={styles.eyebrow}>EnglishHub Admin</p>
        <h1>Welcome back</h1>
        <p className={styles.subtitle}>Sign in to manage your store.</p>
        <form onSubmit={submit}>
          <label htmlFor="email">Email address</label>
          <input id="email" name="email" type="email" required autoComplete="email" placeholder="ritikasingh9125@gmail.com" />
          <label htmlFor="password">Password</label>
          <input id="password" name="password" type="password" required autoComplete="current-password" placeholder="••••••••" />
          {error ? <p className={styles.error} role="alert">{error}</p> : null}
          <button type="submit" disabled={loading}>{loading ? 'Signing in…' : 'Sign in'}</button>
        </form>
        <p><a href="/admin/forgot-password">Forgot password?</a></p>
      </section>
    </div>
  );
}
