'use client';

import { useState, type ReactNode } from 'react';
import { callApi } from '../lib/api.ts';
import styles from './header.module.css';

export function Header({ place, name, children }: { place: string; name: string; children?: ReactNode }) {
  const [error, setError] = useState('');

  async function logOut() {
    try {
      await callApi('/auth/logout', { method: 'POST' });
      // A full page load, so nothing from this person stays in memory.
      window.location.assign('/login');
    } catch (failure) {
      setError((failure as Error).message);
    }
  }

  return (
    <>
      <header className={styles.header}>
        <div className={styles.brand}>
          <strong>TezKitchen</strong>
          <span>{place}</span>
        </div>
        {children}
        <span>{name}</span>
        <button type="button" onClick={logOut}>
          Log out
        </button>
        {error && <p role="alert">{error}</p>}
      </header>
      <div className="trim" aria-hidden="true" />
    </>
  );
}
