import GithubSlugger from 'github-slugger';

/*
 * Build-time extraction from raw MDX, shared by vite.config.ts (the virtual content modules) and the tests.
 * Runs in Node; no DOM.
 */

export interface Heading {
  /** The id rehype-slug gives the rendered heading, so links and the Contents rail agree. */
  id: string;
  text: string;
  depth: 2 | 3 | 4;
}

const FRONTMATTER = /^---[\s\S]*?---/;

/** Plain text of an MDX file: frontmatter, imports, code, JSX and markdown marks removed. */
export function plainText(raw: string): string {
  return (
    raw
      .replace(FRONTMATTER, ' ')
      .replace(/^import[\s\S]*?from\s+['"][^'"]+['"];?/gm, ' ')
      .replace(/```[\s\S]*?```/g, ' ')
      // List markers at the start of a line ("- ", "* ", "1. "), so a snippet reads as prose.
      .replace(/^[ \t]*(?:[-*+]|\d+\.)[ \t]+/gm, ' ')
      .replace(/-{3,}/g, ' ')
      .replace(/<[^>]+>/g, ' ')
      // A link searches by its words, not its address.
      .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
      .replace(/https?:\/\/\S+/g, ' ')
      .replace(/[#>*_`[\]()|]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
  );
}

/** The visible text of a markdown heading line, as rehype-slug sees it after rendering. */
function headingText(source: string): string {
  return source
    .replace(/\s+#+\s*$/, '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/(\*\*|__)(.*?)\1/g, '$2')
    .replace(/(\*|_)(.*?)\1/g, '$2')
    .replace(/\\([\\`*_{}[\]()#+\-.!])/g, '$1')
    .trim();
}

/** Every h2 to h4 heading of an MDX article with the id rehype-slug assigns (duplicates get -1, -2). */
export function headings(raw: string): Heading[] {
  const slugger = new GithubSlugger();
  const found: Heading[] = [];
  let fenced = false;
  const body = raw.replace(FRONTMATTER, '');
  for (const line of body.split('\n')) {
    if (/^\s*(```|~~~)/.test(line)) fenced = !fenced;
    if (fenced) continue;
    const match = /^(#{1,6})\s+(.+)$/.exec(line);
    if (!match) continue;
    const text = headingText(match[2]);
    // rehype-slug numbers every heading, including any h1 or h5, so the slugger sees them all.
    const id = slugger.slug(text);
    const depth = match[1].length;
    if (depth >= 2 && depth <= 4) found[found.length] = { id, text, depth: depth as 2 | 3 | 4 };
  }
  return found;
}

/** The frontmatter slug, read without a YAML parser (the content loader validates the rest). */
export function slugOf(raw: string): string | undefined {
  return /^slug:\s*['"]?([^'"\n]+)['"]?/m.exec(raw)?.[1]?.trim();
}
