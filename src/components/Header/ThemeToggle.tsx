import { chooseTheme, useMode } from '@/lib/theme';

import { HEADER_STRINGS as S } from './constants';
import styles from './ThemeToggle.module.css';

/** A sun or a moon over one waterline. Its name stays the same in both states, so an early press can be replayed. */
export function ThemeToggle() {
  const light = useMode() === 'light';
  return (
    <button
      type="button"
      className={styles.button}
      aria-label={S.theme}
      aria-pressed={light}
      title={light ? S.toDark : S.toLight}
      onClick={(e) => chooseTheme(light ? 'dark' : 'light', e.currentTarget)}
    >
      <svg className={styles.icon} viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <mask id="moon-bite">
          <rect x="-4" y="-4" width="28" height="28" fill="#fff" />
          <circle className={styles.bite} cx="13" cy="5.6" r="4.4" fill="#000" />
        </mask>
        <circle cx="10" cy="8" r="4.6" fill="currentColor" mask="url(#moon-bite)" />
        <path className={styles.rays} d="M10 .4V-.9M4.6 2.6 3.7 1.7M15.4 2.6l.9-.9M2.4 8H1.1M17.6 8h1.3" />
        <path className={styles.water} d="M3 15.4h14M6.5 18.6h7" />
      </svg>
    </button>
  );
}
