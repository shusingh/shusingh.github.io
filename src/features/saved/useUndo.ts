import { useCallback, useEffect, useState, type RefObject } from 'react';

export interface UndoOffer {
  /** What just happened, announced politely and shown beside the Undo button. */
  message: string;
  undo: () => void;
  /** Announced once the undo has run. */
  restored: string;
  /** Where focus goes once the undo has run, looked up after the restored rows render; the section heading when absent. */
  focus?: () => HTMLElement | null | undefined;
  /** Changes with every offer, so a repeated message still moves focus to Undo. */
  key: number;
}

/** The result of the last undo: its announcement and where focus goes. */
interface Undone {
  message: string;
  focus?: UndoOffer['focus'];
}

/**
 * The most recent reversible action in one section of the page. Each offer replaces the previous one.
 * Undoing it runs the restore, announces it, and moves focus to the offer's target or to `returnFocus`,
 * since the Undo button disappears.
 */
export function useUndo(returnFocus: RefObject<HTMLElement | null>) {
  const [offer, setOffer] = useState<UndoOffer | null>(null);
  const [undone, setUndone] = useState<Undone | null>(null);
  const offerUndo = useCallback((next: Omit<UndoOffer, 'key'>) => {
    setUndone(null);
    setOffer((prev) => ({ ...next, key: (prev?.key ?? 0) + 1 }));
  }, []);
  const runUndo = useCallback(() => {
    if (!offer) return;
    offer.undo();
    setOffer(null);
    setUndone({ message: offer.restored, focus: offer.focus });
  }, [offer]);

  // Runs after the restored rows are in the document, so the focus target can be found.
  useEffect(() => {
    if (undone) (undone.focus?.() ?? returnFocus.current)?.focus();
  }, [undone, returnFocus]);

  return { offer, offerUndo, runUndo, announcement: offer?.message ?? undone?.message ?? '' };
}
