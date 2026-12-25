import styles from './burger.module.css';

/**
 * Decoration only. Its layers float apart while the page has empty login fields, and drop into place as
 * they are filled in. The stylesheet does all of it, so it also works with a saved password.
 */
export function Burger() {
  return (
    <svg viewBox="0 0 320 440" aria-hidden="true" className={styles.burger}>
      <circle cx="160" cy="310" r="130" fill="#FBE3A6" />
      <g className={styles.base}>
        <path d="M30 388h260v14c0 16-12 28-28 28H58c-16 0-28-12-28-28z" fill="#D9902B" />
      </g>
      <g className={styles.patty}>
        <rect x="22" y="352" width="276" height="38" rx="19" fill="#7A3E1D" />
        <path d="M60 376h30M126 380h22M190 377h34M250 374h18" stroke="#5C2C12" strokeWidth="5" strokeLinecap="round" />
      </g>
      <g className={styles.cheese}>
        <path d="M32 338h256l-46 12-38 30-40-30H32z" fill="#F2B705" />
      </g>
      <g className={styles.tomato}>
        <path d="M49 322h94a9 9 0 0 1 0 18H49a9 9 0 0 1 0-18zM177 322h94a9 9 0 0 1 0 18h-94a9 9 0 0 1 0-18z" fill="#D2482A" />
        <path d="M58 328h76M186 328h76" stroke="#EE8A6C" strokeWidth="4" strokeLinecap="round" />
      </g>
      <g className={styles.lettuce}>
        <path
          d="M16 304q18-10 36 0t36 0 36 0 36 0 36 0 36 0 36 0 36 0v12q-18 18-36 0t-36 0-36 0-36 0-36 0-36 0-36 0-36 0z"
          fill="#86BF5A"
        />
      </g>
      <g className={styles.top}>
        <path d="M30 304C30 170 290 170 290 304z" fill="#D9902B" />
        <path d="M52 284c6-34 34-54 66-60-24 14-40 32-46 60z" fill="#F0BC6A" />
        <path
          d="M128 232l12-5M160 222h13M196 230l12 5M146 256h13M184 254h13M224 258l11 6"
          stroke="#FFF3D6"
          strokeWidth="6"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}
