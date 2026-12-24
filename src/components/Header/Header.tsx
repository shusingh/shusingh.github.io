import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';

import { Mark } from '@/components/Mark/Mark';
import { mailto, SITE } from '@/content/site';
import { SearchButton } from '@/features/search/SearchButton';
import { activeOverlay, claimOverlay, onOverlayChange, releaseOverlay } from '@/lib/overlay';

import { HEADER_STRINGS as S } from './constants';
import styles from './Header.module.css';
import { ResumeLink } from './ResumeLink';
import { ThemeToggle } from './ThemeToggle';

export function Header() {
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const sheet = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Any navigation closes the menu, including a tap on the page you are already on.
  useEffect(() => setOpen(false), [location.key]);

  useEffect(() => {
    if (!open) return;
    // The menu holds the shared overlay while open, and closes when another surface (search) takes it over.
    claimOverlay('menu');
    const offOverlay = onOverlayChange(() => activeOverlay() !== 'menu' && setOpen(false));
    // preventScroll here too: Chrome otherwise scrolls the page under the fixed sheet to "reveal" the link.
    sheet.current?.querySelector<HTMLAnchorElement>('a')?.focus({ preventScroll: true });
    // While the menu covers the page, the page underneath is out of reach for focus and screen readers.
    const behind = [document.getElementById('main'), document.querySelector('footer')].filter(Boolean) as HTMLElement[];
    behind.forEach((el) => el.setAttribute('inert', ''));
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        // The button sits in the sticky header; without preventScroll the scroll padding makes the page jump to reveal it.
        button.current?.focus({ preventScroll: true });
      }
    };
    const wide = window.matchMedia('(min-width: 861px)');
    const onWide = () => wide.matches && setOpen(false);
    document.addEventListener('keydown', onKey);
    wide.addEventListener('change', onWide);
    document.body.style.overflow = 'hidden';
    return () => {
      offOverlay();
      releaseOverlay('menu');
      behind.forEach((el) => el.removeAttribute('inert'));
      document.removeEventListener('keydown', onKey);
      wide.removeEventListener('change', onWide);
      document.body.style.overflow = '';
    };
  }, [open]);

  const navClass = ({ isActive }: { isActive: boolean }) => (isActive ? `${styles.link} ${styles.active}` : styles.link);
  const close = () => setOpen(false);

  return (
    <>
      <header className={`${styles.header} ${scrolled || open ? styles.scrolled : ''}`}>
        <div className={`container ${styles.inner}`}>
          <Link to="/" className={styles.brand} aria-label={S.home}>
            <Mark className={styles.mark} />
            <span className={styles.name}>{SITE.name}</span>
          </Link>

          <nav className={styles.nav} aria-label={S.nav}>
            <ul className={styles.links}>
              {S.items.map((item) => (
                <li key={item.to}>
                  <NavLink to={item.to} className={navClass}>
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
            <ResumeLink to="/resume" label={S.resume} activeClassName={styles.resumeActive} />
          </nav>

          <SearchButton />
          <ThemeToggle />

          <button
            ref={button}
            type="button"
            className={styles.menuButton}
            aria-expanded={open}
            aria-controls="site-menu"
            onClick={() => setOpen((v) => !v)}
          >
            <span className={styles.menuIcon} data-open={open} aria-hidden="true">
              <span />
              <span />
            </span>
            <span className={styles.menuLabel}>{open ? S.close : S.menu}</span>
          </button>
        </div>
      </header>

      {/* The sheet sits outside the header: the header's blur would otherwise become its containing block. */}
      <div id="site-menu" ref={sheet} className={styles.sheet} hidden={!open}>
        <div className="container">
          <nav aria-label={S.menuLabel}>
            <ul className={styles.sheetLinks}>
              {[...S.items, { to: '/resume', label: S.resume }].map((item) => (
                <li key={item.to}>
                  <NavLink to={item.to} onClick={close} className={({ isActive }) => `${styles.sheetLink} ${isActive ? styles.sheetActive : ''}`}>
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
          <p className={styles.sheetLabel}>{S.elsewhere}</p>
          <ul className={styles.sheetMeta}>
            <li>
              <a href={SITE.links.github} target="_blank" rel="noreferrer">
                GitHub<span className="visually-hidden"> (opens in a new tab)</span>
              </a>
            </li>
            <li>
              <a href={SITE.links.linkedin} target="_blank" rel="noreferrer">
                LinkedIn<span className="visually-hidden"> (opens in a new tab)</span>
              </a>
            </li>
            <li>
              <a href={mailto}>Email</a>
            </li>
          </ul>
        </div>
      </div>
    </>
  );
}
