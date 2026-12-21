import { useRef, type ReactNode } from 'react';

import { ArticleNav, type ArticleNavProps } from '@/components/ArticleNav/ArticleNav';
import { Toc } from '@/components/Toc/Toc';
import type { EntryId } from '@/catalog/catalog';
import { ArchitectureSection } from '@/features/architecture/ArchitectureSection';
import { BackLink } from '@/features/discovery/BackLink';
import { ContinueExploring } from '@/features/discovery/ContinueExploring';
import { ReadingTools } from '@/features/reading/ReadingTools';
import { SaveToggle } from '@/features/saved/SaveToggle';
import styles from '@/styles/article.module.css';

interface ArticleLayoutProps {
  /** The entry's catalogue id, for the features that attach to every detail page. */
  id: EntryId;
  back: { to: string; label: string };
  /** Eyebrow, title, lede and facts, set in the main column. */
  header: ReactNode;
  contentsLabel: string;
  nav: ArticleNavProps;
  children: ReactNode;
}

/**
 * The frame of a case study, project page or essay on the page grid: the way back and the contents in the rail,
 * the piece itself in the main column, and the neighbouring pieces at the end.
 */
export function ArticleLayout({ id, back, header, contentsLabel, nav, children }: ArticleLayoutProps) {
  const body = useRef<HTMLDivElement>(null);
  return (
    <article className="container">
      {/* Case studies and projects use the full header width beneath the back link; essays keep the rail. */}
      <div className={`layout ${styles.top} ${back.to === '/writing' ? '' : 'wide-entry'}`}>
        <div className="layout-rail">
          <BackLink id={id} back={back} className={styles.back} />
          <div className={styles.resumeSlot} data-resume-slot="" />
        </div>
        <header className={`layout-main ${styles.header}`}>
          {header}
          <div className={styles.entryTools}>
            <SaveToggle id={id} />
            <ReadingTools id={id} />
          </div>
        </header>
      </div>
      <div className={`layout ${styles.columns}`}>
        <aside className={`layout-rail ${styles.aside}`}>
          <Toc source={body} label={contentsLabel} />
        </aside>
        <div ref={body} className="layout-main">
          <div className={styles.tocInline}>
            <Toc source={body} label={contentsLabel} inline />
          </div>
          <ArchitectureSection id={id} />
          {children}
          <ContinueExploring id={id} avoid={[nav.prev?.to, nav.next?.to].filter((to): to is string => Boolean(to))} />
          <ArticleNav {...nav} />
        </div>
      </div>
    </article>
  );
}
