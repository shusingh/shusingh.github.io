import { Link } from 'react-router-dom';

import { PhotoFrame } from '@/components/PhotoFrame/PhotoFrame';
import { StatusCard } from '@/components/StatusCard/StatusCard';
import { writingEntries } from '@/content/load';

import styles from './Hero.module.css';

function ArrowIcon() {
  return (
    <svg className={styles.arrow} viewBox="0 0 12 12" aria-hidden="true">
      <path d="M3 3h6v6M3 9l6-6" />
    </svg>
  );
}

export function Hero() {
  const latest = writingEntries[0];
  return (
    <section className={styles.hero} aria-labelledby="hero-title">
      <div className={styles.kanjiMotif} aria-hidden="true">
        墨流し
      </div>
      <div className="container">
        <div className={styles.grid}>
          <div>
            <div className={styles.eyebrow}>SDE II · Amazon · Seattle</div>
            <h1 id="hero-title" className={styles.title}>
              Shubham <span className={styles.accent}>Singh</span>
            </h1>
            <p className={styles.role}>
              I build <strong>production agentic AI systems</strong> and the infrastructure they run on at Amazon.
            </p>
            <p className={styles.description}>
              My work cut monthly ticket escalations from <strong>about 50 to 5</strong> and reduced
              control launch times from <strong>20+ weeks to under 2 days</strong>.
            </p>
            <div className={styles.ctas}>
              <a
                className={`${styles.btn} ${styles.btnPrimary}`}
                href="/Shubham_Resume.pdf"
                target="_blank"
                rel="noreferrer"
              >
                View resume
                <ArrowIcon />
              </a>
              <a
                className={`${styles.btn} ${styles.btnSecondary}`}
                href="mailto:shubh.singh.dev@gmail.com"
              >
                Get in touch
              </a>
            </div>
            {latest ? (
              <Link className={styles.latest} to={`/writing/${latest.frontmatter.slug}`}>
                Fresh ink: {latest.frontmatter.title} <span aria-hidden="true">→</span>
              </Link>
            ) : null}
            <p className={styles.hint} aria-hidden="true">
              the ink responds to your cursor
            </p>
          </div>
          <div className={styles.right}>
            <PhotoFrame src="/shubham.jpg" alt="Shubham Singh at Lake Union, Seattle" />
            <StatusCard label="Currently">
              Leading ComplianceIQ at Amazon: a citation-grounded Strands agent that now acts on
              intent through MCP tools, behind audited calls and human approval.
            </StatusCard>
          </div>
        </div>
      </div>
    </section>
  );
}
