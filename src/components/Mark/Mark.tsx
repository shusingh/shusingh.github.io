import styles from './Mark.module.css';

/**
 * The site's mark, "a grain at rest": an open book drawn as one stroke with a single vermilion grain resting
 * on it. Decorative; the link around it carries the name. The favicon (src/assets/favicon.svg) is the tab variant.
 */
export function Mark({ className }: { className?: string }) {
  return (
    <svg className={`${styles.mark} ${className ?? ''}`} viewBox="0 0 32 32" width={26} height={26} aria-hidden="true">
      <path d="M3 19.4 C9.6 19.4 11.2 23.9 16 23.9 S22.4 19.4 29 19.4" fill="none" stroke="var(--paper)" strokeWidth={2.7} strokeLinecap="round" />
      <circle className={styles.grain} cx={16} cy={15.6} r={4.6} fill="var(--shu)" />
    </svg>
  );
}
