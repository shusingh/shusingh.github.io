import { Arrow } from '@/components/Arrow/Arrow';
import { CopyEmail } from '@/components/CopyEmail/CopyEmail';
import { Mark } from '@/components/Mark/Mark';
import { SceneControl } from '@/components/PondArt/PondArt';
import { mailto, SITE } from '@/content/site';
import { asset } from '@/lib/asset';
import { SITE_ORIGIN } from '@/lib/site';
import { scrollToId } from '@/lib/scroll';
import { mountShore } from '@/particles/shore';

import { FOOTER_STRINGS as S } from './constants';
import styles from './Footer.module.css';

export function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={`container layout ${styles.inner}`}>
        <div className={`layout-rail ${styles.rail}`}>
          <Mark className={styles.mark} />
          <p className={styles.copyright}>{S.copyright}</p>
        </div>
        <div className="layout-main">
          <p className={styles.statement}>{SITE.footerStatement}</p>
          <div className={styles.actions}>
            <a className={styles.cta} href={mailto}>
              {S.cta}
              <Arrow />
            </a>
            <ul className={styles.elsewhere} aria-label={S.elsewhere}>
              <li>
                <a href={SITE.links.github} target="_blank" rel="noreferrer">
                  GitHub<span className="visually-hidden">{S.newTab}</span> <Arrow dir="out" />
                </a>
              </li>
              <li>
                <a href={SITE.links.linkedin} target="_blank" rel="noreferrer">
                  LinkedIn<span className="visually-hidden">{S.newTab}</span> <Arrow dir="out" />
                </a>
              </li>
              <li>
                <a href={mailto}>{SITE.email}</a>
                <CopyEmail beside />
              </li>
              <li>
                <a href={asset('/rss.xml')} type="application/rss+xml" title={S.rssTitle(`${SITE_ORIGIN}/rss.xml`)}>
                  {S.rss}
                  <span className="visually-hidden">{S.rssHint}</span>
                </a>
              </li>
            </ul>
          </div>
          <div className={styles.bottom}>
            <p className={styles.colophon}>{S.colophon}</p>
            <button type="button" className={styles.top} onClick={() => scrollToId('main')}>
              {S.backToTop}
              <Arrow dir="up" />
            </button>
          </div>
        </div>
      </div>
      <div className="panorama" ref={mountShore}>
        <img className="shore" src={asset('/shore.webp')} data-poster={asset('/shore.webp')} width={2880} height={672} loading="lazy" alt="" aria-hidden="true" />
        <canvas aria-hidden="true" data-banks={asset('/banks.webp')} />
        <SceneControl label="shoreline" />
      </div>
    </footer>
  );
}
