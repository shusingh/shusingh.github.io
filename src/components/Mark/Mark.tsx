import styles from './Mark.module.css';

/** Bold Angles. The tab icon uses slightly heavier chevrons at small sizes. */
export function Mark({ className }: { className?: string }) {
  return (
    <svg className={`${styles.mark} ${className ?? ''}`} viewBox="0 0 32 32" width={26} height={26} aria-hidden="true">
      <path
        d="M10 8.3 L2.9 16 L10 23.7 M22 8.3 L29.1 16 L22 23.7"
        fill="none"
        stroke="var(--paper)"
        strokeWidth={3.05}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={16} cy={16} r={4.65} fill="var(--shu)" />
    </svg>
  );
}
