import { useEffect, useRef } from 'react';

import { SITE } from '@/content/site';
import { selectContents } from '@/features/reading/clipboard';
import { CheckIcon, CopyIcon } from '@/features/reading/icons';
import { useCopy } from '@/features/reading/useCopy';

import { COPY_EMAIL_STRINGS as S } from './constants';
import styles from './CopyEmail.module.css';

interface CopyEmailProps {
  /** Beside the written address, "Copy" is enough; elsewhere the button says what it copies. */
  beside?: boolean;
  className?: string;
}

/**
 * Copies the email address, for visitors whose browser has no mail app to open. When the clipboard is refused,
 * the address is shown and selected instead, so it can be copied by hand.
 */
export function CopyEmail({ beside = false, className = '' }: CopyEmailProps) {
  const { state, copy } = useCopy({ copied: S.announceCopied, refused: S.announceRefused });
  const address = useRef<HTMLSpanElement>(null);
  const label = beside ? S.copyShort : S.copy;

  useEffect(() => {
    if (state === 'refused' && address.current) selectContents(address.current);
  }, [state]);

  return (
    <span className={`${styles.wrap} ${className}`} data-copy-email="">
      <button
        type="button"
        className={styles.button}
        data-state={state}
        aria-label={state === 'copied' ? undefined : S.label}
        onClick={() => void copy(SITE.email)}
      >
        {state === 'copied' ? <CheckIcon /> : <CopyIcon />}
        <span className={styles.label} data-widest={beside ? S.copied : S.copy}>
          {state === 'copied' ? S.copied : label}
        </span>
      </button>
      {state === 'refused' ? (
        <span ref={address} className={styles.address}>
          {SITE.email}
        </span>
      ) : null}
    </span>
  );
}
