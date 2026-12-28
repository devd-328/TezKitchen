'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Header } from '../../components/header.tsx';
import { savePage } from '../../lib/offline-page.ts';
import { bannerText } from '../../lib/outbox.ts';
import { useOutbox } from '../../lib/use-outbox.ts';
import { CounterChoice, type Counter } from './counter-choice.tsx';
import styles from './counter-screen.module.css';
import { NewOrder } from './new-order.tsx';
import { OpenOrders } from './open-orders.tsx';

type Props = { userId: string; name: string; branchId: string; branchName: string; isManager: boolean };

export function CounterScreen({ userId, name, branchId, branchName, isManager }: Props) {
  // Saved per branch, so a device that moves to another branch asks again.
  const storageKey = `counter:${branchId}`;
  // undefined: not looked up yet. null: this device has no counter.
  const [counter, setCounter] = useState<Counter | null>();
  const [showOpen, setShowOpen] = useState(false);
  const { waiting, connection, place, resend, dismiss } = useOutbox(branchId);
  const banner = bannerText(waiting, connection);

  useEffect(() => {
    try {
      setCounter(JSON.parse(localStorage.getItem(storageKey) ?? 'null'));
    } catch {
      setCounter(null);
    }
  }, [storageKey]);

  useEffect(() => {
    // Only the finished build: while developing, files change without changing their names.
    if (process.env.NODE_ENV !== 'production') return;
    savePage().catch((error) => console.warn('This page could not be saved for offline use.', error));
  }, []);

  function choose(chosen: Counter | null) {
    if (chosen) localStorage.setItem(storageKey, JSON.stringify(chosen));
    else localStorage.removeItem(storageKey);
    setCounter(chosen);
  }

  if (counter === undefined) return null;
  if (counter === null) return <CounterChoice onChoose={choose} />;

  return (
    <div className={styles.shell}>
      <Header place={`${branchName}, Counter ${counter.code}`} name={name}>
        <div className={styles.views} role="group" aria-label="Screen">
          <button type="button" aria-pressed={!showOpen} onClick={() => setShowOpen(false)}>
            New order
          </button>
          <button type="button" aria-pressed={showOpen} onClick={() => setShowOpen(true)}>
            Open orders
          </button>
        </div>
        {isManager && <Link href="/manager">Manager page</Link>}
        <button type="button" onClick={() => choose(null)}>
          Change counter
        </button>
      </Header>
      {banner && (
        <div className={styles.banner}>
          <p role="status">{banner}</p>
          {/* A full page load, because the login page is outside this screen. */}
          {connection === 'login' && <a href="/login">Log in</a>}
          {!showOpen && (
            <button type="button" onClick={() => setShowOpen(true)}>
              See waiting orders
            </button>
          )}
        </div>
      )}
      {/* Hidden instead of removed, so a half-built order is still there on the way back. */}
      <div className={styles.view} hidden={showOpen}>
        <NewOrder
          counter={counter}
          branchId={branchId}
          branchName={branchName}
          userId={userId}
          cashierName={name}
          onPlace={place}
        />
      </div>
      {showOpen && <OpenOrders waiting={waiting} onResend={resend} onDismiss={dismiss} />}
    </div>
  );
}
