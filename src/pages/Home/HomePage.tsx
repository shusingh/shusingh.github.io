import { useLayoutEffect, type ReactNode } from 'react';
import { Link } from 'react-router-dom';

import { Arrow } from '@/components/Arrow/Arrow';
import { CopyEmail } from '@/components/CopyEmail/CopyEmail';
import { EssayList, EssayRow } from '@/components/EssayList/EssayList';
import { ParticleField } from '@/components/ParticleField/ParticleField';
import { ProjectRow } from '@/components/ProjectRow/ProjectRow';
import { WorkRow } from '@/components/WorkRow/WorkRow';
import { projectEntries, workEntries, writingEntries } from '@/content/load';
import { HOME, outcomes } from '@/content/pages/home';
import { mailto, SITE } from '@/content/site';
import { gatherName } from '@/effects/name';
import { onAnchorClick } from '@/lib/scroll';
import { useInPageHref } from '@/lib/useInPageHref';
import { usePageMeta } from '@/lib/usePageMeta';
import { FORMS } from '@/particles/forms';

import { HOME_STRINGS as S } from './constants';
import styles from './HomePage.module.css';

interface SectionProps {
  id: string;
  title: string;
  meta: string;
  link: { to: string; label: string };
  /** The entries start with less space above their first line (essays, the now list), so the head starts higher to stay level. */
  compact?: boolean;
  children: ReactNode;
}

/** A home section on the page grid: its name, a line about it and the way to the full index in the rail; the entries in the main column. */
function Section({ id, title, meta, link, compact, children }: SectionProps) {
  return (
    <section id={id} className={`container ${styles.section}`} aria-labelledby={`${id}-title`}>
      <div className="layout">
        <header className={`layout-rail ${styles.sectionHead} ${compact ? styles.sectionHeadCompact : ''}`}>
          <h2 id={`${id}-title`} className={styles.sectionTitle}>
            {title}
          </h2>
          <p className={styles.sectionMeta}>{meta}</p>
          <Link to={link.to} className={styles.sectionLink}>
            {link.label}
            <Arrow />
          </Link>
        </header>
        <div className="layout-main">{children}</div>
      </div>
    </section>
  );
}

export function HomePage() {
  usePageMeta();
  // The name gathers from symbols once per session (src/effects/name.ts); the heading stays in the document.
  useLayoutEffect(gatherName, []);
  const workHref = useInPageHref('work');
  const featuredWork = workEntries.filter((e) => e.frontmatter.featured).slice(0, 3);
  const featuredProjects = projectEntries.filter((e) => e.frontmatter.featured).slice(0, 3);
  const latest = writingEntries.slice(0, 4);

  return (
    <>
      <section className={styles.hero} aria-labelledby="hero-title">
        <div className={styles.heroText}>
          <h1 id="hero-title" className={styles.name}>
            {SITE.name}
          </h1>
          <p className={styles.role}>{HOME.role}</p>
          <p className={styles.intro}>{HOME.intro}</p>
          <div className={styles.ctas}>
            <a href={workHref} className={styles.primary} onClick={onAnchorClick('work')}>
              {S.seeWork}
              <Arrow dir="down" />
            </a>
            <Link to="/overview" className={styles.secondary}>Profile</Link>
            <a href={mailto} className={`text-link ${styles.contact}`}>
              {S.contact}
            </a>
            <CopyEmail className={styles.copyEmail} />
          </div>
          <div className={styles.outcomes}>
            {outcomes.slice(0, 3).map(({ slug, metric, label }) => (
              <Link key={slug} to={`/work/${slug}`}>
                <span>{metric}</span>
                {label}
              </Link>
            ))}
          </div>
          {latest[0] ? (
            <p className={styles.latest}>
              <span className={styles.latestLabel}>{S.latest}</span>
              <Link to={`/writing/${latest[0].frontmatter.slug}`} className={styles.latestLink}>
                {latest[0].frontmatter.title} <Arrow />
              </Link>
            </p>
          ) : null}
        </div>
        <div data-hero-art="" className={styles.heroArt}>
          <div className={styles.glow} aria-hidden="true" />
          <ParticleField skipIntro forms={FORMS} className={styles.field} />
        </div>
      </section>

      <Section id="work" title={S.work.title} meta={S.work.meta} link={{ to: '/work', label: S.work.all(workEntries.length) }}>
        <div className={styles.list}>
          {featuredWork.map(({ frontmatter }, i) => (
            <WorkRow key={frontmatter.slug} work={frontmatter} lead={i === 0} />
          ))}
        </div>
      </Section>

      <Section id="projects" title={S.projects.title} meta={S.projects.meta} link={{ to: '/projects', label: S.projects.all(projectEntries.length) }}>
        <div className={styles.list}>
          {featuredProjects.map(({ frontmatter }) => (
            <ProjectRow key={frontmatter.slug} project={frontmatter} />
          ))}
        </div>
      </Section>

      <Section id="writing" compact title={S.writing.title} meta={S.writing.meta} link={{ to: '/writing', label: S.writing.all(writingEntries.length) }}>
        <div className={styles.list}>
          <EssayList>
            {latest.map(({ frontmatter }) => (
              <EssayRow key={frontmatter.slug} essay={frontmatter} />
            ))}
          </EssayList>
        </div>
      </Section>

      <Section id="now" compact title={S.now.title} meta={S.now.meta(SITE.nowDate) + ` · ${SITE.nowPlace}`} link={{ to: '/now', label: S.now.all }}>
        <dl className={styles.now}>
          {HOME.now.map((entry) => (
            <div key={entry.label} className={styles.nowItem}>
              <dt>{entry.label}</dt>
              <dd>{entry.value}</dd>
            </div>
          ))}
        </dl>
      </Section>
    </>
  );
}
