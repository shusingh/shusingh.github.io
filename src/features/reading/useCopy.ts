import { useCallback, useEffect, useRef, useState } from 'react';

import { announce, ensureAnnouncer } from './announce';
import { copyText } from './clipboard';

export type CopyState = 'idle' | 'copied' | 'refused';

/** Copies text for a button that shows the outcome for a moment, and reads that outcome out. */
export function useCopy(messages: { copied: string; refused: string }) {
  const [state, setState] = useState<CopyState>('idle');
  const timer = useRef(0);
  const { copied, refused } = messages;

  useEffect(() => {
    ensureAnnouncer();
    return () => window.clearTimeout(timer.current);
  }, []);

  const copy = useCallback(
    async (text: string) => {
      const ok = await copyText(text);
      setState(ok ? 'copied' : 'refused');
      announce(ok ? copied : refused);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setState('idle'), ok ? 2400 : 8000);
    },
    [copied, refused],
  );

  return { state, copy };
}
