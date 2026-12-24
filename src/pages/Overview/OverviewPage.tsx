import { Link } from 'react-router-dom';

import { Arrow } from '@/components/Arrow/Arrow';
import { CopyEmail } from '@/components/CopyEmail/CopyEmail';
import { HOME, outcomes } from '@/content/pages/home';
import { mailto, SITE } from '@/content/site';
import { asset } from '@/lib/asset';
import { usePageMeta } from '@/lib/usePageMeta';

import styles from './OverviewPage.module.css';

const projects = [
  [
    'switchyard',
    'Switchyard',
    'Routing prompts to reuse cached work cut median time to first token from 3.9 s to 241 ms on four vLLM replicas.',
  ],
  ['roundhouse', 'Roundhouse', 'Restoring a Firecracker snapshot cut sandbox startup from 730 ms to 108 ms.'],
  [
    'waymark',
    'Waymark',
    'A local memory tool that lets agents search notes and trace answers back to the original documents.',
  ],
];

export function OverviewPage() {
  usePageMeta({ title: 'Profile', description: HOME.intro });
  return (
    <article className={`container ${styles.page}`}>
      <header className={styles.header}>
        <div>
          <h1>{SITE.name}</h1>
          <p className={styles.role}>{HOME.role}</p>
          <p className={styles.summary}>
            I build AI systems on AWS. My team helps risk managers find the policy behind a decision and
            launch regulatory controls with human review.
          </p>
        </div>
        <div className={styles.contact}>
          <a className={styles.pdf} href={asset(SITE.resumePdf)} download>
            Download resume <Arrow dir="down" />
          </a>
          <Link className="text-link" to="/resume">
            Read online
          </Link>
          <span className={styles.email}>
            <a className="text-link" href={mailto}>
              {SITE.email}
            </a>
            <CopyEmail beside />
          </span>
          <a className="text-link" href={SITE.links.github}>
            GitHub
          </a>
          <a className="text-link" href={SITE.links.linkedin}>
            LinkedIn
          </a>
        </div>
      </header>
      <section className={styles.section}>
        <h2>At Amazon</h2>
        <div className={styles.results}>
          {outcomes.map(({ slug, metric, label, detail }) => (
            <Link key={slug} to={`/work/${slug}`} className={styles.result}>
              <span className={styles.number}>{metric}</span>
              <span className={styles.heading}>
                {label} <Arrow />
              </span>
              <span>{detail}</span>
            </Link>
          ))}
        </div>
      </section>
      <section className={styles.section}>
        <h2>Independent work</h2>
        {projects.map(([slug, title, text]) => (
          <Link to={`/projects/${slug}`} key={slug} className={styles.project}>
            <span className={styles.heading}>
              {title} <Arrow />
            </span>
            <span>{text}</span>
          </Link>
        ))}
      </section>
      <section className={styles.section}>
        <h2>Core technologies</h2>
        <p>
          Go, Python, Java, TypeScript, SQL, Bedrock, vLLM, OpenSearch, Step Functions, DynamoDB, PySpark and React.
        </p>
      </section>
    </article>
  );
}
