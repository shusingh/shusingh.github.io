import { useEffect, useRef, useState, type RefObject } from 'react';

import { announce } from './announce';
import { codeText } from './articleText';
import { copyText, selectContents } from './clipboard';
import { READING_STRINGS as S } from './constants';
import styles from './ArticleTools.module.css';

/**
 * Copies a code block. When the clipboard is refused, the code itself is selected instead, so the reader can
 * copy it by hand, and the button and the live region say so.
 */
export function CopyCodeButton({ target }: { target: RefObject<HTMLPreElement | null> }) {
  const [state, setState] = useState<'idle' | 'copied' | 'selected'>('idle');
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const onClick = async () => {
    const pre = target.current;
    if (!pre) return;
    const ok = await copyText(codeText(pre));
    if (!ok) selectContents(pre.querySelector('code') ?? pre);
    setState(ok ? 'copied' : 'selected');
    announce(ok ? S.code.announceCopied : S.code.announceSelected);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setState('idle'), ok ? 2400 : 6000);
  };

  return (
    <button type="button" className={styles.copy} aria-label={state === 'idle' ? S.code.copyLabel : undefined} data-state={state} onClick={onClick}>
      {state === 'copied' ? S.code.copied : state === 'selected' ? S.code.selected : S.code.copy}
    </button>
  );
}
