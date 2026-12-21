import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

import { Arrow } from '@/components/Arrow/Arrow';
import { usePageMeta } from '@/lib/usePageMeta';

import { NOT_FOUND_STRINGS as S } from './constants';
import styles from './NotFound.module.css';

interface NotFoundPageProps {
  /** The rail label, page title, heading and text; the general "page not found" wording by default. */
  code?: string;
  pageTitle?: string;
  title?: string;
  body?: ReactNode;
  /** Further ways on, listed between the text and the links home and to the topics. */
  links?: { to: string; label: string }[];
  /** Names the list of further links for assistive technology. */
  linksLabel?: string;
}

export function NotFoundPage({ code = S.code, pageTitle = S.pageTitle, title = S.title, body = S.body, links, linksLabel }: NotFoundPageProps) {
  usePageMeta({ title: pageTitle, noIndex: true });
  return (
    <div className="container">
      <div className={`layout ${styles.page}`}>
        <p className={`layout-rail ${styles.code}`}>{code}</p>
        <div className="layout-main">
          <h1 className={styles.title}>{title}</h1>
          <p className={styles.body}>{body}</p>
          {links?.length ? (
            <ul className={styles.more} aria-label={linksLabel}>
              {links.map((l) => (
                <li key={l.to}>
                  <Link to={l.to} className="text-link">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          ) : null}
          <p className={styles.actions}>
            <Link to="/" className={styles.home}>
              <Arrow dir="left" />
              {S.home}
            </Link>
            <Link to="/topics" className={styles.home}>
              {S.topics}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
