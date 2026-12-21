import { isValidElement, type ReactNode } from 'react';

/** The code exactly as written: the text of the block without the final newline the renderer adds. */
export function codeText(pre: HTMLPreElement): string {
  const text = (pre.querySelector('code') ?? pre).textContent ?? '';
  return text.endsWith('\n') ? text.slice(0, -1) : text;
}

/** The caption of the figure an element sits in, as plain text. */
export function captionOf(el: Element): string {
  return el.closest('figure')?.querySelector('figcaption')?.textContent?.trim() ?? '';
}

/** The plain text of rendered content (a heading's words, inline code included), as its textContent would read. */
export function nodeText(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(nodeText).join('');
  if (isValidElement<{ children?: ReactNode }>(node)) return nodeText(node.props.children);
  return '';
}

/** A figure's name cut to a length that reads well in a control's name. */
export function shortName(text: string): string {
  return text.length > 90 ? `${text.slice(0, 87).trimEnd()}...` : text;
}
