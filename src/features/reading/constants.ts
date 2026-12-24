import type { OverviewAspect } from '@/data/types';

export const READING_STRINGS = {
  tools: 'Reading tools',
  view: {
    label: 'Read as',
    overview: 'Overview',
    full: 'Full case study',
  },
  overview: {
    title: 'In brief',
    aspects: {
      problem: 'Problem',
      responsibility: 'Responsibility',
      decision: 'Decision',
      tradeoff: 'Trade-off',
      outcome: 'Outcome',
    } satisfies Record<OverviewAspect, string>,
    jumpsTitle: 'Go deeper',
    readFull: 'Read the full case study',
  },
  resume: {
    action: 'Continue reading',
    at: (section: string) => `at ${section}`,
    dismiss: 'Forget this reading position',
  },
  more: 'More',
  focus: {
    enter: 'Focus mode',
    exitShort: 'Exit',
    /** Read after exitShort; hidden visually on narrow screens, where the header has little room. */
    exitMore: 'focus mode',
    entered: 'Focus mode on. Press Escape to leave it.',
    left: 'Focus mode off.',
  },
  print: 'Print or save as PDF',
  link: {
    copy: 'Copy link',
    copied: 'Copied',
    refused: 'Copy it from the address bar',
    announceCopied: 'Link to this page copied.',
    announceRefused: 'Copying is blocked in this browser. The link is in the address bar.',
  },
  code: {
    copy: 'Copy',
    copyLabel: 'Copy code',
    copied: 'Copied',
    selected: 'Selected',
    announceCopied: 'Code copied to the clipboard.',
    announceSelected: 'Copying is blocked in this browser, so the code is selected instead. Copy it with your keyboard or the context menu.',
    /** Names a code block that scrolls sideways: its place among the blocks of its section, its language and its section. */
    region: ({ n, language, section }: { n: number; language?: string; section?: string }) =>
      [n > 1 ? `Code ${n}` : 'Code', language, section ? `in ${section}` : '', 'scrolls sideways'].filter(Boolean).join(', '),
    languages: { bash: 'Bash', json: 'JSON', python: 'Python', ts: 'TypeScript', tsx: 'TypeScript', js: 'JavaScript' } as Record<string, string>,
  },
  section: {
    label: (section: string) => `Link to section: ${section}`,
    announceCopied: 'Link to this section copied.',
    announceFailed: 'The link to this section is in the address bar.',
  },
  figure: {
    expand: 'Expand figure',
    expandLabel: (name: string) => `Expand figure: ${name}`,
    dialog: 'Figure viewer',
    /** The viewer's accessible name, saying which figure it shows. */
    dialogLabel: (name: string) => `Figure viewer: ${name}`,
    close: 'Close',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    fit: 'Fit',
    reset: 'Reset',
    zoom: (percent: number) => `${percent}%`,
    announceZoom: (percent: number) => `Zoom ${percent}%`,
    hint: 'Drag or use the arrow keys to move around. Plus and minus zoom, 0 resets.',
    hintTouch: 'Drag with one finger to move around, and pinch to zoom.',
    altLabel: 'Description',
    fallbackName: 'figure',
  },
} as const;
