import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';

import { InkMark } from '@/components/InkMark/InkMark';
import { projectEntries } from '@/content/load';

import styles from './Nav.module.css';

/* Projects sits between Work and Writing as a dropdown, not a plain link. */
const navItemsBeforeProjects = [{ to: '/work', label: 'Work' }] as const;
const navItemsAfterProjects = [
  { to: '/writing', label: 'Writing' },
  { to: '/about', label: 'About' },
  { to: '/now', label: 'Now' },
] as const;

/* One Line leads the menu, then Jotdown, then the trip planner; the rest keep the projects-page order. */
const pinnedSlugs = ['one-line', 'jotdown', 'trip-planner'];
function pinnedRank(slug: string): number {
  const index = pinnedSlugs.indexOf(slug);
  return index === -1 ? pinnedSlugs.length : index;
}
const liveProjects = projectEntries
  .filter((entry) => entry.frontmatter.liveUrl)
  .sort((a, b) => pinnedRank(a.frontmatter.slug) - pinnedRank(b.frontmatter.slug));

function isPlainLeftClick(event: MouseEvent<HTMLAnchorElement>): boolean {
  return event.button === 0 && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey;
}

function scrollToPageTop() {
  window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
}

function ProjectsDropdown() {
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const openedByHover = useRef(false);
  const rootRef = useRef<HTMLLIElement>(null);
  const closeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Navigating anywhere closes the menu.
  useEffect(() => {
    setOpen(false);
  }, [location]);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false);
    }
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  // Clear any pending close on unmount so it can't fire against a stale root.
  useEffect(() => {
    return () => {
      if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current);
    };
  }, []);

  function cancelScheduledClose() {
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
  }

  // A short delay absorbs the gap between the trigger and the menu, so
  // crossing it doesn't register as leaving before the menu opens below.
  function scheduleClose() {
    cancelScheduledClose();
    closeTimeoutRef.current = setTimeout(() => setOpen(false), 150);
  }

  const onProjectsPage = location.pathname.startsWith('/projects');

  return (
    <li
      className={styles.dropdownRoot}
      ref={rootRef}
      onPointerEnter={(event) => {
        if (event.pointerType !== 'mouse') return;
        cancelScheduledClose();
        if (!open) {
          openedByHover.current = true;
          setOpen(true);
        }
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === 'mouse') scheduleClose();
      }}
    >
      <button
        type="button"
        className={onProjectsPage || open ? `${styles.link} ${styles.active}` : styles.link}
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => {
          // A mouse click following hover should keep the shortcuts visible.
          setOpen(!open || openedByHover.current);
          openedByHover.current = false;
        }}
      >
        Projects
        <span aria-hidden="true" className={open ? `${styles.chev} ${styles.chevOpen}` : styles.chev}>
          ▾
        </span>
      </button>
      {open ? (
        <ul className={styles.dropdown} role="menu" aria-label="Projects">
          <li role="none" className={styles.dropdownLabel}>
            Live
          </li>
          {liveProjects.map((entry) => (
            <li role="none" key={entry.frontmatter.slug}>
              <a
                role="menuitem"
                className={styles.dropdownItem}
                href={entry.frontmatter.liveUrl}
                target="_blank"
                rel="noreferrer"
              >
                {entry.frontmatter.title}
                <span aria-hidden="true">↗</span>
              </a>
            </li>
          ))}
          <li role="none" aria-hidden="true" className={styles.dropdownRule} />
          <li role="none">
            <Link role="menuitem" className={styles.dropdownCta} to="/projects">
              All projects
              <span aria-hidden="true">→</span>
            </Link>
          </li>
        </ul>
      ) : null}
    </li>
  );
}

export function Nav() {
  const location = useLocation();

  const [expanded, setExpanded] = useState(false);
  const mobile = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!expanded) return;
    function outside(event: Event) {
      if (!mobile.current?.contains(event.target as Node)) setExpanded(false);
    }
    function close() {
      setExpanded(false);
    }
    const desktop = window.matchMedia('(min-width: 901px)');
    desktop.addEventListener('change', close);
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    window.addEventListener('popstate', close);
    return () => {
      desktop.removeEventListener('change', close);
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
      window.removeEventListener('popstate', close);
    };
  }, [expanded]);
  function handleSamePageClick(event: MouseEvent<HTMLAnchorElement>, to: string) {
    if (!isPlainLeftClick(event)) return;
    if (location.pathname !== to || location.search || location.hash) return;
    event.preventDefault();
    scrollToPageTop();
  }

  return (
    <nav className={styles.nav} aria-label="Primary navigation">
      <div className={styles.inner}>
        <Link
          className={styles.logo}
          to="/"
          aria-label="Shubham Singh home"
          onClick={(event) => handleSamePageClick(event, '/')}
        >
          <InkMark className={styles.logoMark} />
          <span>Shubham Singh</span>
        </Link>
        <div className={styles.right}>
          <ul className={styles.links}>
            {navItemsBeforeProjects.map((item) => (
              <li key={item.to}>
                <NavLink
                  className={({ isActive }) => (isActive ? `${styles.link} ${styles.active}` : styles.link)}
                  to={item.to}
                  onClick={(event) => handleSamePageClick(event, item.to)}
                >
                  {item.label}
                </NavLink>
              </li>
            ))}
            <ProjectsDropdown />
            {navItemsAfterProjects.map((item) => (
              <li key={item.to}>
                <NavLink
                  className={({ isActive }) => (isActive ? `${styles.link} ${styles.active}` : styles.link)}
                  to={item.to}
                  onClick={(event) => handleSamePageClick(event, item.to)}
                >
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
          <a
            className={styles.resume}
            href="/Shubham_Resume.pdf"
            target="_blank"
            rel="noreferrer"
            aria-label="Resume (opens in new tab)"
          >
            Resume
            <span aria-hidden="true">↗</span>
          </a>
          <div
            ref={mobile}
            className={styles.mobile}
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                setExpanded(false);
                trigger.current?.focus();
              }
            }}
          >
            <button
              className={styles.menu}
              ref={trigger}
              aria-expanded={expanded}
              aria-controls="mobile-links"
              onClick={() => setExpanded(!expanded)}
            >
              {expanded ? 'Close' : 'Menu'}
            </button>
            <div id="mobile-links" className={styles.mobileLinks} hidden={!expanded}>
              {[...navItemsBeforeProjects, { to: '/projects', label: 'Projects' }, ...navItemsAfterProjects].map(
                ({ to, label }) => (
                  <NavLink
                    key={to}
                    to={to}
                    onClick={(event) => {
                      setExpanded(false);
                      handleSamePageClick(event, to);
                    }}
                  >
                    {label}
                  </NavLink>
                )
              )}
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
}
