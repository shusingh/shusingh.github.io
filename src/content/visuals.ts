/*
 * Screenshots that stand for a project in the indexes, with their descriptions;
 * projects without one are shown by their own system sketch (frontmatter `diagram`) instead.
 */
export const PROJECT_VISUALS: Record<string, { src: string; alt: string; position?: string }> = {
  'agent-replay': {
    src: '/agent-replay-demo-poster.jpg',
    alt: 'Agent Replay: a trace of an agent run drawn as a canvas waterfall of colored spans.',
    position: 'left top',
  },
  'trip-planner': {
    src: '/michi-landing.jpg',
    alt: "The Michi landing page: the headline 'Plan your perfect trip with AI' over a faded 3D map of Kyoto.",
    position: 'left center',
  },
  'kanban-board': {
    src: '/driftboard-board.jpg',
    alt: 'The Driftboard board: five columns of cards with priority badges, labels and checklist progress.',
    position: 'left top',
  },
  'one-line': {
    src: '/one-line-app.jpg',
    alt: "The One Line journal: a 'How was today?' composer with a single-sentence input and a five-mood scale.",
  },
  jotdown: {
    src: '/jotdown-note.png',
    alt: 'A Jotdown sticky note titled Today, showing live-rendered markdown with checkboxes and a code block.',
    position: 'center top',
  },
  'chill-pixel': {
    src: '/chill-pixel.jpg',
    alt: 'Chill Pixel: a pixel-art forest scene at dusk with a small robot and a now-playing lofi track card.',
  },
};
