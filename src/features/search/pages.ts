import { RESUME } from '@/content/pages/resume';
import { mailto, SITE } from '@/content/site';

import type { SearchSource } from './engine';

const page = (route: string, title: string, summary: string, meta: string[], body = ''): SearchSource => ({
  id: `pages:${title.toLowerCase()}`,
  kind: 'pages',
  route,
  title,
  summary,
  date: '',
  meta,
  headings: [],
  body,
});

/** What the resume lists, so a language or tool leads to it even when no article mentions it. */
const listed = [...RESUME.skills.map((s) => `${s.label}: ${s.value}.`), ...RESUME.groups.map((g) => `${g.title}: ${g.stack}.`)].join(' ');

/** The pages a visitor asks for by name, and the words they may use instead. */
export const pageSources: SearchSource[] = [
  page('/resume', 'Resume', 'Roles, results, skills and education, with a PDF to download.', ['cv', 'curriculum vitae', 'experience', 'employment', 'education', 'skills'], listed),
  page('/overview', 'Profile', 'The short version: main results, selected projects and contact.', ['overview', 'summary', 'recruiter']),
  page('/about', 'About', 'Who I am, how I work and what I use.', ['bio', 'biography', 'background', SITE.name]),
  page('/now', 'Now', 'What I am working on at the moment.', ['currently']),
  page(mailto, 'Email', SITE.email, ['contact', 'get in touch', 'hire', 'hiring', 'message']),
];
