import { useEffect, useId, useReducer, useRef, useState, type MouseEvent } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';

import type { EntryId } from '@/catalog/catalog';
import { caseOverviews } from '@/data/overviews';
import type { Walkthrough as WalkthroughData } from '@/data/types';
import { readingView } from '@/features/reading/view';
import { claimOverlay, releaseOverlay } from '@/lib/overlay';

import styles from './Architecture.module.css';
import { ARCHITECTURE_STRINGS as S } from './constants';
import { FocusedView } from './FocusedView';
import { PrintVersion } from './PrintVersion';
import { useMedia } from './useMedia';
import { Walkthrough } from './Walkthrough';
import { walkthroughFor } from './walkthroughs';
import { initialState, walkthroughReducer, type WalkthroughAction, type WalkthroughState } from './walkthroughState';

/** Below this width the walkthrough opens only in the focused view, so the plate above the article stays small. */
const NARROW_QUERY = '(max-width: 719.98px)';

/** The interactive architecture walkthrough for an entry that has one, with the full article only (not its overview). */
export function ArchitectureSection({ id }: { id: EntryId }) {
  const [params] = useSearchParams();
  const { hash } = useLocation();
  const walkthrough = walkthroughFor(id);
  const overview = readingView(params, caseOverviews.some((o) => o.id === id), hash).view === 'overview';
  return walkthrough && !overview ? <ArchitectureWalkthrough key={id} walkthrough={walkthrough} /> : null;
}

/**
 * A compact entry point above the article: what the walkthrough shows, a way to step through it in place,
 * and a focused view. On narrow screens stepping through opens the focused view. The inline and focused views
 * share one state, so either picks up where the other left off.
 */
function ArchitectureWalkthrough({ walkthrough }: { walkthrough: WalkthroughData }) {
  const [state, dispatch] = useReducer(
    (s: WalkthroughState, a: WalkthroughAction) => walkthroughReducer(walkthrough, s, a),
    initialState,
  );
  const [expanded, setExpanded] = useState(false);
  const [focused, setFocused] = useState(false);
  const narrow = useMedia(NARROW_QUERY);
  // The button that opened the focused view, which gets focus back when it closes.
  const opener = useRef<HTMLButtonElement | null>(null);
  const actions = useRef<HTMLDivElement>(null);
  // Set when a section link closes the focused view: focus then goes to the heading, not back to the opener.
  const leaving = useRef(false);
  const bodyId = useId();
  const inline = expanded && !narrow;

  const openFocused = (e: MouseEvent<HTMLButtonElement>) => {
    if (!claimOverlay('diagram')) return;
    opener.current = e.currentTarget;
    setFocused(true);
  };
  // Leaving the page with the focused view open (Back, say) still frees the overlay.
  useEffect(() => {
    if (!focused) return;
    return () => releaseOverlay('diagram');
  }, [focused]);
  const closeFocused = () => setFocused(false);
  const leaveFocused = () => {
    leaving.current = true;
    setFocused(false);
  };
  const afterClose = () => {
    setFocused(false);
    releaseOverlay('diagram');
    // The opener can be gone if the screen crossed the narrow width meanwhile; then the first action takes focus.
    if (!leaving.current) (opener.current?.isConnected ? opener.current : actions.current?.querySelector('button'))?.focus();
    leaving.current = false;
  };

  return (
    <section className={styles.section} aria-label={S.heading} data-walkthrough={walkthrough.id}>
      <div className={styles.intro}>
        <h2 className={styles.heading}>{S.heading}</h2>
        <p className={styles.summary}>{walkthrough.summary}</p>
        <div ref={actions} className={styles.actions}>
          {narrow ? (
            <button type="button" className={`${styles.control} ${styles.controlPrimary}`} aria-haspopup="dialog" onClick={openFocused}>
              {S.expand}
            </button>
          ) : (
            <>
              {/* Once open, Next is the one filled button, so the toggle turns quiet. */}
              <button
                type="button"
                className={`${styles.control} ${expanded ? '' : styles.controlPrimary}`}
                aria-expanded={expanded}
                aria-controls={bodyId}
                onClick={() => setExpanded((v) => !v)}
              >
                {expanded ? S.collapse : S.expand}
              </button>
              <button type="button" className={styles.control} aria-haspopup="dialog" onClick={openFocused}>
                {S.openFocused}
              </button>
            </>
          )}
        </div>
      </div>
      <div id={bodyId} className={styles.body} hidden={!inline}>
        {inline ? <Walkthrough walkthrough={walkthrough} state={state} dispatch={dispatch} variant="inline" /> : null}
      </div>
      <PrintVersion walkthrough={walkthrough} />
      <FocusedView open={focused} title={walkthrough.title} summary={walkthrough.summary} onClose={closeFocused} onClosed={afterClose}>
        <Walkthrough walkthrough={walkthrough} state={state} dispatch={dispatch} variant="focused" onLeave={leaveFocused} />
      </FocusedView>
    </section>
  );
}
