import { useEffect, useId, useRef } from 'react';

import { SAVED_STRINGS as S } from './constants';
import styles from './SavedPage.module.css';
import type { UndoOffer } from './useUndo';

interface UndoNoticeProps {
  offer: UndoOffer | null;
  /** The status line's text: the offer's message, or once undone, what was restored (announced, not shown). */
  announcement: string;
  onUndo: () => void;
}

/**
 * The inline result of a removal or clear, with its Undo button. The status line is always rendered so screen
 * readers announce every message; focus moves to Undo because the control that was used may be gone.
 */
export function UndoNotice({ offer, announcement, onUndo }: UndoNoticeProps) {
  const button = useRef<HTMLButtonElement>(null);
  const messageId = useId();
  const key = offer?.key;
  useEffect(() => {
    if (key) button.current?.focus();
  }, [key]);
  return (
    <div className={offer ? styles.notice : undefined}>
      <p id={messageId} role="status" className={offer ? styles.noticeText : 'visually-hidden'}>
        {announcement}
      </p>
      {offer ? (
        <button ref={button} type="button" className={styles.undo} aria-describedby={messageId} onClick={onUndo}>
          {S.undo}
        </button>
      ) : null}
    </div>
  );
}
