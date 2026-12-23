'use client';

import { useState, type FormEvent } from 'react';
import type { Role } from '../../generated/prisma/enums.ts';
import { callApi } from '../../lib/api.ts';
import { HOME } from '../../lib/roles.ts';
import styles from './login.module.css';

export function LoginForm() {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function logIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError('');
    try {
      const { role } = await callApi<{ role: Role }>('/auth/login', {
        method: 'POST',
        body: { email: form.get('email'), password: form.get('password') },
      });
      window.location.assign(HOME[role]);
    } catch (failure) {
      setError((failure as Error).message);
      setBusy(false);
    }
  }

  return (
    // method="post" keeps the password out of the address bar if someone submits before the page is ready.
    <form className={styles.form} method="post" onSubmit={logIn}>
      <h1>Log in</h1>
      <label>
        Email
        <input name="email" type="email" autoComplete="username" required maxLength={254} />
      </label>
      <label>
        Password
        <input name="password" type="password" autoComplete="current-password" required maxLength={254} />
      </label>
      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
      <button type="submit" disabled={busy}>
        {busy ? 'Logging in…' : 'Log in'}
      </button>
    </form>
  );
}
