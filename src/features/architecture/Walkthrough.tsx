import { useMemo, useRef, useState } from 'react';

import type { ArchStep, Walkthrough as WalkthroughData } from '@/data/types';

import styles from './Architecture.module.css';
import { ARCHITECTURE_STRINGS as S } from './constants';
import { KindIcon } from './KindIcon';
import { BasisNote, Legend } from './Legend';
import { Schematic } from './Schematic';
import { SectionLink } from './SectionLink';
import { useMedia } from './useMedia';
import {
  connectionsOf,
  currentScenario,
  currentStep,
  highlightFor,
  stepConnections,
  stepNodeLabels,
  walkthroughReducer,
  type WalkthroughAction,
  type WalkthroughState,
} from './walkthroughState';

interface WalkthroughProps {
  walkthrough: WalkthroughData;
  state: WalkthroughState;
  dispatch: (action: WalkthroughAction) => void;
  /** Inline above the article, or large inside the focused view. */
  variant: 'inline' | 'focused';
  /** Called before a section link leaves this view for the article. */
  onLeave?: () => void;
}

/** Below this width the schematic reads top to bottom. */
const PHONE_QUERY = '(max-width: 599.98px)';

export function BasisTag({ basis }: { basis: ArchStep['basis'] }) {
  return (
    <span className={styles.basis} data-basis={basis}>
      {basis === 'described' ? S.described : S.conceptual}
    </span>
  );
}

/**
 * The interactive walkthrough: scenario choice, the schematic, the current step with Previous, Next and
 * Restart, the selected part, and two closed disclosures: the steps as an ordered list, and what the article
 * does not cover. A scenario of one step has no stepper and no list, since both would only repeat the step.
 */
export function Walkthrough({ walkthrough: w, state, dispatch, variant, onLeave }: WalkthroughProps) {
  const [announcement, setAnnouncement] = useState('');
  const root = useRef<HTMLDivElement>(null);
  const scenario = currentScenario(w, state);
  const step = currentStep(w, state);
  const total = scenario.steps.length;
  const highlight = useMemo(() => highlightFor(w, state), [w, state]);
  const selected = state.selected ? w.nodes.find((n) => n.id === state.selected) : undefined;
  const phone = useMedia(PHONE_QUERY);

  // Each control announces what it changed, politely, in this view's own live region.
  const act = (action: WalkthroughAction) => {
    const next = walkthroughReducer(w, state, action);
    dispatch(action);
    if (action.type === 'select') {
      const node = next.selected ? w.nodes.find((n) => n.id === next.selected) : undefined;
      setAnnouncement(node ? `${node.label}. ${node.responsibility}` : '');
      return;
    }
    const steps = currentScenario(w, next).steps;
    // A scenario of one step shows no counter, so none is announced.
    setAnnouncement(steps.length > 1 ? `${S.stepOf(next.step + 1, steps.length)}: ${steps[next.step].title}` : steps[next.step].title);
  };
  const atStart = state.step === 0;
  const atEnd = state.step === total - 1;
  const connections = stepConnections(w, step);

  return (
    <div ref={root} className={styles.walkthrough} data-variant={variant}>
      {w.scenarios.length > 1 ? (
        <div className={styles.scenarios} role="group" aria-label={S.scenarios}>
          <span className={styles.scenariosLabel} aria-hidden="true">
            {S.scenarios}
          </span>
          {w.scenarios.map((sc, i) => (
            <button
              key={sc.id}
              type="button"
              className={styles.chip}
              aria-pressed={i === state.scenario}
              data-scenario-id={sc.id}
              onClick={() => act({ type: 'scenario', index: i })}
            >
              {sc.label}
              {sc.kind === 'failure' ? <span className={styles.chipTag}>{S.failure}</span> : null}
            </button>
          ))}
        </div>
      ) : (
        <p className={styles.scenarioSingle}>
          <span className={styles.scenariosLabel}>{S.scenarios}</span> {scenario.label}
        </p>
      )}

      <div className={styles.layout}>
        <div className={styles.stage}>
          <Schematic walkthrough={w} highlight={highlight} onSelect={(node) => act({ type: 'select', node })} orientation={phone ? 'down' : 'across'} />
          <Legend walkthrough={w} />
        </div>

        <div className={styles.panels}>
          <div className={styles.stepPanel} data-scenario={scenario.id} data-step={state.step}>
            {total > 1 ? (
              <div className={styles.stepHead}>
                <p className={styles.counter}>
                  {S.stepOf(state.step + 1, total)}
                  {scenario.kind === 'failure' ? <span className={styles.chipTag}>{S.failure}</span> : null}
                </p>
                <div className={styles.controls}>
                  <button type="button" className={styles.control} aria-disabled={atStart} onClick={() => !atStart && act({ type: 'previous' })}>
                    {S.previous}
                  </button>
                  <button type="button" className={`${styles.control} ${styles.controlPrimary}`} aria-disabled={atEnd} onClick={() => !atEnd && act({ type: 'next' })}>
                    {S.next}
                  </button>
                  <button type="button" className={styles.control} aria-disabled={atStart} onClick={() => !atStart && act({ type: 'restart' })}>
                    {S.restart}
                  </button>
                </div>
              </div>
            ) : null}
            <h3 className={styles.stepTitle}>{step.title}</h3>
            <p className={styles.stepText}>{step.text}</p>
            <BasisTag basis={step.basis} />
            <p className={styles.meta}>
              <span className={styles.metaLabel}>{S.inThisStep}</span> {stepNodeLabels(w, step).join(', ')}
              {connections.length ? (
                <>
                  {'. '}
                  {connections.map((c, i) => (
                    <span key={c.edge.id}>
                      {i ? '; ' : ''}
                      {c.from.label} {S.to} {c.to.label}
                      {c.edge.label ? ` (${c.edge.label})` : ''}
                    </span>
                  ))}
                </>
              ) : null}
              .
            </p>
            <p className={styles.meta}>
              <span className={styles.metaLabel}>{S.readSection}</span>{' '}
              <SectionLink entry={w.id} section={step.source} onLeave={onLeave} className={`text-link ${styles.sectionLink}`} />
            </p>
          </div>

          <div className={styles.nodePanel}>
            {selected ? (
              <>
                <p className={styles.kind}>
                  <KindIcon kind={selected.kind} className={styles.kindIcon} />
                  {S.kinds[selected.kind]}
                </p>
                <h3 className={styles.nodeTitle}>{selected.label}</h3>
                <p className={styles.nodeText}>{selected.responsibility}</p>
                {selected.why ? (
                  <p className={styles.nodeText}>
                    <span className={styles.metaLabel}>{S.why}.</span> {selected.why}
                  </p>
                ) : null}
                <p className={styles.metaLabel}>{S.connections}</p>
                <ul className={styles.connections}>
                  {connectionsOf(w, selected.id).map((c) => (
                    <li key={c.edge.id}>
                      {c.direction === 'out' ? S.to : S.from} {c.node.label}
                      {c.edge.label ? ` (${c.edge.label})` : ''}
                    </li>
                  ))}
                </ul>
                <p className={styles.meta}>
                  <span className={styles.metaLabel}>{S.readSection}</span>{' '}
                  <SectionLink entry={w.id} section={selected.source} onLeave={onLeave} className={`text-link ${styles.sectionLink}`} />
                </p>
                <button
                  type="button"
                  className={styles.control}
                  onClick={() => {
                    // The button leaves with the details it closes, so focus goes back to the part that was selected.
                    const part = selected.id;
                    act({ type: 'clear' });
                    root.current?.querySelector<HTMLElement>(`[data-node-id="${CSS.escape(part)}"]`)?.focus();
                  }}
                >
                  {S.clearSelection}
                </button>
              </>
            ) : (
              <p className={styles.hint}>{S.nodeHint}</p>
            )}
          </div>
        </div>
      </div>

      {total > 1 ? (
        <details className={styles.disclosure}>
          <summary className={styles.disclosureSummary}>{S.stepsInOrder}</summary>
          <p className={styles.textViewScenario}>{scenario.label}</p>
          <BasisNote />
          <ol className={styles.stepList}>
            {scenario.steps.map((s, i) => (
              <li key={`${scenario.id}-${i}`} className={styles.stepItem} aria-current={i === state.step ? 'step' : undefined}>
                <p className={styles.stepItemTitle}>
                  {s.title}
                  {i === state.step ? (
                    <span className={styles.currentTag} aria-hidden="true">
                      {S.currentStep}
                    </span>
                  ) : null}
                </p>
                <p className={styles.stepItemText}>{s.text}</p>
                <p className={styles.stepItemMeta}>
                  <BasisTag basis={s.basis} />
                  <SectionLink entry={w.id} section={s.source} onLeave={onLeave} className={`text-link ${styles.sectionLink}`} />
                </p>
              </li>
            ))}
          </ol>
        </details>
      ) : null}

      <Omissions walkthrough={w} />

      <div className="visually-hidden" aria-live="polite">
        {announcement}
      </div>
    </div>
  );
}

export function Omissions({ walkthrough }: { walkthrough: WalkthroughData }) {
  if (!walkthrough.omissions.length) return null;
  return (
    <details className={styles.disclosure}>
      <summary className={styles.disclosureSummary}>{S.notCovered}</summary>
      <ul className={styles.omissionsList}>
        {walkthrough.omissions.map((o) => (
          <li key={o}>{o}</li>
        ))}
      </ul>
    </details>
  );
}
