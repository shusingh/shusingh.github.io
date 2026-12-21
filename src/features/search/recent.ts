import { SEARCHES_CAP } from '@/lib/visitor';

/**
 * The recent searches list after a query was submitted or a result chosen: the query with its spacing
 * tidied, newest first, without a case-insensitive duplicate, at most SEARCHES_CAP long.
 * Blank, punctuation-only or over-long queries leave the list unchanged.
 */
export function withRecent(list: string[], query: string): string[] {
  const q = query.trim().replace(/\s+/g, ' ');
  if (!q || q.length > 120 || !/[\p{L}\p{N}]/u.test(q)) return list;
  const key = q.toLowerCase();
  return [q, ...list.filter((v) => v.toLowerCase() !== key)].slice(0, SEARCHES_CAP);
}
