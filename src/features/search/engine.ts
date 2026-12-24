/*
 * The site search engine: a small in-memory index over the published case studies, projects and essays and
 * the site's own pages, and
 * a ranked, grouped search over it. Pure: no DOM, no storage, no React. Visitor text is only ever compared as
 * plain strings; it never becomes a regular expression or markup. Snippets are returned as plain text
 * segments for the interface to render (a hit segment goes inside <mark>).
 */

export type SearchKind = 'work' | 'projects' | 'writing' | 'pages';

/** One entry as the index sees it. */
export interface SearchSource {
  id: string;
  kind: SearchKind;
  route: string;
  title: string;
  summary: string;
  /** "YYYY-MM-DD" or "YYYY", or empty for a page; newer entries win ties. */
  date: string;
  /** Original tags or tech, entry aliases, and the labels and aliases of the entry's topics. */
  meta: string[];
  headings: { id: string; text: string }[];
  body: string;
}

export interface Segment {
  text: string;
  hit: boolean;
}

export type MatchField = 'title' | 'meta' | 'summary' | 'heading' | 'body';

export interface SearchResult {
  id: string;
  kind: SearchKind;
  title: string;
  /** Where the result leads: the entry, or the matching section of it (`?section=<heading id>`). */
  href: string;
  date: string;
  /** The field that explains the match: decides the snippet and whether the link names a section. */
  field: MatchField;
  /** Set when the result leads to a section: the heading the snippet shows. */
  section?: { id: string; text: string };
  /** The metadata value that matched (a tag, alias or topic), when the title and summary do not show the hit. */
  via?: string;
  titleSegments: Segment[];
  snippet: Segment[];
  score: number;
}

export interface ResultGroup {
  kind: SearchKind;
  results: SearchResult[];
}

/* ---------- Text folding and tokens ---------- */

const ACCENTED = /[\u00c0-\u024f]/g;
const NOT_WORD = /[^\p{L}\p{N}]/gu;

/**
 * Lower case, accents removed, every character that is not a letter or digit turned into a space, with the
 * length unchanged, so a position in the folded text is the same position in the original.
 */
export function fold(text: string): string {
  let lower = text.toLowerCase();
  if (lower.length !== text.length) {
    // A few characters lower-case to two (Turkish dotted I); keep the one-to-one positions instead.
    lower = Array.from(text, (c) => {
      const l = c.toLowerCase();
      return l.length === c.length ? l : c;
    }).join('');
  }
  return lower
    .replace(ACCENTED, (c) => c.normalize('NFD')[0].toLowerCase())
    .replace(NOT_WORD, (m) => ' '.repeat(m.length));
}

export const tokens = (text: string): string[] => fold(text).split(' ').filter(Boolean);

/** At most this many terms are read from a query; the rest is ignored. */
export const MAX_TERMS = 8;
/** At most this many characters of a query are read. */
export const MAX_QUERY = 120;

/**
 * Words too common to search by: alone they match nothing, and in a longer query they count only inside a phrase.
 * The "s" and "t" are what an apostrophe leaves behind ("it's", "don't").
 */
export const STOP_WORDS: ReadonlySet<string> = new Set(['a', 'an', 'the', 'of', 'to', 'in', 'on', 'and', 'or', 'for', 'is', 'it', 'with', 's', 't']);

/** Every word of a query, folded, in order, repeats and stop words kept: the sequence a phrase match looks for. */
export const queryWords = (query: string): string[] => tokens(query.slice(0, MAX_QUERY));

/** The words without the stop words at either end ("the one line" is "one line"); inner ones stay. */
function trimStopWords(words: string[]): string[] {
  let from = 0;
  let to = words.length;
  while (from < to && STOP_WORDS.has(words[from])) from++;
  while (to > from && STOP_WORDS.has(words[to - 1])) to--;
  return words.slice(from, to);
}

/**
 * The terms a query searches by: its words without stop words, folded, de-duplicated, in order. Punctuation or
 * stop words alone yield none.
 */
export function queryTerms(query: string): string[] {
  const seen = new Set<string>();
  for (const t of queryWords(query)) {
    if (seen.size >= MAX_TERMS) break;
    if (!STOP_WORDS.has(t)) seen.add(t);
  }
  return [...seen];
}

/* ---------- Term expansion: exact, prefix, bounded typos ---------- */

/** Terms this short (Go, AI, RAG, MCP, A2A) only ever match a whole word. */
const WHOLE_WORD_MAX = 3;

/** Edit distance allowed for a term: none under 5 letters, 1 for 5 to 7, 2 for 8 or more. */
export function typoBudget(term: string): number {
  if (term.length >= 8) return 2;
  if (term.length >= 5) return 1;
  return 0;
}

/** Levenshtein distance, or `max + 1` as soon as it must exceed `max`. */
export function editDistance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    let best = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a.charCodeAt(i - 1) === b.charCodeAt(j - 1) ? 0 : 1;
      const v = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + cost);
      row[j] = v;
      if (v < best) best = v;
    }
    if (best > max) return max + 1;
    prev = row;
  }
  return prev[b.length];
}

/** Match quality: the share of a field's weight a variant earns. */
const EXACT = 1;
const PREFIX = 0.7;
const TYPO = [1, 0.5, 0.4];

/** Index words a term stands for, each with its quality. Typos are only tried when nothing matches as typed. */
function expand(term: string, vocabulary: string[], known: Set<string>): Map<string, number> {
  const out = new Map<string, number>();
  if (known.has(term)) out.set(term, EXACT);
  if (term.length > WHOLE_WORD_MAX) {
    let lo = 0;
    let hi = vocabulary.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (vocabulary[mid] < term) lo = mid + 1;
      else hi = mid;
    }
    for (let i = lo; i < vocabulary.length && vocabulary[i].startsWith(term); i++) {
      if (vocabulary[i] !== term) out.set(vocabulary[i], PREFIX);
    }
  }
  const budget = typoBudget(term);
  if (out.size === 0 && budget > 0) {
    for (const word of vocabulary) {
      if (word.length <= WHOLE_WORD_MAX || STOP_WORDS.has(word)) continue;
      const d = editDistance(term, word, budget);
      if (d <= budget) out.set(word, TYPO[d]);
    }
  }
  return out;
}

/* ---------- The index ---------- */

interface Field {
  text: string;
  /** `text` folded, padded with a space at each end so every word sits between spaces. */
  folded: string;
  words: Set<string>;
}

interface IndexedEntry {
  source: SearchSource;
  title: Field;
  meta: Field[];
  summary: Field;
  headings: Field[];
  body: Field;
  bodyCounts: Map<string, number>;
}

export interface SearchIndex {
  entries: IndexedEntry[];
  /** Every distinct word, sorted, for prefix ranges and typo candidates. */
  vocabulary: string[];
  known: Set<string>;
}

function field(text: string): Field {
  const folded = ` ${fold(text)} `;
  return { text: ` ${text} `, folded, words: new Set(folded.split(' ').filter(Boolean)) };
}

/** The body field, with how often each word occurs. */
function bodyField(text: string): { body: Field; counts: Map<string, number> } {
  const folded = ` ${fold(text)} `;
  const counts = new Map<string, number>();
  for (const w of folded.split(' ')) if (w) counts.set(w, (counts.get(w) ?? 0) + 1);
  return { body: { text: ` ${text} `, folded, words: new Set(counts.keys()) }, counts };
}

export function buildIndex(sources: SearchSource[]): SearchIndex {
  const known = new Set<string>();
  const entries = sources.map((source): IndexedEntry => {
    const { body, counts } = bodyField(source.body);
    const entry: IndexedEntry = {
      source,
      title: field(source.title),
      meta: source.meta.map(field),
      summary: field(source.summary),
      headings: source.headings.map((h) => field(h.text)),
      body,
      bodyCounts: counts,
    };
    for (const f of [entry.title, entry.summary, entry.body, ...entry.meta, ...entry.headings]) for (const w of f.words) known.add(w);
    return entry;
  });
  return { entries, vocabulary: [...known].sort(), known };
}

/* ---------- Scoring ---------- */

/*
 * Each term earns the best of: title 100, metadata 60, summary 40, a heading 30, the body 10 (plus up to 5 for
 * repeats), times the match quality (exact 1, prefix 0.7, typo 0.5 or 0.4), plus a twentieth of what it earns
 * elsewhere. So an exact title word outranks a title prefix, which outranks exact metadata, then the summary,
 * headings and body. Stop words earn nothing as terms. Whole-query bonuses sit on top: the exact title, a title
 * that starts with the query, and the query's words, stop words included, as a phrase in a field. A query of
 * two or more terms found as a phrase anywhere also earns PHRASE_CLASS, which is more than any entry can earn
 * from the words apart (at most MAX_TERMS terms of under 108 each), so every phrase match ranks first. A stop
 * word at either end of the query counts only where the entry has it in the phrase too.
 */
const WEIGHT: Record<MatchField, number> = { title: 100, meta: 60, summary: 40, heading: 30, body: 10 };
const OTHER_FIELDS = 0.05;
const BONUS = { exactTitle: 1000, titleStart: 400, titlePhrase: 300, metaEqual: 150, metaPhrase: 100, summaryPhrase: 80, headingPhrase: 60, bodyPhrase: 40 };
const PHRASE_CLASS = 2000;
const KIND_ORDER: SearchKind[] = ['work', 'projects', 'writing', 'pages'];

const bestIn = (words: Set<string>, variants: Map<string, number>): number => {
  let best = 0;
  for (const [w, q] of variants) if (q > best && words.has(w)) best = q;
  return best;
};

/** Punctuation that ends a clause when a space sits beside it ("search, RAG"); inside a word ("Node.js") it does not. */
const CLAUSE_MARK = /[.,;:!?()[\]{}]/;
const SPACE = /\s/;

/**
 * Position of the first ` a b c ` run of whole words in a field's folded text, skipping extra spaces between
 * words, but never across the end of a clause in the original text.
 */
function findPhrase(f: Field, words: string[]): number {
  const { folded, text } = f;
  const first = ` ${words[0]} `;
  for (let at = folded.indexOf(first); at !== -1; at = folded.indexOf(first, at + 1)) {
    let pos = at + first.length - 1;
    let ok = true;
    for (let i = 1; i < words.length && ok; i++) {
      const gapFrom = pos;
      while (folded.charCodeAt(pos) === 32 && folded.charCodeAt(pos + 1) === 32) pos++;
      const gap = text.slice(gapFrom, pos + 1);
      ok = folded.startsWith(` ${words[i]} `, pos) && !(SPACE.test(gap) && CLAUSE_MARK.test(gap));
      pos += words[i].length + 1;
    }
    if (ok) return at + 1;
  }
  return -1;
}

interface PhraseMatch {
  /** The whole-query bonuses, PHRASE_CLASS included. */
  bonus: number;
  /** The phrase is the title, starts it, or sits in it. */
  title: boolean;
  /** The first heading holding the phrase, or -1. */
  heading: number;
  /** Where the phrase starts in the body's folded text, or -1. */
  bodyAt: number;
}

/** What an entry earns for a word sequence as a whole: as its title, the start of it, or a phrase in a field. */
function phraseMatch(entry: IndexedEntry, words: string[], termCount: number): PhraseMatch {
  const phrase = words.join(' ');
  const multi = words.length > 1;
  const flat = (f: Field) => f.folded.split(' ').filter(Boolean).join(' ');
  const has = (f: Field) => multi && findPhrase(f, words) !== -1;
  let bonus = 0;
  const titleWords = flat(entry.title);
  let title = true;
  if (titleWords === phrase) bonus += BONUS.exactTitle;
  else if (titleWords.startsWith(`${phrase} `)) bonus += BONUS.titleStart;
  else if (has(entry.title)) bonus += BONUS.titlePhrase;
  else title = false;
  // A single word equal to a tag already earns the metadata weight; the bonus is for a whole multi-word value.
  let meta = true;
  if (multi && entry.meta.some((m) => flat(m) === phrase)) bonus += BONUS.metaEqual;
  else if (entry.meta.some(has)) bonus += BONUS.metaPhrase;
  else meta = false;
  const summary = has(entry.summary);
  if (summary) bonus += BONUS.summaryPhrase;
  const heading = multi ? entry.headings.findIndex(has) : -1;
  if (heading !== -1) bonus += BONUS.headingPhrase;
  const bodyAt = multi ? findPhrase(entry.body, words) : -1;
  if (bodyAt !== -1) bonus += BONUS.bodyPhrase;
  if (termCount > 1 && (title || meta || summary || heading !== -1 || bodyAt !== -1)) bonus += PHRASE_CLASS;
  return { bonus, title, heading, bodyAt };
}

/** Splits a field's text into plain and hit segments: every whole word in `hits` is a hit. */
function highlight(f: Field, hits: Set<string>, start = 1, end = f.text.length - 1): Segment[] {
  const out: Segment[] = [];
  let plainFrom = start;
  let i = start;
  while (i < end) {
    if (f.folded.charCodeAt(i) === 32) {
      i++;
      continue;
    }
    let j = i;
    while (j < end && f.folded.charCodeAt(j) !== 32) j++;
    if (hits.has(f.folded.slice(i, j)) && f.folded.charCodeAt(j) === 32) {
      if (i > plainFrom) out.push({ text: f.text.slice(plainFrom, i), hit: false });
      out.push({ text: f.text.slice(i, j), hit: true });
      plainFrom = j;
    }
    i = j;
  }
  if (end > plainFrom) out.push({ text: f.text.slice(plainFrom, end), hit: false });
  return out;
}

const SNIPPET_BEFORE = 60;
const SNIPPET_AFTER = 120;

/** A short passage of the body around `at`, cut at word boundaries, with every hit marked. */
function passage(f: Field, at: number, hits: Set<string>): Segment[] {
  let start = Math.max(1, at - SNIPPET_BEFORE);
  if (start > 1) start = f.text.indexOf(' ', start) + 1 || at;
  if (start > at) start = at;
  let end = Math.min(f.text.length - 1, at + SNIPPET_AFTER);
  if (end < f.text.length - 1) {
    const space = f.text.lastIndexOf(' ', end);
    if (space > at) end = space;
  }
  const segments = highlight(f, hits, start, end);
  if (start > 1) segments.unshift({ text: '… ', hit: false });
  if (end < f.text.length - 1) segments.push({ text: ' …', hit: false });
  return segments;
}

/** First position of any of `words` as a whole word in folded text. */
function firstWord(f: Field, words: Iterable<string>): number {
  let best = -1;
  for (const w of words) {
    const i = f.folded.indexOf(` ${w} `);
    if (i !== -1 && (best === -1 || i < best)) best = i + 1;
  }
  return best;
}

const trimmed = (segments: Segment[]): Segment[] => {
  if (!segments.length) return segments;
  const out = segments.map((s) => ({ ...s }));
  out[0].text = out[0].text.replace(/^\s+/, '');
  out[out.length - 1].text = out[out.length - 1].text.replace(/\s+$/, '');
  return out.filter((s) => s.text);
};

function scoreEntry(entry: IndexedEntry, words: string[], terms: string[], expansions: Map<string, number>[]): SearchResult | null {
  const { source } = entry;
  const perTerm: { field: MatchField; heading: number }[] = [];
  let score = 0;
  const hits = new Set<string>();

  for (let t = 0; t < terms.length; t++) {
    const variants = expansions[t];
    const scores: Record<MatchField, number> = {
      title: bestIn(entry.title.words, variants) * WEIGHT.title,
      meta: Math.max(0, ...entry.meta.map((m) => bestIn(m.words, variants))) * WEIGHT.meta,
      summary: bestIn(entry.summary.words, variants) * WEIGHT.summary,
      heading: 0,
      body: 0,
    };
    let heading = -1;
    entry.headings.forEach((h, i) => {
      const s = bestIn(h.words, variants) * WEIGHT.heading;
      if (s > scores.heading) {
        scores.heading = s;
        heading = i;
      }
    });
    let bodyQuality = 0;
    let repeats = 0;
    for (const [w, q] of variants) {
      const n = entry.bodyCounts.get(w);
      if (!n) continue;
      if (q > bodyQuality) bodyQuality = q;
      repeats += n;
    }
    scores.body = bodyQuality ? bodyQuality * (WEIGHT.body + Math.min(5, repeats - 1)) : 0;

    let best: MatchField | null = null;
    let total = 0;
    for (const f of ['title', 'meta', 'summary', 'heading', 'body'] as MatchField[]) {
      total += scores[f];
      if (scores[f] > 0 && (!best || scores[f] > scores[best])) best = f;
    }
    if (!best) return null;
    score += scores[best] + (total - scores[best]) * OTHER_FIELDS;
    perTerm.push({ field: best, heading });
    for (const w of variants.keys()) hits.add(w);
  }

  const full = phraseMatch(entry, words, terms.length);
  const inner = trimStopWords(words);
  const trimmedMatch = inner.length < words.length ? phraseMatch(entry, inner, terms.length) : full;
  const match = trimmedMatch.bonus > full.bonus ? trimmedMatch : full;
  score += match.bonus;

  // What explains the match. The entry itself (title, metadata, summary) when that covers every term, unless
  // the whole query is a phrase in a heading and not in the title; else the heading that covers the remaining
  // terms; else a passage of the body.
  const entryLevel = (f: MatchField) => f === 'title' || f === 'meta' || f === 'summary';
  const uncovered = perTerm.map((p, i) => ({ ...p, i })).filter((p) => !entryLevel(p.field));
  let resultField: MatchField;
  let section: SearchResult['section'];
  let snippet: Segment[];
  let via: string | undefined;

  const headingCovers = (h: number) => uncovered.every((p) => bestIn(entry.headings[h].words, expansions[p.i]) > 0);
  const candidate = match.heading !== -1 ? match.heading : (uncovered.find((p) => p.heading !== -1)?.heading ?? -1);

  if (!uncovered.length && (match.heading === -1 || match.title)) {
    const fields = perTerm.map((p) => p.field);
    resultField = fields.includes('title') ? 'title' : fields.includes('meta') ? 'meta' : 'summary';
    // A long summary is cut to the passage around its first hit, so the hit survives the two-line clamp.
    const at = firstWord(entry.summary, hits);
    snippet = at > SNIPPET_BEFORE ? passage(entry.summary, at, hits) : highlight(entry.summary, hits);
    const shown = (w: string) => entry.title.words.has(w) || entry.summary.words.has(w);
    if (![...hits].some(shown)) {
      const m = entry.meta.find((f) => [...f.words].some((w) => hits.has(w)));
      via = m?.text.trim();
    }
  } else if (candidate !== -1 && headingCovers(candidate)) {
    resultField = 'heading';
    const h = source.headings[candidate];
    section = { id: h.id, text: h.text };
    snippet = highlight(entry.headings[candidate], hits);
  } else {
    resultField = 'body';
    const inBody = uncovered.find((p) => p.field === 'body') ?? uncovered[0];
    const at = match.bodyAt !== -1 ? match.bodyAt : firstWord(entry.body, [...expansions[inBody.i].keys()]);
    snippet = at > 0 ? passage(entry.body, at, hits) : highlight(entry.summary, hits);
  }

  return {
    id: source.id,
    kind: source.kind,
    title: source.title,
    href: section ? `${source.route}?section=${encodeURIComponent(section.id)}` : source.route,
    date: source.date,
    field: resultField,
    section,
    via,
    titleSegments: trimmed(highlight(entry.title, hits)),
    snippet: trimmed(snippet),
    score: Math.round(score * 100) / 100,
  };
}

/**
 * Every entry that matches all terms of the query, best first. Ties go to case studies, then projects, then
 * essays and pages, then the newer entry, then the id, so the order never depends on the order of the input.
 */
export function search(index: SearchIndex, query: string): SearchResult[] {
  const words = queryWords(query);
  const terms = queryTerms(query);
  if (!terms.length) return [];
  const expansions = terms.map((t) => expand(t, index.vocabulary, index.known));
  if (expansions.some((e) => e.size === 0)) return [];
  const results: SearchResult[] = [];
  for (const entry of index.entries) {
    const r = scoreEntry(entry, words, terms, expansions);
    if (r) results.push(r);
  }
  return results.sort(
    (a, b) =>
      b.score - a.score ||
      KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind) ||
      b.date.localeCompare(a.date) ||
      (a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
  );
}

/**
 * Results by content type, each group in rank order, the groups in the order of their best results, so the
 * first result shown is the best match overall.
 */
export function groupResults(results: SearchResult[]): ResultGroup[] {
  const order: SearchKind[] = [];
  for (const r of results) if (!order.includes(r.kind)) order.push(r.kind);
  return order.map((kind) => ({ kind, results: results.filter((r) => r.kind === kind) }));
}
