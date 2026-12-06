'use client';

import { FormEvent, useEffect, useState } from 'react';
import { LoadingState } from '@/components/common/LoadingState';

type AdminProfile = { name: string; role: string };

export default function SettingsPage() {
  const [profile, setProfile] = useState<AdminProfile | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/admin/settings', { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error('Unable to load admin settings.');
        return response.json();
      })
      .then((data) => setProfile(data.admin))
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : 'Unable to load admin settings.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    setSaving(true); setMessage(''); setError('');
    try {
      const response = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: form.get('fullName'),
          currentPassword: form.get('currentPassword'),
          newPassword: form.get('newPassword'),
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? 'Unable to save settings.');
      setMessage('Settings saved. Other active sessions have been signed out if the password changed.');
      setProfile((current) => current ? { ...current, name: String(form.get('fullName') || current.name) } : current);
      formElement.reset();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to save settings.');
    } finally {
      setSaving(false);
    }
  }

  return <>
    <div className="admin-page-head"><div><h1>Settings</h1><p>Update your admin profile and sign-in password.</p></div></div>
    <section className="admin-panel admin-settings-panel">
      {loading ? <LoadingState label="Loading account settings" variant="table" /> : profile ? <form className="admin-form" onSubmit={submit}>
        <label>Admin name<input name="fullName" defaultValue={profile.name} /></label>
        <label>Role<input value={profile.role} readOnly /></label>
        <div className="admin-form-divider"><h2>Change password</h2><p>Use at least 12 characters. Leave blank to keep your current password.</p></div>
        <label>Current password<input name="currentPassword" type="password" autoComplete="current-password" /></label>
        <label>New password<input name="newPassword" type="password" minLength={12} autoComplete="new-password" /></label>
        {error ? <p className="full admin-error" role="alert">{error}</p> : null}
        {message ? <p className="full admin-success-message" role="status">{message}</p> : null}
        <div className="full"><button className="admin-primary" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save Settings'}</button></div>
      </form> : error ? <p className="admin-error" role="alert">{error}</p> : null}
    </section>
  </>;
}
