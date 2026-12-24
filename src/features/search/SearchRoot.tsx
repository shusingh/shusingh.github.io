import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type MouseEvent } from 'react';
import { useLocation, useNavigate, useNavigationType } from 'react-router-dom';

import { activeOverlay, claimOverlay, releaseOverlay } from '@/lib/overlay';

import { SEARCH_STRINGS as S } from './constants';
import { registerSearchOpener } from './controller';
import { SearchPanel } from './SearchPanel';
import styles from './SearchRoot.module.css';

const FOCUSABLE = 'a[href]:not([tabindex="-1"]), button:enabled, input:enabled, [tabindex]:not([tabindex="-1"])';

/** Typing contexts where Control+K or Command+K belongs to the field (Emacs-style line editing, editors). */
/** IME composition, including the keydown that ends it in WebKit (key code 229 after compositionend). */
const composing = (e: KeyboardEvent) => e.isComposing || e.keyCode === 229;

/** The K key, also on layouts whose K position types another letter (Cyrillic, Greek). */
const isK = (e: KeyboardEvent) => e.key.toLowerCase() === 'k' || (e.code === 'KeyK' && !/^[a-z]$/i.test(e.key));

function isEditable(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && (target.isContentEditable || Boolean(target.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"]')));
}

/** Another surface that the search must not open over: the diagram viewer, the full-screen hero, another modal. */
function blockedByOverlay(): boolean {
  const holder = activeOverlay();
  if (holder === 'diagram' || holder === 'pond') return true;
  if (document.fullscreenElement || document.documentElement.hasAttribute('data-pond-open')) return true;
  try {
    return document.querySelector('dialog:modal') !== null;
  } catch {
    return false;
  }
}

/** Focus a page's destination: the heading named by `section`, else the main content. */
function focusDestination(section: string | null, scroll: boolean) {
  const main = document.getElementById('main');
  const target = section ? document.getElementById(section) : null;
  if (target && !target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
  if (target && scroll) target.scrollIntoView();
  (target ?? main)?.focus({ preventScroll: true });
}

/** The search dialog and its Command+K / Control+K shortcut. */
export function SearchRoot() {
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLElement | null>(null);
  const pressedOnBackdrop = useRef(false);
  const pendingFocus = useRef<{ section: string | null } | null>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const navigationType = useNavigationType();
  const shownPath = useRef(location.pathname);
  const titleId = useId();

  const show = useCallback((from: HTMLElement | null) => {
    if (dialog.current?.open) {
      dialog.current.querySelector('input')?.focus();
      return;
    }
    if (blockedByOverlay()) return;
    // The mobile menu gives way: it closes once it loses the overlay. Focus then returns to the menu button,
    // since the link that had focus disappears with the menu.
    const menuOpen = activeOverlay() === 'menu';
    if (menuOpen) releaseOverlay('menu');
    if (!claimOverlay('search')) return;
    const focused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    trigger.current = from ?? (menuOpen ? document.querySelector<HTMLElement>('[aria-controls="site-menu"]') : focused);
    setOpen(true);
  }, []);

  const hide = useCallback((restoreFocus: boolean) => {
    const el = dialog.current;
    if (el?.open) el.close();
    setOpen(false);
    releaseOverlay('search');
    const back = trigger.current;
    trigger.current = null;
    if (restoreFocus && back?.isConnected && back !== document.body) back.focus({ preventScroll: true });
  }, []);

  useEffect(() => registerSearchOpener(show), [show]);

  // Command+K or Control+K, from anywhere except a text field, an IME composition or an incompatible overlay.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (composing(e) || e.defaultPrevented || e.altKey || e.shiftKey) return;
      if (!(e.metaKey || e.ctrlKey) || !isK(e)) return;
      if (dialog.current?.open) {
        e.preventDefault();
        const input = dialog.current.querySelector('input');
        input?.focus();
        input?.select();
        return;
      }
      if (isEditable(e.target) || blockedByOverlay()) return;
      e.preventDefault();
      show(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [show]);

  useLayoutEffect(() => {
    const el = dialog.current;
    if (!open || !el) return;
    if (!el.open) el.showModal();
    el.querySelector('input')?.focus();
    const root = document.documentElement;
    root.setAttribute('data-search-open', window.innerWidth > root.clientWidth ? 'gutter' : '');
    return () => root.removeAttribute('data-search-open');
  }, [open]);

  useEffect(() => () => releaseOverlay('search'), []);

  // After a result is chosen: once the new page has rendered, focus its destination unless the page already did.
  // Back, Forward or any other change of page with the dialog open closes it; a filter rewriting the
  // query string of the page behind does not.
  useEffect(() => {
    const pageChanged = shownPath.current !== location.pathname;
    shownPath.current = location.pathname;
    const pending = pendingFocus.current;
    if (!pending) {
      if (dialog.current?.open && (pageChanged || navigationType === 'POP')) hide(false);
      return;
    }
    pendingFocus.current = null;
    const main = document.getElementById('main');
    if (main && main.contains(document.activeElement)) return;
    focusDestination(pending.section, false);
  }, [location.key, location.pathname, navigationType, hide]);

  const go = useCallback(
    (href: string) => {
      if (href.startsWith('mailto:')) {
        hide(true);
        window.location.href = href;
        return;
      }
      hide(false);
      const url = new URL(href, window.location.origin);
      const section = url.searchParams.get('section');
      if (url.pathname + url.search === window.location.pathname + window.location.search) {
        focusDestination(section, true);
        return;
      }
      pendingFocus.current = { section };
      navigate(url.pathname + url.search);
    },
    [hide, navigate],
  );

  const onKeyDown = (e: ReactKeyboardEvent<HTMLDialogElement>) => {
    if (e.key === 'Escape' && !composing(e.nativeEvent)) {
      e.preventDefault();
      hide(true);
      return;
    }
    // Tab and Shift+Tab cycle inside the dialog instead of leaving for the browser's own controls.
    if (e.key === 'Tab' && !e.altKey && !e.ctrlKey && !e.metaKey) {
      const items = [...e.currentTarget.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.offsetParent !== null || el === document.activeElement);
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  };

  // A press that starts and ends on the backdrop closes the dialog; a text selection dragged out of the panel does not.
  const onMouseDown = (e: MouseEvent<HTMLDialogElement>) => {
    pressedOnBackdrop.current = e.target === e.currentTarget;
  };
  const onClick = (e: MouseEvent<HTMLDialogElement>) => {
    if (e.target === e.currentTarget && pressedOnBackdrop.current) hide(true);
    pressedOnBackdrop.current = false;
  };

  return (
    <dialog
      ref={dialog}
      className={styles.dialog}
      // Session replay, where enabled, never sees what is typed or shown here.
      data-clarity-mask="true"
      aria-labelledby={titleId}
      onKeyDown={onKeyDown}
      onMouseDown={onMouseDown}
      onClick={onClick}
      onCancel={(e) => {
        e.preventDefault();
        hide(true);
      }}
      onClose={() => {
        if (open) hide(true);
      }}
    >
      {open ? (
        <SearchPanel titleId={titleId} onNavigate={go} onClose={() => hide(true)} />
      ) : (
        <h2 id={titleId} className="visually-hidden">
          {S.dialogTitle}
        </h2>
      )}
    </dialog>
  );
}
