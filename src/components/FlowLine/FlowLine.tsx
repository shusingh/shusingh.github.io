import { Arrow } from '@/components/Arrow/Arrow';
import type { WorkDiagramSpec } from '@/content/types';

import styles from './FlowLine.module.css';

/**
 * The one-line system sketch from an entry's frontmatter, e.g. "router → BM25 and/or kNN → answer".
 * Each joiner travels with the node after it, so a wrapped line never strands an arrow at a line end.
 */
export function FlowLine({ nodes, separator = '→', separators, caption, size = 'small' }: WorkDiagramSpec & { size?: 'small' | 'large' }) {
  return (
    <div className={`${styles.flow} ${size === 'large' ? styles.large : ''}`}>
      <p className={styles.line}>
        {nodes.map((node, i) => {
          const sep = i > 0 ? (separators?.[i - 1] ?? separator) : null;
          return (
            <span key={`${node}-${i}`} className={styles.unit}>
              {sep ? (
                <>
                  <span className={styles.sep} aria-hidden="true">
                    {sep === '→' ? <Arrow /> : sep}
                  </span>
                  <span className="visually-hidden">{sep === '+' ? ' and ' : ' then '}</span>
                </>
              ) : null}
              <span className={styles.node}>{node}</span>
            </span>
          );
        })}
      </p>
      {caption && size === 'large' ? <p className={styles.caption}>{caption}</p> : null}
    </div>
  );
}
