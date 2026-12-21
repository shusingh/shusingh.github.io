import type { Walkthrough } from '@/data/types';

import styles from './Architecture.module.css';
import { ARCHITECTURE_STRINGS as S } from './constants';
import { Legend } from './Legend';
import { Schematic } from './Schematic';
import { BasisTag } from './Walkthrough';
import { headingText } from './walkthroughs';

/** The static version for paper: the plain schematic, its legend, every scenario's steps in order, and the omissions. Shown only in print. */
export function PrintVersion({ walkthrough: w }: { walkthrough: Walkthrough }) {
  return (
    <div className={styles.print}>
      <Schematic walkthrough={w} />
      <Legend walkthrough={w} interactive={false} />
      {w.scenarios.map((scenario) => (
        <div key={scenario.id} className={styles.printScenario}>
          <h3 className={styles.textViewTitle}>
            {scenario.label}
            {scenario.kind === 'failure' ? <span className={styles.chipTag}>{S.failure}</span> : null}
          </h3>
          <ol className={styles.stepList}>
            {scenario.steps.map((s, i) => (
              <li key={i} className={styles.stepItem}>
                <p className={styles.stepItemTitle}>{s.title}</p>
                <p className={styles.stepItemText}>{s.text}</p>
                <p className={styles.stepItemMeta}>
                  <BasisTag basis={s.basis} />
                  {headingText(w.id, s.source) ? (
                    <span>
                      {S.readSection} {headingText(w.id, s.source)}
                    </span>
                  ) : null}
                </p>
              </li>
            ))}
          </ol>
        </div>
      ))}
      {w.omissions.length ? (
        <div className={styles.printScenario}>
          <h3 className={styles.textViewTitle}>{S.notCovered}</h3>
          <ul className={styles.omissionsList}>
            {w.omissions.map((o) => (
              <li key={o}>{o}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
