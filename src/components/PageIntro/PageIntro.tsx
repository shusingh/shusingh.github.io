import type { ReactNode } from 'react';

import styles from './PageIntro.module.css';

interface PageIntroProps {
  eyebrow: string;
  title: ReactNode;
  lede?: ReactNode;
  children?: ReactNode;
  id?: string;
}

/** The opening of an index or simple page: a label in the rail, the title and a line or two about the page in the main column. */
export function PageIntro({ eyebrow, title, lede, children, id = 'page-title' }: PageIntroProps) {
  return (
    <header className={`layout ${styles.intro}`}>
      <p className={`layout-rail ${styles.eyebrow}`}>
        {eyebrow}
      </p>
      <div className="layout-main">
        <h1 id={id} className={styles.title}>
          {title}
        </h1>
        {lede ? <p className={styles.lede}>{lede}</p> : null}
        {children}
      </div>
    </header>
  );
}

/** Quiet links under an intro's lede, to related places such as the topic directory or a feed. */
export function PageIntroLinks({ children }: { children: ReactNode }) {
  return <p className={styles.links}>{children}</p>;
}
