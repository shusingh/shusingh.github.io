import { useId, useRef } from 'react';
import { Link } from 'react-router-dom';

import { getEntry, type CatalogEntry } from '@/catalog/catalog';
import { PageIntro } from '@/components/PageIntro/PageIntro';
import { useStore } from '@/lib/storage';
import { usePageMeta } from '@/lib/usePageMeta';
import {
  HISTORY_CAP,
  historyEnabledStore,
  historyStore,
  positionsStore,
  savedStore,
  SEARCHES_CAP,
  searchesStore,
  type SavedItem,
} from '@/lib/visitor';

import { positionCount, removeSaved, restoreHistory, restorePositions, restoreSaved, restoreSearches, weakest } from './collection';
import { SAVED_STRINGS as S } from './constants';
import { EntryItem } from './EntryItem';
import styles from './SavedPage.module.css';
import { UndoNotice } from './UndoNotice';
import { useUndo } from './useUndo';

const withEntries = <T extends { id: string }>(items: T[]) =>
  items.flatMap((item) => {
    const entry = getEntry(item.id);
    return entry ? [{ item, entry }] : [];
  });

/**
 * /saved: the visitor's saved items, the optional reading history, and the other things this browser keeps
 * (recent searches, reading positions), each with its own reversible clear. Everything shown here comes from
 * this browser's storage and is masked from session recordings.
 */
export function SavedPage() {
  usePageMeta({ title: S.pageTitle, description: S.metaDescription, noIndex: true });
  const saved = useStore(savedStore);
  const history = useStore(historyStore);
  const historyOn = useStore(historyEnabledStore);
  const searches = useStore(searchesStore);
  const positions = useStore(positionsStore);
  const persistence = weakest(
    [savedStore, historyStore, historyEnabledStore, searchesStore, positionsStore].map((store) => store.persistence()),
  );

  return (
    <div className="container" data-clarity-mask="true">
      <PageIntro eyebrow={S.eyebrow} title={S.title} lede={S.lede}>
        <p className={styles.persistence}>
          {S.persistence[persistence]} {persistence === 'memory' ? S.deviceMemory : S.device}
        </p>
      </PageIntro>
      <SavedItems items={saved} />
      <RecentlyRead history={withEntries(history).map(({ entry }) => entry)} on={historyOn} />
      <OtherData searches={searches.length} positions={positionCount(positions)} />
    </div>
  );
}

function SavedItems({ items }: { items: SavedItem[] }) {
  const heading = useRef<HTMLHeadingElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const { offer, offerUndo, runUndo, announcement } = useUndo(heading);
  const rows = withEntries(items);

  const remove = (item: SavedItem, entry: CatalogEntry) => {
    savedStore.set(removeSaved(savedStore.get(), item.id));
    offerUndo({
      message: S.removed(entry.title),
      undo: () => savedStore.set(restoreSaved(savedStore.get(), [item])),
      restored: S.restored(entry.title),
      // The restored row's Remove button, so the reader is back where they were in the list.
      focus: () => [...(list.current?.querySelectorAll<HTMLElement>('[data-saved-id]') ?? [])].find((el) => el.dataset.savedId === item.id),
    });
  };

  return (
    <section className={`layout ${styles.group}`} aria-labelledby="saved-items">
      <header className={`layout-rail ${styles.groupHead}`}>
        <h2 id="saved-items" ref={heading} tabIndex={-1} className={styles.groupTitle}>
          {S.items}
        </h2>
        <p className={styles.groupMeta}>{S.itemsCount(rows.length)}</p>
      </header>
      <div className="layout-main">
        <UndoNotice offer={offer} announcement={announcement} onUndo={runUndo} />
        {rows.length ? (
          <ul ref={list} className={styles.list}>
            {rows.map(({ item, entry }) => (
              <EntryItem
                key={entry.id}
                entry={entry}
                summary
                action={
                  <button
                    type="button"
                    className={styles.quiet}
                    aria-label={S.removeLabel(entry.title)}
                    data-saved-id={item.id}
                    onClick={() => remove(item, entry)}
                  >
                    {S.remove}
                  </button>
                }
              />
            ))}
          </ul>
        ) : (
          <div className={styles.empty}>
            <p>{S.empty}</p>
            <nav aria-label={S.discover}>
              <ul className={styles.discovery}>
                {S.discovery.map((link) => (
                  <li key={link.to}>
                    <Link to={link.to} className={styles.pill}>
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        )}
      </div>
    </section>
  );
}

function RecentlyRead({ history, on }: { history: CatalogEntry[]; on: boolean }) {
  const heading = useRef<HTMLHeadingElement>(null);
  const { offer, offerUndo, runUndo, announcement } = useUndo(heading);
  const switchId = useId();
  const hintId = useId();

  const clear = () => {
    const cleared = historyStore.get();
    historyStore.clear();
    offerUndo({
      message: S.historyCleared,
      undo: () => historyStore.set(restoreHistory(historyStore.get(), cleared)),
      restored: S.historyRestored,
    });
  };

  return (
    <section className={`layout ${styles.group}`} aria-labelledby="recently-read">
      <header className={`layout-rail ${styles.groupHead}`}>
        <h2 id="recently-read" ref={heading} tabIndex={-1} className={styles.groupTitle}>
          {S.history}
        </h2>
        <p className={styles.groupMeta}>{on || history.length ? S.historyCount(history.length) : S.historyOff}</p>
      </header>
      <div className="layout-main">
        <div className={styles.panel}>
          <div className={styles.switchRow}>
            <input
              id={switchId}
              type="checkbox"
              role="switch"
              className={styles.switch}
              checked={on}
              aria-describedby={hintId}
              onChange={(event) => historyEnabledStore.set(event.target.checked)}
            />
            <label htmlFor={switchId} className={styles.switchLabel}>
              {S.historySwitch}
            </label>
          </div>
          <p id={hintId} className={styles.hint}>
            {S.historyHint(HISTORY_CAP)}
          </p>
        </div>
        <UndoNotice offer={offer} announcement={announcement} onUndo={runUndo} />
        {history.length ? (
          <>
            {on ? null : <p className={styles.hint}>{S.historyPaused}</p>}
            <ol className={styles.list}>
              {history.map((entry) => (
                <EntryItem key={entry.id} entry={entry} />
              ))}
            </ol>
            <button type="button" className={`${styles.quiet} ${styles.after}`} onClick={clear}>
              {S.clearHistory}
            </button>
          </>
        ) : on ? (
          <p className={styles.none}>{S.historyEmptyOn}</p>
        ) : null}
      </div>
    </section>
  );
}

function OtherData({ searches, positions }: { searches: number; positions: number }) {
  const heading = useRef<HTMLHeadingElement>(null);
  const { offer, offerUndo, runUndo, announcement } = useUndo(heading);

  const clearSearches = () => {
    const cleared = searchesStore.get();
    searchesStore.clear();
    offerUndo({
      message: S.searchesCleared,
      undo: () => searchesStore.set(restoreSearches(searchesStore.get(), cleared, SEARCHES_CAP)),
      restored: S.searchesRestored,
    });
  };
  const clearPositions = () => {
    const cleared = positionsStore.get();
    positionsStore.clear();
    offerUndo({
      message: S.positionsCleared,
      undo: () => positionsStore.set(restorePositions(positionsStore.get(), cleared)),
      restored: S.positionsRestored,
    });
  };

  return (
    <section className={`layout ${styles.group}`} aria-labelledby="other-data">
      <header className={`layout-rail ${styles.groupHead}`}>
        <h2 id="other-data" ref={heading} tabIndex={-1} className={styles.groupTitle}>
          {S.other}
        </h2>
        <p className={styles.groupMeta}>{S.otherHint}</p>
      </header>
      <div className="layout-main">
        <UndoNotice offer={offer} announcement={announcement} onUndo={runUndo} />
        <ul className={styles.data}>
          <li className={styles.dataRow}>
            <span>{S.searches(searches)}</span>
            {searches ? (
              <button type="button" className={styles.quiet} onClick={clearSearches}>
                {S.clearSearches}
              </button>
            ) : null}
          </li>
          <li className={styles.dataRow}>
            <span>{S.positions(positions)}</span>
            {positions ? (
              <button type="button" className={styles.quiet} onClick={clearPositions}>
                {S.clearPositions}
              </button>
            ) : null}
          </li>
        </ul>
      </div>
    </section>
  );
}
