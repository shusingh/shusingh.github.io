import styles from './Arrow.module.css';

const PATHS = {
  right: 'M2 8h11.5M9.5 4 13.5 8l-4 4',
  left: 'M14 8H2.5M6.5 4 2.5 8l4 4',
  down: 'M8 2v11.5M4 9.5l4 4 4-4',
  up: 'M8 14V2.5M4 6.5l4-4 4 4',
  out: 'M4.5 11.5 11.5 4.5M5.5 4.5h6v6',
} as const;

/**
 * Arrows drawn as lines rather than glyphs: the text faces' Latin subsets do not carry them,
 * and a drawn arrow matches the site's line weight everywhere. Always decorative.
 */
export function Arrow({ dir = 'right', className }: { dir?: keyof typeof PATHS; className?: string }) {
  return (
    <svg className={`${styles.arrow} ${className ?? ''}`} viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <path d={PATHS[dir]} />
    </svg>
  );
}
