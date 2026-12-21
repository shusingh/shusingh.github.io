import type { NodeKind, Walkthrough } from '@/data/types';

import styles from './Architecture.module.css';
import { ARCHITECTURE_STRINGS as S } from './constants';
import { KindIcon } from './KindIcon';

/**
 * What the schematic's icons, arrows and emphasis mean, as one wrapped row; only the kinds this walkthrough uses.
 * On paper it also explains the two step labels, which on screen sit with the steps in order.
 */
export function Legend({ walkthrough, interactive = true }: { walkthrough: Walkthrough; interactive?: boolean }) {
  const kinds = [...new Set(walkthrough.nodes.map((n) => n.kind))] as NodeKind[];
  return (
    <div className={styles.legend}>
      <p className="visually-hidden">{S.legend}</p>
      <ul className={styles.legendList}>
        {kinds.map((kind) => (
          <li key={kind} className={styles.legendItem}>
            <span className={styles.legendBadge}>
              <KindIcon kind={kind} className={styles.badgeIcon} />
            </span>
            {S.kinds[kind]}
          </li>
        ))}
        <li className={styles.legendItem}>
          <svg className={styles.legendArrow} viewBox="0 0 28 10" aria-hidden="true" focusable="false">
            <path d="M1 5h20" />
            <path className={styles.legendArrowHead} d="M19 1l8 4-8 4z" />
          </svg>
          {S.legendArrow}
        </li>
        {interactive ? (
          <>
            <li className={styles.legendItem}>
              <span className={styles.legendSwatch} data-emphasis="active" aria-hidden="true" />
              {S.legendActive}
            </li>
            <li className={styles.legendItem}>
              <span className={styles.legendSwatch} data-emphasis="selected" aria-hidden="true" />
              {S.legendSelected}
            </li>
          </>
        ) : null}
      </ul>
      {interactive ? null : <BasisNote />}
    </div>
  );
}

/** What "Described in the article" and "Simplified explanation" mean. */
export function BasisNote() {
  return (
    <p className={styles.legendBasis}>
      <span className={styles.basis} data-basis="described">
        {S.described}
      </span>{' '}
      {S.legendDescribed}{' '}
      <span className={styles.basis} data-basis="conceptual">
        {S.conceptual}
      </span>{' '}
      {S.legendConceptual}
    </p>
  );
}
