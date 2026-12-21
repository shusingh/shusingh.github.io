/*
 * Breaks long paragraphs in the MDX content into shorter ones at sentence boundaries, at build time.
 * A paragraph of more than about 330 characters runs past nine lines in a phone's column, which reads
 * as a wall; splitting between sentences keeps every word and sentence intact and only adds breaks.
 * Only plain text directly inside the paragraph is considered, so links, code and emphasis never split.
 */

interface HNode {
  type: string;
  tagName?: string;
  value?: string;
  properties?: Record<string, unknown>;
  children?: HNode[];
}

const MAX = 330;
const MIN_PIECE = 90;
// Words that end with a full stop without ending a sentence.
const ABBREVIATIONS = /(?:\b(?:e\.g|i\.e|vs|etc|cf|approx|Mr|Ms|Dr|St|No|U\.S|Fig))$/i;

function textLength(node: HNode): number {
  if (node.type === 'text') return node.value?.length ?? 0;
  return (node.children ?? []).reduce((n, c) => n + textLength(c), 0);
}

function collect(node: HNode): string {
  if (node.type === 'text') return node.value ?? '';
  return (node.children ?? []).map(collect).join('');
}

/** Candidate cut points: (child index, offset in that text child, characters before the cut). */
function candidates(children: HNode[]): { child: number; offset: number; before: number }[] {
  const out: { child: number; offset: number; before: number }[] = [];
  let before = 0;
  const endsSentence = (node: HNode | undefined) => {
    if (!node) return false;
    const text = node.type === 'text' ? (node.value ?? '') : collect(node);
    return /[.!?]["”’)]?\s*$/.test(text) && !ABBREVIATIONS.test(text.replace(/[.!?]["”’)]?\s*$/, ''));
  };
  children.forEach((c, i) => {
    if (c.type === 'text' && c.value) {
      // A sentence that starts here, after an element (say, a bold lead-in) that ended one.
      if (i > 0 && children[i - 1].type === 'element' && /^\s+[A-Z“"‘(]/.test(c.value) && endsSentence(children[i - 1])) {
        out.push({ child: i, offset: 0, before });
      }
      const re = /([.!?])(["”’)]?)(\s+)(?=[A-Z“"‘(])/g;
      let m: RegExpExecArray | null;
      while ((m = re.exec(c.value))) {
        const head = c.value.slice(0, m.index);
        if (ABBREVIATIONS.test(head)) continue;
        const offset = m.index + m[1].length + m[2].length;
        out.push({ child: i, offset, before: before + offset });
      }
      // A sentence that ends here, with the next one opening on an element (bold, code, a link).
      const tail = /([.!?])(["”’)]?)\s+$/.exec(c.value);
      if (tail && i < children.length - 1 && children[i + 1].type === 'element' && !ABBREVIATIONS.test(c.value.slice(0, tail.index))) {
        const offset = tail.index + tail[1].length + tail[2].length;
        out.push({ child: i, offset, before: before + offset });
      }
    }
    before += textLength(c);
  });
  return out;
}

function cut(p: HNode, at: { child: number; offset: number }): [HNode, HNode] {
  const kids = p.children ?? [];
  const pivot = kids[at.child];
  const left = [...kids.slice(0, at.child), { type: 'text', value: (pivot.value ?? '').slice(0, at.offset) }];
  const right = [{ type: 'text', value: (pivot.value ?? '').slice(at.offset).replace(/^\s+/, '') }, ...kids.slice(at.child + 1)];
  return [
    { ...p, children: left },
    { ...p, children: right },
  ];
}

function split(p: HNode): HNode[] {
  const total = textLength(p);
  if (total <= MAX) return [p];
  const pieces = Math.ceil(total / (MAX * 0.8));
  const ideal = total / pieces;
  const options = candidates(p.children ?? []).filter((c) => c.before >= MIN_PIECE && total - c.before >= MIN_PIECE);
  if (!options.length) return [p];
  const best = options.reduce((a, b) => (Math.abs(b.before - ideal) < Math.abs(a.before - ideal) ? b : a));
  const [left, right] = cut(p, best);
  return [left, ...split(right)];
}

export function rehypeShortParagraphs() {
  return (tree: HNode) => {
    const walk = (node: HNode) => {
      if (!node.children) return;
      const next: HNode[] = [];
      for (const child of node.children) {
        // A long item in a tight list has its text straight inside the <li>: give it paragraphs to split.
        const kids = child.children ?? [];
        if (child.type === 'element' && child.tagName === 'li' && !kids.some((k) => k.type === 'element' && k.tagName === 'p') && textLength(child) > MAX) {
          const pieces = split({ type: 'element', tagName: 'p', properties: {}, children: kids });
          if (pieces.length > 1) {
            next.push({ ...child, children: pieces });
            continue;
          }
        }
        if (child.type === 'element' && child.tagName === 'p') {
          for (const piece of split(child)) {
            if (next.length && piece !== child) next.push({ type: 'text', value: '\n' });
            next.push(piece);
          }
        } else {
          walk(child);
          next.push(child);
        }
      }
      node.children = next;
    };
    walk(tree);
  };
}
