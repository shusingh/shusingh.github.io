/** Case-insensitive search across a few fields; every word of the query has to appear somewhere. */
export function terms(query: string): string[] {
  return query.toLowerCase().trim().split(/\s+/).filter(Boolean);
}

export function matches(haystack: string, words: string[]): boolean {
  const h = haystack.toLowerCase();
  return words.every((w) => h.includes(w));
}

/**
 * A short passage for results that match only in the body: around the whole query where it appears as a
 * phrase, otherwise around the first word found.
 */
export function snippet(text: string, words: string[], radius = 90): { before: string; hit: string; after: string } | null {
  const lower = text.toLowerCase();
  const phrase = words.join(' ');
  let at = words.length > 1 ? lower.indexOf(phrase) : -1;
  let word = at === -1 ? '' : phrase;
  for (const w of at === -1 ? words : []) {
    const i = lower.indexOf(w);
    if (i !== -1 && (at === -1 || i < at)) {
      at = i;
      word = w;
    }
  }
  if (at === -1) return null;
  const start = Math.max(0, text.lastIndexOf(' ', Math.max(0, at - radius)) + 1);
  const endSpace = text.indexOf(' ', Math.min(text.length, at + word.length + radius));
  const end = endSpace === -1 ? text.length : endSpace;
  return {
    before: (start > 0 ? '… ' : '') + text.slice(start, at),
    hit: text.slice(at, at + word.length),
    after: text.slice(at + word.length, end) + (end < text.length ? ' …' : ''),
  };
}
