import { Link, useParams, useSearchParams } from 'react-router-dom';

import { KIND_LABEL, getTopic, topicList, topicMembers, type CatalogEntry, type EntryKind } from '@/catalog/catalog';
import { EssayList, EssayRow } from '@/components/EssayList/EssayList';
import { Chips } from '@/components/Filters/Filters';
import { PageIntro, PageIntroLinks } from '@/components/PageIntro/PageIntro';
import { ProjectRow } from '@/components/ProjectRow/ProjectRow';
import { WorkRow } from '@/components/WorkRow/WorkRow';
import { getProjectBySlug, getWorkBySlug, getWritingBySlug } from '@/content/load';
import type { Topic } from '@/data/types';
import { usePageMeta } from '@/lib/usePageMeta';
import { useSetParam } from '@/lib/useSearchQuery';
import { NotFoundPage } from '@/pages/NotFound/NotFoundPage';
import { ContributionTable } from '@/pages/Projects/ContributionTable';

import { DISCOVERY_STRINGS } from './constants';
import { useListMemory } from './listReturn';
import { KINDS, groupByKind, parseTopicType } from './topicView';
import styles from './Topics.module.css';

const S = DISCOVERY_STRINGS.topic;
const MAX_SLUG_SHOWN = 60;

/** /topics/:slug: one topic collection across case studies, projects and essays. */
export function TopicPage() {
  const { slug = '' } = useParams();
  const topic = getTopic(slug);
  return topic ? <TopicCollection topic={topic} /> : <UnknownTopic slug={slug} />;
}

function UnknownTopic({ slug }: { slug: string }) {
  const U = DISCOVERY_STRINGS.unknownTopic;
  const shown = slug.length > MAX_SLUG_SHOWN ? `${slug.slice(0, MAX_SLUG_SHOWN)}…` : slug;
  return (
    <NotFoundPage
      code={U.code}
      pageTitle={U.pageTitle}
      title={U.title}
      body={U.body(shown)}
      linksLabel={DISCOVERY_STRINGS.topics.listLabel}
      links={topicList.map((t) => ({ to: `/topics/${t.slug}`, label: t.label }))}
    />
  );
}

function TopicCollection({ topic }: { topic: Topic }) {
  usePageMeta({ title: topic.label, description: topic.scope });
  useListMemory();
  const [params] = useSearchParams();
  const type = parseTopicType(params.get('type'));
  const members = topicMembers(topic.slug);
  const groups = groupByKind(members);
  const shownKinds = KINDS.filter((k) => (!type || type === k) && groups[k].length > 0);
  const shownCount = type ? groups[type].length : members.length;

  const setParam = useSetParam();
  const setType = (value: string) => setParam('type', value);

  return (
    <div className="container">
      <PageIntro eyebrow={S.eyebrow} title={topic.label} lede={topic.scope}>
        <PageIntroLinks>
          <Link to="/topics" className="text-link">
            {S.all}
          </Link>
        </PageIntroLinks>
      </PageIntro>

      {members.length ? (
        <div className={`layout ${styles.tools}`}>
          <div className={`layout-main ${styles.toolsMain}`}>
            <Chips
              label={S.typeLabel}
              value={type}
              onChange={setType}
              options={[
                { value: '', label: S.typeAll, count: members.length },
                ...KINDS.map((k) => ({ value: k, label: S.groups[k], count: groups[k].length })),
              ]}
            />
            {/* With Everything chosen the chip already shows the total, so the line is only announced, not shown. */}
            <p className={type ? styles.status : 'visually-hidden'} aria-live="polite">
              {type ? S.showing(shownCount, members.length) : S.total(members.length)}
            </p>
          </div>
        </div>
      ) : (
        <div className="layout">
          <p className={`layout-main ${styles.none}`}>{S.empty}</p>
        </div>
      )}

      {type && groups[type].length === 0 ? (
        <div className="layout">
          <div className={`layout-main ${styles.none}`}>
            <p>{S.emptyType(KIND_LABEL[type].many.toLowerCase())}</p>
            <Link to={`/topics/${topic.slug}`} replace className="text-link">
              {S.showEverything}
            </Link>
          </div>
        </div>
      ) : null}

      {shownKinds.map((kind) => (
        <section key={kind} className={`layout ${styles.group}`} aria-labelledby={`group-${kind}`}>
          <header className={`layout-rail ${styles.groupHead}`}>
            <h2 id={`group-${kind}`} className={styles.groupTitle}>
              {S.groups[kind]}
            </h2>
            <p className={styles.groupMeta}>{DISCOVERY_STRINGS.kindCount[kind](groups[kind].length)}</p>
          </header>
          <div className="layout-main">
            <Group kind={kind} entries={groups[kind]} />
          </div>
        </section>
      ))}
    </div>
  );
}

/** The rows of one content type, drawn exactly as on that section's own index page. */
function Group({ kind, entries }: { kind: EntryKind; entries: CatalogEntry[] }) {
  if (kind === 'work') {
    return (
      <div className={styles.rows}>
        {entries.map((e) => {
          const work = getWorkBySlug(e.slug)?.frontmatter;
          return work ? <WorkRow key={e.slug} work={work} /> : null;
        })}
      </div>
    );
  }
  if (kind === 'projects') {
    const projects = entries.map((e) => getProjectBySlug(e.slug)?.frontmatter).filter((p) => p !== undefined);
    const personal = projects.filter((p) => p.kind === 'personal');
    const contributions = projects.filter((p) => p.kind === 'contribution');
    return (
      <>
        {personal.length ? (
          <div className={styles.rows}>
            {personal.map((p) => (
              <ProjectRow key={p.slug} project={p} />
            ))}
          </div>
        ) : null}
        {contributions.length ? (
          <div className={personal.length ? styles.contributions : undefined}>
            <h3 className={styles.subTitle}>{S.contributions}</h3>
            <ContributionTable items={contributions.map((p) => ({ p }))} />
          </div>
        ) : null}
      </>
    );
  }
  return (
    <EssayList>
      {entries.map((e) => {
        const essay = getWritingBySlug(e.slug)?.frontmatter;
        return essay ? <EssayRow key={e.slug} essay={essay} showTags /> : null;
      })}
    </EssayList>
  );
}
