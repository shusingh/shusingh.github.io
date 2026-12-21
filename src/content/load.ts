import type { ComponentType } from 'react';
import bodyText from 'virtual:content-text';

import {
  parseProjectFrontmatter,
  parseWorkFrontmatter,
  parseWritingFrontmatter,
  type ProjectEntry,
  type WorkEntry,
  type WritingEntry,
} from './types';

/*
 * Content comes straight from the MDX files in /content; frontmatter is validated by ./types.
 */

interface MdxModule {
  default: ComponentType;
  frontmatter: unknown;
}

const writingModules = import.meta.glob<MdxModule>('/content/writing/*.mdx', { eager: true });
const workModules = import.meta.glob<MdxModule>('/content/work/*.mdx', { eager: true });
const projectModules = import.meta.glob<MdxModule>('/content/projects/*.mdx', { eager: true });
function byOrderThen<T extends { frontmatter: { order?: number } }>(fallback: (a: T, b: T) => number) {
  return (a: T, b: T) => {
    const oa = a.frontmatter.order;
    const ob = b.frontmatter.order;
    if (oa !== undefined && ob !== undefined && oa !== ob) return oa - ob;
    if (oa !== undefined && ob === undefined) return -1;
    if (ob !== undefined && oa === undefined) return 1;
    return fallback(a, b);
  };
}

export const writingEntries: WritingEntry[] = Object.entries(writingModules)
  .map(([path, mod]) => ({ frontmatter: parseWritingFrontmatter(mod.frontmatter, path), Component: mod.default }))
  .filter((e) => !e.frontmatter.draft)
  .sort((a, b) => b.frontmatter.date.localeCompare(a.frontmatter.date));

/** Newest first, the order the index, the home page and the previous and next links all use. */
export const workEntries: WorkEntry[] = Object.entries(workModules)
  .map(([path, mod]) => ({ frontmatter: parseWorkFrontmatter(mod.frontmatter, path), Component: mod.default }))
  .filter((e) => !e.frontmatter.draft)
  .sort((a, b) => b.frontmatter.date.localeCompare(a.frontmatter.date));

export const projectEntries: ProjectEntry[] = Object.entries(projectModules)
  .map(([path, mod]) => ({ frontmatter: parseProjectFrontmatter(mod.frontmatter, path), Component: mod.default }))
  .filter((e) => !e.frontmatter.draft)
  .sort(byOrderThen((a, b) => b.frontmatter.year - a.frontmatter.year));

export const getWritingBySlug = (slug: string) => writingEntries.find((e) => e.frontmatter.slug === slug);
export const getWorkBySlug = (slug: string) => workEntries.find((e) => e.frontmatter.slug === slug);
export const getProjectBySlug = (slug: string) => projectEntries.find((e) => e.frontmatter.slug === slug);

export function getAdjacent<T extends { frontmatter: { slug: string } }>(entries: T[], slug: string) {
  const i = entries.findIndex((e) => e.frontmatter.slug === slug);
  return { prev: i > 0 ? entries[i - 1] : undefined, next: i >= 0 && i < entries.length - 1 ? entries[i + 1] : undefined };
}

export function getBodyText(section: 'work' | 'writing' | 'projects', slug: string): string {
  return bodyText[`${section}:${slug}`] ?? '';
}

// Dates in frontmatter are calendar dates; format them in UTC so no time zone shifts the month.
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const parts = (iso: string) => {
  const d = new Date(iso);
  return { day: d.getUTCDate(), month: d.getUTCMonth(), year: d.getUTCFullYear() };
};

/** "September 2026" */
export const formatMonthYear = (iso: string) => {
  const p = parts(iso);
  return `${MONTHS[p.month]} ${p.year}`;
};
/** "24 Sep 2026" */
export const formatDate = (iso: string) => {
  const p = parts(iso);
  return `${p.day} ${MONTHS[p.month].slice(0, 3)} ${p.year}`;
};
/** "24 Sep", for lists already grouped by month */
export const formatDayMonth = (iso: string) => {
  const p = parts(iso);
  return `${p.day} ${MONTHS[p.month].slice(0, 3)}`;
};
export const yearOf = (iso: string) => parts(iso).year;

/** Writing tags are stored kebab-case ("product-engineering"); shown as words. */
export const tagLabel = (tag: string) => tag.replace(/-/g, ' ');
