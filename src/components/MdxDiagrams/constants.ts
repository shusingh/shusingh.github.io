/** Names for diagrams without a caption, built from the diagram's own labels. */
export const DIAGRAM_STRINGS = {
  fallback: 'Diagram',
  path: (labels: string[]) => labels.join(' to '),
  list: (labels: string[]) => labels.join(', '),
  loop: (steps: string[], decision: string) => `${steps.join(' to ')}, then ${decision}`,
  pair: (a: string, b: string) => `${a} and ${b}`,
} as const;
