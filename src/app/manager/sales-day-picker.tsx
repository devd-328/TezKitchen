import styles from './today.module.css';

type Props = {
  /** Empty means today */
  date: string;
  /** The day on screen, as the API sent it */
  shown?: string;
  onChange: (date: string) => void;
};

export function SalesDayPicker({ date, shown = '', onChange }: Props) {
  return (
    <label className={styles.date}>
      Sales day
      <input type="date" value={date || shown} onChange={(event) => onChange(event.target.value)} />
      {date && (
        <button type="button" onClick={() => onChange('')}>
          Back to today
        </button>
      )}
    </label>
  );
}
