'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function AdminLogin() {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    const res = await fetch('/api/admin/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password }) });
    setBusy(false);
    if (res.ok) router.refresh();
    else setError((await res.json().catch(() => ({}))).error || 'Something went wrong.');
  };

  return (
    <section className="page-head adm-login">
      <h1>Admin</h1>
      <p>This area is only for the site owner.</p>
      <form onSubmit={submit}>
        <label htmlFor="pw" className="sr">Password</label>
        <input id="pw" className="field" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" autoComplete="current-password" />
        <button className="btn" disabled={busy || !password}>{busy ? 'Checking' : 'Log in'}</button>
        {error && <p className="adm-msg bad" role="alert">{error}</p>}
      </form>
    </section>
  );
}
