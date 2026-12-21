import { useEffect, useState, type RefObject } from 'react';
import { useLocation } from 'react-router-dom';

import { onAnchorClick } from '@/lib/scroll';
import { inPageHref } from '@/lib/useInPageHref';

import styles from './Toc.module.css';

interface Heading {
  id: string;
  text: string;
}

const sameHeadings = (a: Heading[], b: Heading[]) => a.length === b.length && a.every((h, i) => h.id === b[i].id && h.text === b[i].text);

/**
 * Contents for a long piece, read from its h2 headings once it has rendered, and read again when the body
 * changes (a case study switching between its overview and the full article).
 * In the margin it marks the section in view; inline (small screens) it folds away until opened.
 */
export function Toc({ source, label = 'Contents', inline }: { source: RefObject<HTMLElement | null>; label?: string; inline?: boolean }) {
  const [headings, setHeadings] = useState<Heading[]>([]);
  const [current, setCurrent] = useState<string>('');
  const [version, setVersion] = useState(0);
  const { pathname } = useLocation();

  useEffect(() => {
    const root = source.current;
    if (!root) return;
    let frame = 0;
    const observer = new MutationObserver(() => {
      if (!frame) frame = requestAnimationFrame(() => {
        frame = 0;
        setVersion((v) => v + 1);
      });
    });
    observer.observe(root, { childList: true, subtree: true });
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [source]);

  useEffect(() => {
    const root = source.current;
    if (!root) return;
    const els = Array.from(root.querySelectorAll<HTMLHeadingElement>('h2[id]'));
    const next = els.map((el) => ({ id: el.id, text: el.textContent ?? '' }));
    setHeadings((prev) => (sameHeadings(prev, next) ? prev : next));
    setCurrent((id) => (els.some((el) => el.id === id) ? id : ''));
    if (els.length < 3 || inline) return;
    // The current section is the last heading above 30% of the window; at the very bottom, the last one.
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = window.innerHeight * 0.3;
      const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      let id = '';
      for (const el of els) {
        if (el.getBoundingClientRect().top <= line) id = el.id;
        else break;
      }
      setCurrent(atEnd ? els[els.length - 1].id : id);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      cancelAnimationFrame(frame);
    };
  }, [source, inline, version]);

  if (headings.length < 3) return null;

  const list = (
    <ol className={styles.list}>
      {headings.map((h, i) => (
        <li key={h.id}>
          <a
            href={inPageHref(h.id, pathname)}
            onClick={onAnchorClick(h.id)}
            className={`${styles.item} ${current === h.id ? styles.current : ''}`}
            aria-current={current === h.id ? 'location' : undefined}
          >
            <span className={styles.num} aria-hidden="true">
              {String(i + 1).padStart(2, '0')}
            </span>
            <span>{h.text}</span>
          </a>
        </li>
      ))}
    </ol>
  );

  if (inline) {
    return (
      <details className={styles.inline}>
        <summary className={styles.summary}>
          {label}
          <span className={styles.summaryCount}>{headings.length} sections</span>
        </summary>
        <nav aria-label={label}>{list}</nav>
      </details>
    );
  }

  return (
    <nav className={styles.toc} aria-label={label}>
      <p className={styles.label}>{label}</p>
      {list}
    </nav>
  );
}
