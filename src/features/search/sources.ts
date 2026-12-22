import { bodyText } from '@/catalog/bodyText';
import { catalog, getTopic } from '@/catalog/catalog';

import type { SearchSource } from './engine';

/** The catalogue as search sources: tags or tech, entry aliases, and each topic's label and aliases as metadata. */
export function sourcesFromCatalog(): SearchSource[] {
  return catalog.map((e) => ({
    id: e.id,
    kind: e.kind,
    route: e.route,
    title: e.title,
    summary: e.summary,
    date: e.date,
    meta: [
      ...e.tags,
      ...e.aliases,
      ...e.topics.flatMap((slug) => {
        const topic = getTopic(slug);
        return topic ? [topic.label, ...topic.aliases] : [];
      }),
    ],
    headings: e.headings.map((h) => ({ id: h.id, text: h.text })),
    body: bodyText(e.id),
  }));
}
