import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { headings, slugOf } from '../../src/catalog/extract';

/** Published entries read from the MDX on disk, independently of the app, for journeys and checks. */
export interface ContentEntry {
  kind: 'work' | 'projects' | 'writing';
  slug: string;
  route: string;
  headingIds: string[];
}

const root = fileURLToPath(new URL('../../content', import.meta.url));

export const entries: ContentEntry[] = (['work', 'projects', 'writing'] as const).flatMap((kind) =>
  readdirSync(path.join(root, kind))
    .filter((f) => f.endsWith('.mdx'))
    .map((f) => readFileSync(path.join(root, kind, f), 'utf8'))
    .filter((raw) => !/^draft:\s*true/m.test(raw.slice(0, raw.indexOf('\n---', 4))))
    .map((raw) => {
      const slug = slugOf(raw)!;
      return { kind, slug, route: `/${kind}/${slug}`, headingIds: headings(raw).map((h) => h.id) };
    }),
);

/** The 56 original routes: seven pages plus the 49 entries. */
export const originalRoutes = ['/', '/work', '/projects', '/writing', '/about', '/now', '/resume', ...entries.map((e) => e.route)];
