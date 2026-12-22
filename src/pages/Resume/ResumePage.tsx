import { Link } from 'react-router-dom';

import { Arrow } from '@/components/Arrow/Arrow';
import { RESUME } from '@/content/pages/resume';
import { SITE } from '@/content/site';
import { asset } from '@/lib/asset';
import { usePageMeta } from '@/lib/usePageMeta';

import { RESUME_STRINGS as S } from './constants';
import styles from './Resume.module.css';

export function ResumePage() {
  usePageMeta({ title: S.pageTitle, description: S.metaDescription });
  const e = RESUME.employer;
  return (
    <div className={`container ${styles.page}`}>
      <header className={`layout ${styles.header}`}>
        <div className={`layout-rail ${styles.headerRail}`}>
          <p className={styles.eyebrow}>
            {S.eyebrow}
          </p>
          <div className={styles.download}>
            <a className={styles.pdf} href={asset(SITE.resumePdf)} download>
              {S.pdf}
              <Arrow dir="down" />
            </a>
            <p className={styles.pdfNote}>{S.pdfNote}</p>
            <Link to="/overview" className="text-link">Profile</Link>
          </div>
        </div>
        <div className={`layout-main ${styles.headerMain}`}>
          <h1 className={styles.title}>{SITE.name}</h1>
          <p className={styles.summary}>{RESUME.summary}</p>
          <ul className={styles.contact}>
            {RESUME.contact.map((c) => (
              <li key={c.label}>
                {c.href?.startsWith('http') ? (
                  <a href={c.href} target="_blank" rel="noreferrer">
                    {c.label}
                    <span className="visually-hidden">{S.newTab}</span>
                  </a>
                ) : c.href ? (
                  <a href={c.href}>{c.label}</a>
                ) : (
                  c.label
                )}
              </li>
            ))}
          </ul>
        </div>
      </header>

      <section id="experience" className={`layout ${styles.section}`} aria-labelledby="r-exp">
        <h2 id="r-exp" className={`layout-rail ${styles.sectionTitle}`}>
          {S.experience}
        </h2>
        <div className="layout-main">
          <div className={styles.employer}>
            <h3 className={styles.employerName}>{e.name}</h3>
            <p className={styles.employerMeta}>
              {e.place} · {e.period}
            </p>
            <p className={styles.roles}>{e.roles}</p>
          </div>
          {RESUME.groups.map((g) => (
            <div key={g.title} className={styles.group}>
              <h4 className={styles.groupTitle}>
                {g.title}
                <span className={styles.stack}>{g.stack}</span>
              </h4>
              <ul className={styles.items}>
                {g.items.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section id="projects" className={`layout ${styles.section}`} aria-labelledby="r-proj">
        <h2 id="r-proj" className={`layout-rail ${styles.sectionTitle}`}>
          {S.projects}
        </h2>
        <ul className={`layout-main ${styles.projects}`}>
          {RESUME.projects.map((p) => (
            <li key={p.title} className={styles.project}>
              <h3 className={styles.projectTitle}>
                <Link to={p.to}>{p.title}</Link>
                <span className={styles.stack}>
                  {p.stack} · {p.year}
                </span>
              </h3>
              <p>{p.text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section id="skills" className={`layout ${styles.section}`} aria-labelledby="r-skills">
        <h2 id="r-skills" className={`layout-rail ${styles.sectionTitle}`}>
          {S.skills}
        </h2>
        <dl className={`layout-main ${styles.skills}`}>
          {RESUME.skills.map((s) => (
            <div key={s.label}>
              <dt>{s.label}</dt>
              <dd>{s.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section id="education" className={`layout ${styles.section}`} aria-labelledby="r-edu">
        <h2 id="r-edu" className={`layout-rail ${styles.sectionTitle}`}>
          {S.education}
        </h2>
        <div className="layout-main">
          {RESUME.education.map((ed) => (
            <p key={ed.school} className={styles.education}>
              <span>
                <strong>{ed.school}</strong>: {ed.degree}
              </span>
              <span className={styles.period}>{ed.period}</span>
            </p>
          ))}
        </div>
      </section>
    </div>
  );
}
