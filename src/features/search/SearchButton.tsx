import { useEffect, useState } from 'react';

import { SEARCH_STRINGS as S } from './constants';
import { openSearch } from './controller';
import styles from './SearchButton.module.css';

const applePlatform = typeof navigator !== 'undefined' && /Mac|iPhone|iPad|iPod/.test(navigator.platform);

/** The labelled header search button, desktop and mobile. */
export function SearchButton() {
  const [isApple, setApple] = useState(false);
  useEffect(() => setApple(applePlatform), []);
  return (
    <button
      type="button"
      className={styles.button}
      aria-haspopup="dialog"
      aria-keyshortcuts={isApple ? 'Meta+K' : 'Control+K'}
      onClick={(e) => openSearch(e.currentTarget)}
    >
      <svg className={styles.icon} viewBox="0 0 20 20" aria-hidden="true" focusable="false">
        <circle cx="9" cy="9" r="5.6" />
        <path d="m13.2 13.2 3.6 3.6" />
      </svg>
      <span className={styles.label}>{S.button}</span>
      <kbd className={styles.hint} aria-hidden="true">
        {isApple ? S.shortcutMac : S.shortcutOther}
      </kbd>
    </button>
  );
}
