import { lazy, Suspense } from 'react';
import { Link } from 'react-router-dom';

import { PageIntroLinks } from '@/components/PageIntro/PageIntro';

import { MAP_ENTRY_STRINGS as S, MAP_VIEW } from './mapView';
import styles from './TopicMap.module.css';

// A chunk from an older deployment may be gone; say so in place rather than losing the whole page.
const TopicMap = lazy(() =>
  import('./TopicMap').then((m) => ({ default: m.TopicMap })).catch(() => ({ default: MapFailed })),
);

function MapFailed() {
  return <p className={styles.standIn}>{S.failed}</p>;
}

/** The link under the page's intro that opens the map, or returns to the directory. */
export function MapSwitch({ map }: { map: boolean }) {
  return (
    <PageIntroLinks>
      <Link to={map ? '/topics' : `/topics?view=${MAP_VIEW}`} className="text-link">
        {map ? S.close : S.open}
      </Link>
    </PageIntroLinks>
  );
}

/** The map, fetched the first time it is opened. The stand-in keeps the page tall enough to restore a scroll position. */
export function MapMode() {
  return (
    <Suspense
      fallback={
        <p className={styles.standIn} role="status">
          {S.loading}
        </p>
      }
    >
      <TopicMap />
    </Suspense>
  );
}
