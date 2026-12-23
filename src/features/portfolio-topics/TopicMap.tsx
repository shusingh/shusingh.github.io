import { useEffect, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';

import { KIND_LABEL, topicList, type CatalogEntry } from '@/catalog/catalog';
import { Arrow } from '@/components/Arrow/Arrow';
import type { Topic } from '@/data/types';

import { Branches } from './Branches';
import { MAP_STRINGS as S } from './constants';
import { KindMark } from './KindMark';
import { entryHref, parseMapState, topicHref } from './mapState';
import { linkedWork, visibleMembers, type Linked, type Member } from './neighbourhood';
import styles from './TopicMap.module.css';
import { useKeepPlace } from './useKeepPlace';

/**
 * /topics?view=map: a tree read from left to right. One topic, up to six of its members, and what the selected member
 * links to, each with the reason for the connection. The tree is ordinary nested lists of links, so the keyboard and
 * screen readers get the same map; a narrow screen shows the nesting itself instead of the columns.
 */
export function TopicMap() {
  const [params] = useSearchParams();
  const { topic, entry, notice } = parseMapState(params);
  const root = useRef<HTMLDivElement>(null);
  const onClickCapture = useKeepPlace(root, entry?.id ?? null);

  const members = topic
    ? visibleMembers(topic, entry?.id)
    : { shown: entry ? [{ entry, reason: S.edge.noTopic }] : [], total: entry ? 1 : 0 };
  const links = entry ? linkedWork(entry) : null;

  let status = '';
  if (entry && links) status = S.status.entry(entry.title, links.total);
  else if (topic) status = S.status.topic(topic.label, members.shown.length, members.total);

  return (
    <section aria-label={S.label}>
      {notice ? <p className={styles.notice}>{notice}</p> : null}
      <p className="visually-hidden" role="status">
        {status}
      </p>
      <div
        ref={root}
        className={styles.map}
        data-topic-map=""
        onClickCapture={onClickCapture}
        // A row for the heading, one per member and one for the foot; the last takes up any extra height.
        style={{ '--rows': members.shown.length + 2 } as React.CSSProperties}
      >
        <Branches view={`${topic?.slug}/${entry?.id}`} />
        <Topics current={topic} />
        <h2 className={styles.heading}>{topic?.label ?? S.noTopic}</h2>
        <ul className={styles.members}>
          {members.shown.map((m) => (
            <MemberItem key={m.entry.id} member={m} topic={topic} links={m.entry === entry ? links : null} />
          ))}
        </ul>
        {topic ? (
          <p className={styles.foot}>
            {S.shown(members.shown.length, members.total)}{' '}
            <Link to={`/topics/${topic.slug}`} className="text-link" data-spot="collection">
              {S.openTopic(topic.label)}
            </Link>
          </p>
        ) : null}
        {entry ? null : <p className={styles.noSelection}>{S.noSelection}</p>}
      </div>
      <p className={styles.sources}>{S.sources}</p>
    </section>
  );
}

function Topics({ current }: { current: Topic | null }) {
  const list = useRef<HTMLUListElement>(null);

  // On a phone the topics are one row that scrolls sideways; keep the current one in it.
  useEffect(() => {
    const row = list.current;
    const chosen = row?.querySelector<HTMLElement>('[aria-current]');
    if (!row || !chosen || row.scrollWidth <= row.clientWidth) return;
    const box = row.getBoundingClientRect();
    const at = chosen.getBoundingClientRect();
    if (at.left < box.left || at.right > box.right) row.scrollLeft += at.left - box.left - (box.width - at.width) / 2;
  }, [current]);

  return (
    <nav className={styles.topics} aria-label={S.topicsLabel}>
      <ul ref={list}>
        {topicList.map((t) => (
          <li key={t.slug}>
            <Link
              to={topicHref(t)}
              className={styles.topic}
              aria-current={t === current ? 'true' : undefined}
              data-spot={`topic:${t.slug}`}
              data-branch-from={t === current ? 'topic' : undefined}
            >
              {t.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

interface MemberItemProps {
  member: Member;
  topic: Topic | null;
  /** What the entry links to, when it is the selected one. */
  links: { shown: Linked[]; total: number } | null;
}

function MemberItem({ member: { entry, reason }, topic, links }: MemberItemProps) {
  return (
    <li>
      <div
        className={styles.card}
        data-card={entry.id}
        data-selected={links ? 'true' : undefined}
        data-branch-id={entry.id}
        data-branch-to="topic"
        data-branch-active={Boolean(links)}
        data-branch-from={links ? 'entry' : undefined}
      >
        <KindMark kind={entry.kind} />
        <Link
          to={entryHref(entry, topic)}
          className={styles.title}
          aria-current={links ? 'true' : undefined}
          data-spot={entry.id}
        >
          {entry.title}
        </Link>
        <p className={styles.meta}>
          {KIND_LABEL[entry.kind].one} · {reason}
        </p>
        {links ? <ReadLink entry={entry} /> : null}
      </div>
      {links ? (
        <div className={styles.linked}>
          <h3 className={styles.heading}>{S.linkedTo(entry.title)}</h3>
          {links.shown.length ? (
            <ul>
              {links.shown.map((l) => (
                <LinkedItem key={l.entry.id} link={l} topic={topic} />
              ))}
            </ul>
          ) : (
            <p className={styles.foot}>{S.noLinks}</p>
          )}
          {links.total > links.shown.length ? <p className={styles.foot}>{S.shownLinks(links.shown.length, links.total)}</p> : null}
        </div>
      ) : null}
    </li>
  );
}

function LinkedItem({ link: { entry, reason, source, sourceLabel }, topic }: { link: Linked; topic: Topic | null }) {
  return (
    <li
      className={styles.card}
      data-card={`linked:${entry.id}`}
      data-source={source}
      data-branch-id={`linked:${entry.id}`}
      data-branch-to="entry"
      data-branch-active={source !== 'matched'}
    >
      <KindMark kind={entry.kind} />
      <Link to={entryHref(entry, topic)} className={styles.title} data-spot={`linked:${entry.id}`}>
        {entry.title}
      </Link>
      <p className={styles.reason}>{reason}</p>
      <p className={styles.meta}>
        {KIND_LABEL[entry.kind].one} · {sourceLabel}
      </p>
      <ReadLink entry={entry} />
    </li>
  );
}

function ReadLink({ entry }: { entry: CatalogEntry }) {
  return (
    <Link to={entry.route} className={styles.read} data-spot={`read:${entry.id}`}>
      {S.read(entry.kind)}
      <span className="visually-hidden"> {entry.title}</span>
      <Arrow />
    </Link>
  );
}
