/*
 * Facts about Shubham and the site, in one place, from the resume PDF; edit them here and every page follows.
 */

import { NOW_DATE } from '@/lib/site';

export const SITE = {
  name: 'Shubham Singh',
  title: 'Shubham Singh | Software Engineer',
  description: 'SDE II at Amazon building production agentic AI systems and distributed infrastructure on AWS.',
  eyebrow: 'SDE II · Amazon · Seattle',
  email: 'shubh.singh.dev@gmail.com',
  resumePdf: '/Shubham_Resume.pdf',
  links: {
    github: 'https://github.com/shusingh',
    linkedin: 'https://www.linkedin.com/in/shusingh/',
    site: 'https://shusingh.github.io',
  },
  /** Month of the last change to the Now page's words, derived at build time (vite.config.ts). */
  nowDate: NOW_DATE.split(' · ')[0],
  nowPlace: 'Seattle',
  footerStatement: 'Always happy to talk about agentic systems, distributed infra, or AI startups doing serious engineering work.',
} as const;

export const mailto = `mailto:${SITE.email}`;
