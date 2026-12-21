import type { ProjectKind, ProjectStatus } from '@/content/types';

export const PROJECT_STRINGS = {
  kind: { personal: 'Personal project', contribution: 'Open source' } as Record<ProjectKind, string>,
  status: {
    active: 'Active',
    merged: 'Merged',
    open: 'Open PR',
    closed: 'Closed',
    released: 'Released',
    wip: 'In progress',
  } as Record<ProjectStatus, string>,
  live: 'Live demo',
  topics: 'Topics',
  outcome: 'Result',
} as const;
