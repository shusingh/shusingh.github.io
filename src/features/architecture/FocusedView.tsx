import { useEffect, useRef, type ReactNode } from 'react';

import styles from './Architecture.module.css';
import { ARCHITECTURE_STRINGS as S } from './constants';

interface FocusedViewProps {
  open: boolean;
  title: string;
  summary: string;
  /** Called for Escape, the close button and a click on the backdrop. */
  onClose: () => void;
  /** Called once the dialog has closed, however it closed, so the caller can restore focus and free the overlay. */
  onClosed: () => void;
  children: ReactNode;
}

/**
 * The walkthrough large, in a native modal dialog: the page behind is inert, Escape and the close button
 * close it, and `onClosed` lets the caller restore focus. The dialog itself is never transformed, so the pointer grains,
 * which move into an open modal, keep their fixed positioning.
 */
export function FocusedView({ open, title, summary, onClose, onClosed, children }: FocusedViewProps) {
  const ref = useRef<HTMLDialogElement>(null);
  // Where a pointer press began: a press that starts inside the dialog and ends on the backdrop is not a backdrop click.
  const pressedOn = useRef<EventTarget | null>(null);
  const close = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      close.current?.focus();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // The page behind keeps still while the dialog scrolls.
  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = 'hidden';
    return () => {
      root.style.overflow = previous;
    };
  }, [open]);

  return (
    <dialog
      ref={ref}
      className={styles.dialog}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClose={onClosed}
      onPointerDown={(e) => {
        pressedOn.current = e.target;
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && pressedOn.current === e.currentTarget) onClose();
      }}
    >
      {open ? (
        <div className={styles.dialogInner}>
          <div className={styles.dialogHead}>
            <div>
              <p className={styles.eyebrow}>{S.heading}</p>
              <h2 className={styles.dialogTitle}>{title}</h2>
            </div>
            <button ref={close} type="button" className={styles.close} onClick={onClose}>
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
              {S.close}
            </button>
          </div>
          <p className={`${styles.summary} ${styles.dialogSummary}`}>{summary}</p>
          {children}
        </div>
      ) : null}
    </dialog>
  );
}
