export const HOME_STRINGS = {
  seeWork: 'See the work',
  contact: 'Get in touch',
  latest: 'Latest essay',
  // Non-breaking spaces keep "2025 to 2026" and "September 2026" on one line in the narrow rail.
  work: { title: 'Selected work', meta: 'Case studies from Amazon, 2025\u00a0to\u00a02026', all: (n: number) => `All ${n} case studies` },
  projects: { title: 'Open source & projects', meta: 'Independent projects and open source', all: (n: number) => `All ${n} projects` },
  writing: { title: 'Writing', meta: 'Notes on production systems', all: (n: number) => `All ${n} essays` },
  now: { title: 'Now', meta: (date: string) => `What I'm focused on · ${date.replace(/ /g, '\u00a0')}`, all: 'The full now page' },
} as const;
