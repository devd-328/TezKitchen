'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Header } from '../../components/header.tsx';
import { CounterChoice, type Counter } from './counter-choice.tsx';
import styles from './counter-screen.module.css';
import { NewOrder } from './new-order.tsx';
import { OpenOrders } from './open-orders.tsx';

type Props = { name: string; branchId: string; branchName: string; isManager: boolean };

export function CounterScreen({ name, branchId, branchName, isManager }: Props) {
  // Saved per branch, so a device that moves to another branch asks again.
  const storageKey = `counter:${branchId}`;
  // undefined: not looked up yet. null: this device has no counter.
  const [counter, setCounter] = useState<Counter | null>();
  const [showOpen, setShowOpen] = useState(false);

  useEffect(() => {
    try {
      setCounter(JSON.parse(localStorage.getItem(storageKey) ?? 'null'));
    } catch {
      setCounter(null);
    }
  }, [storageKey]);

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
      {/* Hidden instead of removed, so a half-built order is still there on the way back. */}
      <div className={styles.view} hidden={showOpen}>
        <NewOrder counter={counter} />
      </div>
      {showOpen && <OpenOrders />}
    </div>
  );
}
