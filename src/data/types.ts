/*
 * Shared shapes for the reviewable datasets that feed the Grain release features.
 * Every dataset is keyed by a stable entry identity: "work:<slug>", "projects:<slug>" or "writing:<slug>".
 * A `source` field always names a heading id inside the entry's MDX article (rehype-slug / github-slugger
 * of the heading text, e.g. "## Hybrid retrieval: BM25 plus kNN" -> "hybrid-retrieval-bm25-plus-knn"),
 * or "frontmatter" when the fact comes from the entry's frontmatter.
 */

export type EntryId = `work:${string}` | `projects:${string}` | `writing:${string}`;

/* ---------- Quick-read case study overviews ---------- */

export type OverviewAspect = 'problem' | 'responsibility' | 'decision' | 'tradeoff' | 'outcome';

export interface OverviewPoint {
  aspect: OverviewAspect;
  /** One or two plain sentences, grounded in the article. */
  text: string;
  /** Heading id (or "frontmatter") the point is drawn from, for factual review. */
  source: string;
}

export interface CaseOverview {
  id: EntryId;
  /** In order: problem, responsibility, decision, tradeoff, outcome. 100 to 170 words in total. */
  points: OverviewPoint[];
  /** Two to four useful jumps into the full article: heading id plus a short label. */
  jumps: { section: string; label: string }[];
}

/* ---------- Search aliases, related work, topics ---------- */

export interface CuratedLink {
  to: EntryId;
  /** The genuine common thread, as a short phrase shown to readers (at most about 70 characters). */
  thread: string;
}

export interface Topic {
  slug: string;
  label: string;
  /** One sentence describing what the collection covers. */
  scope: string;
  /** Other words visitors may search for this topic (spelling variants, abbreviations). */
  aliases: string[];
  /** Original frontmatter tags or tech values (exact strings, case-insensitive match) that place an entry in this topic. */
  tags: string[];
  /** Entries that belong even though no tag maps them (each with a source-supported reason in a comment). */
  include: EntryId[];
  /** Entries a tag would pull in that do not genuinely belong. */
  exclude: EntryId[];
}

/* ---------- Interactive architecture walkthroughs ---------- */

export type NodeKind = 'actor' | 'interface' | 'service' | 'agent' | 'model' | 'store' | 'queue' | 'external' | 'control';

export interface ArchNode {
  id: string;
  label: string;
  kind: NodeKind;
  /** Grid position for the schematic: col 0..5 left to right, row 0..3 top to bottom. No two nodes share a cell. */
  col: number;
  row: number;
  /** What this part does, in one or two sentences. */
  responsibility: string;
  /** Why it exists or the decision behind it, when the article says so. */
  why?: string;
  source: string;
}

export interface ArchEdge {
  id: string;
  from: string;
  to: string;
  label?: string;
}

export interface ArchStep {
  title: string;
  /** What happens at this step and why. */
  text: string;
  /** Nodes and edges active during the step. */
  nodes: string[];
  edges: string[];
  /** "described": the article states this behaviour. "conceptual": an explanatory simplification, flagged to readers. */
  basis: 'described' | 'conceptual';
  source: string;
}

export interface ArchScenario {
  id: string;
  label: string;
  kind: 'normal' | 'failure';
  steps: ArchStep[];
}

export interface Walkthrough {
  id: EntryId;
  title: string;
  /** One sentence orienting the reader. */
  summary: string;
  nodes: ArchNode[];
  edges: ArchEdge[];
  /** First scenario is the normal path. Failure scenarios only where the article documents them. */
  scenarios: ArchScenario[];
  /** Things a reader might expect that the article does not document, so they are deliberately not shown. */
  omissions: string[];
}

/* ---------- Engineering timeline ---------- */

export interface TimelineMilestone {
  id: string;
  /** At source precision: "2024", "2024-06" or "2024-06-15". Never more precise than the source. */
  date: string;
  /** End of a period, same precision rules, or "present". */
  end?: string;
  dateKind: 'period' | 'milestone';
  category: 'role' | 'education' | 'milestone';
  title: string;
  /** Optional short line, grounded. */
  detail?: string;
  /** Where the event leads: an entry, a résumé section anchor on /resume, or a public URL. */
  link: { entry: EntryId } | { resume: string } | { href: string };
  /** Where the fact comes from, e.g. "Shubham_Resume.pdf: Experience" or "about page". */
  source: string;
}
