'use client';

import { useEffect, useState } from 'react';
import { Welcome } from '../../components/welcome.tsx';
import { callApi } from '../../lib/api.ts';
import styles from './counter-choice.module.css';

export type Counter = { id: string; code: string };

export function CounterChoice({ onChoose }: { onChoose: (counter: Counter) => void }) {
  const [counters, setCounters] = useState<Counter[]>();
  const [error, setError] = useState('');

  useEffect(() => {
    callApi<Counter[]>('/counters').then(setCounters, (failure: Error) => setError(failure.message));
  }, []);

  return (
    <Welcome>
      <div className={styles.choice}>
        <h1>Which counter is this?</h1>
        <p>This device will remember it and use the letter in every order number.</p>
        {error && <p role="alert">{error}</p>}
        {!counters && !error && <p role="status">Loading counters…</p>}
        {counters?.length === 0 && <p>This branch has no counters yet.</p>}
        <div className={styles.options}>
          {counters?.map((counter) => (
            <button key={counter.id} type="button" onClick={() => onChoose({ id: counter.id, code: counter.code })}>
              <strong>{counter.code}</strong>
              <span>Orders like {counter.code}-014</span>
            </button>
          ))}
        </div>
      </div>
    </Welcome>
  );
}
