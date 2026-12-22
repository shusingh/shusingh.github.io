import fs from 'node:fs';
import path from 'node:path';

import {
  SITE_DESCRIPTION,
  SITE_ORIGIN,
  SITE_TITLE,
} from '../src/lib/site';
import { HOME } from '../src/content/pages/home';
import { topics } from '../src/data/discovery';
import {
  distDir,
  loadProjectFrontmatter,
  loadWorkFrontmatter,
  loadWritingFrontmatter,
} from './lib/content';

interface StaticRouteMeta {
  path: string;
  title: string;
  description: string;
  type: 'website' | 'article';
  image: string;
  /** Pages that hold only the visitor's own data are kept out of search engines. */
  noIndex?: boolean;
}

function escapeAttribute(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeText(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function canonicalPath(routePath: string): string {
  return routePath === '/' ? '' : routePath;
}

function routeUrl(routePath: string): string {
  return `${SITE_ORIGIN}${canonicalPath(routePath)}`;
}

function upsertMeta(html: string, attribute: 'name' | 'property', key: string, content: string): string {
  const tag = `<meta ${attribute}="${escapeAttribute(key)}" content="${escapeAttribute(content)}" />`;
  const pattern = new RegExp(`<meta\\s+${attribute}=["']${key}["'][^>]*>`, 'i');
  if (pattern.test(html)) {
    return html.replace(pattern, tag);
  }
  return html.replace('</head>', `    ${tag}\n</head>`);
}

function upsertCanonical(html: string, href: string): string {
  const tag = `<link rel="canonical" href="${escapeAttribute(href)}" />`;
  const pattern = /<link\s+rel=["']canonical["'][^>]*>/i;
  if (pattern.test(html)) {
    return html.replace(pattern, tag);
  }
  return html.replace('</head>', `    ${tag}\n</head>`);
}

function applyMeta(template: string, meta: StaticRouteMeta): string {
  const fullTitle = meta.title === SITE_TITLE ? SITE_TITLE : `${meta.title} | Shubham Singh`;
  let html = template.replace(/<title>.*?<\/title>/is, `<title>${escapeText(fullTitle)}</title>`);
  html = upsertCanonical(html, routeUrl(meta.path));
  html = upsertMeta(html, 'name', 'description', meta.description);
  html = upsertMeta(html, 'property', 'og:title', fullTitle);
  html = upsertMeta(html, 'property', 'og:description', meta.description);
  html = upsertMeta(html, 'property', 'og:url', routeUrl(meta.path));
  html = upsertMeta(html, 'property', 'og:type', meta.type);
  html = upsertMeta(html, 'property', 'og:image', meta.image);
  html = upsertMeta(html, 'name', 'twitter:card', 'summary_large_image');
  html = upsertMeta(html, 'name', 'twitter:title', fullTitle);
  html = upsertMeta(html, 'name', 'twitter:description', meta.description);
  html = upsertMeta(html, 'name', 'twitter:image', meta.image);
  if (meta.noIndex) html = upsertMeta(html, 'name', 'robots', 'noindex, nofollow');
  return html;
}

function outputPath(routePath: string): string {
  if (routePath === '/') {
    return path.join(distDir, 'index.html');
  }
  return path.join(distDir, routePath.replace(/^\//, ''), 'index.html');
}

function writeRoute(template: string, meta: StaticRouteMeta, body: string): void {
  const filePath = outputPath(meta.path);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const html = applyMeta(template, meta);
  if (!html.includes('<div id="root"></div>') || !body.includes('<h1')) throw new Error('Empty page at ' + meta.path);
  fs.writeFileSync(filePath, html.replace('<div id="root"></div>', () => `<div id="root" data-route="${meta.path}">${body}</div>`));
}

export async function buildStaticMeta(): Promise<void> {
  const { render } = await import('../dist-ssr/prerender.js');
  const templatePath = path.join(distDir, 'index.html');
  const template = fs.readFileSync(templatePath, 'utf-8');

  const staticRoutes: StaticRouteMeta[] = [
    {
      path: '/',
      title: SITE_TITLE,
      description: SITE_DESCRIPTION,
      type: 'website',
      image: `${SITE_ORIGIN}/og/default.png`,
    },
    {
      path: '/work',
      title: 'Work',
      description:
        'Selected production case studies in agentic AI, distributed orchestration, and platform design at Amazon.',
      type: 'website',
      image: `${SITE_ORIGIN}/og/default.png`,
    },
    {
      path: '/writing',
      title: 'Writing',
      description:
        'Working notes on AI infrastructure, distributed systems, retrieval, and production engineering. Long-form, no listicles.',
      type: 'website',
      image: `${SITE_ORIGIN}/og/default.png`,
    },
    {
      path: '/projects',
      title: 'Projects',
      description:
        'Open source contributions and side projects by Shubham Singh, including RAG infrastructure, distributed systems experiments, and developer tools.',
      type: 'website',
      image: `${SITE_ORIGIN}/og/default.png`,
    },
    {
      path: '/about',
      title: 'About',
      description:
        'Shubham Singh, SDE II at Amazon, working on agentic AI systems and distributed infrastructure.',
      type: 'website',
      image: `${SITE_ORIGIN}/og/default.png`,
    },
    {
      path: '/now',
      title: 'Now',
      description: 'What Shubham Singh is working on, learning, and reading right now.',
      type: 'website',
      image: `${SITE_ORIGIN}/og/default.png`,
    },
    {
      path: '/overview',
      title: 'Profile',
      description: HOME.intro,
      type: 'website',
      image: `${SITE_ORIGIN}/og/default.png`,
    },
    {
      path: '/resume',
      title: 'Resume',
      description: 'Resume of Shubham Singh, SDE II at Amazon: experience, skills, projects and education.',
      type: 'website',
      image: `${SITE_ORIGIN}/og/default.png`,
    },
    {
      path: '/topics',
      title: 'Topics',
      description: 'Case studies, projects and essays by Shubham Singh, grouped by topic.',
      type: 'website',
      image: `${SITE_ORIGIN}/og/default.png`,
    },
    {
      path: '/saved',
      title: 'Saved',
      description: 'Case studies, projects and essays saved in this browser.',
      type: 'website',
      image: `${SITE_ORIGIN}/og/default.png`,
      noIndex: true,
    },
  ];

  const topicRoutes: StaticRouteMeta[] = topics.map((topic) => ({
    path: `/topics/${topic.slug}`,
    title: topic.label,
    description: topic.scope,
    type: 'website',
    image: `${SITE_ORIGIN}/og/default.png`,
  }));

  const workRoutes: StaticRouteMeta[] = loadWorkFrontmatter().map((frontmatter) => ({
    path: `/work/${frontmatter.slug}`,
    title: frontmatter.title,
    description: frontmatter.description,
    type: 'article',
    image: `${SITE_ORIGIN}/og/work-${frontmatter.slug}.png`,
  }));

  const writingRoutes: StaticRouteMeta[] = loadWritingFrontmatter().map((frontmatter) => ({
    path: `/writing/${frontmatter.slug}`,
    title: frontmatter.title,
    description: frontmatter.excerpt,
    type: 'article',
    image: `${SITE_ORIGIN}/og/writing-${frontmatter.slug}.png`,
  }));

  const projectRoutes: StaticRouteMeta[] = loadProjectFrontmatter().map((frontmatter) => ({
    path: `/projects/${frontmatter.slug}`,
    title: frontmatter.title,
    description: frontmatter.description,
    type: 'article',
    image: `${SITE_ORIGIN}/og/project-${frontmatter.slug}.png`,
  }));

  const routes = [...staticRoutes, ...topicRoutes, ...workRoutes, ...projectRoutes, ...writingRoutes];
  for (const meta of routes) writeRoute(template, meta, await render(meta.path));
  console.log(`[static-meta] wrote ${routes.length} HTML entry points`);
}
