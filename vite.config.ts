import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

import matter from 'gray-matter';
import mdx from '@mdx-js/rollup';
import react from '@vitejs/plugin-react';
import rehypeSlug from 'rehype-slug';
import remarkFrontmatter from 'remark-frontmatter';
import remarkGfm from 'remark-gfm';
import remarkMdxFrontmatter from 'remark-mdx-frontmatter';
import { defineConfig } from 'vitest/config';

import { headings, plainText, slugOf } from './src/catalog/extract';
import { rehypeShortParagraphs } from './src/lib/rehype-short-paragraphs';

// The Now page's date is the month its words were last revised, written beside them in
// src/content/pages/now.tsx (`updated: 'YYYY-MM'`), so moving or rebasing the file cannot change it.
function nowDate(): string {
  const source = readFileSync('src/content/pages/now.tsx', 'utf8');
  const match = /updated:\s*'(\d{4})-(\d{2})'/.exec(source);
  if (!match) throw new Error("src/content/pages/now.tsx needs updated: 'YYYY-MM'");
  const monthName = new Date(Number(match[1]), Number(match[2]) - 1, 1).toLocaleDateString('en-US', { month: 'long' });
  return `${monthName} ${match[1]} · Seattle`;
}

/*
 * Raw <img> and <a> tags written inside the MDX are renamed to MdxImg and MdxA, so they go through the
 * same components as markdown images and links (src/components/Prose): root paths resolve against the
 * build's base, animated GIFs respect reduced motion, and new-tab links say so to screen readers.
 */
type Node = { type?: string; name?: string | null; children?: Node[] };
function remarkRouteJsx() {
  const rename: Record<string, string> = { img: 'MdxImg', a: 'MdxA' };
  return (tree: Node) => {
    const walk = (node: Node) => {
      if ((node.type === 'mdxJsxFlowElement' || node.type === 'mdxJsxTextElement') && node.name && rename[node.name]) {
        node.name = rename[node.name];
      }
      node.children?.forEach(walk);
    };
    walk(tree);
  };
}

/**
 * Virtual modules read from the MDX on disk at build time, keyed "section:slug":
 * `virtual:content-text`, the plain text of every case study, project and essay (search and filters), and
 * `virtual:content-headings`, each article's headings with the ids rehype-slug gives them (search, section links).
 */
function contentIndex() {
  const modules: Record<string, (raw: string) => unknown> = {
    'virtual:content-text': plainText,
    'virtual:frontmatter': (raw) => {
      const data = { ...matter(raw).data };
      if (data.date instanceof Date) data.date = data.date.toISOString().slice(0, 10);
      return data;
    },
    'virtual:content-headings': headings,
  };
  return {
    name: 'content-index',
    resolveId(source: string) {
      return source in modules ? '\0' + source : null;
    },
    load(this: { addWatchFile(f: string): void }, loaded: string) {
      const extract = loaded.startsWith('\0') ? modules[loaded.slice(1)] : undefined;
      if (!extract) return null;
      const out: Record<string, unknown> = {};
      for (const section of ['work', 'projects', 'writing']) {
        const dir = path.resolve(__dirname, 'content', section);
        for (const f of readdirSync(dir).filter((x) => x.endsWith('.mdx'))) {
          const file = path.join(dir, f);
          this.addWatchFile(file);
          const raw = readFileSync(file, 'utf8');
          // The eager catalogue contains only metadata. Keep article bodies behind explicit imports.
          if (loaded === '\0virtual:frontmatter') {
            out['/content/' + section + '/' + f] = extract(raw);
            continue;
          }
          if (matter(raw).data.draft) continue;
          const slug = slugOf(raw);
          if (slug) out[`${section}:${slug}`] = extract(raw);
        }
      }
      return `export default ${JSON.stringify(out)};`;
    },
  };
}

export default defineConfig({
  test: {
    include: ['src/**/__tests__/*.test.ts'],
  },
  base: '/',
  define: {
    __NOW_DATE__: JSON.stringify(nowDate()),
  },
  resolve: { alias: { '@': path.resolve(__dirname, 'src') } },
  server: { host: '127.0.0.1', port: 46320, strictPort: true },
  preview: { host: '127.0.0.1', port: 46321, strictPort: true },
  build: {
    // Include styles for all routes in the HTML even when the visitor disables JavaScript.
    cssCodeSplit: false,
    rollupOptions: {
      output: {
        manualChunks(id: string) {
          const normalizedId = id.replace(/\\/g, '/');
          if (normalizedId.includes('node_modules/three')) return 'three';
          if (normalizedId.includes('node_modules/react') || normalizedId.includes('node_modules/scheduler')) return 'react';
          return undefined;
        },
      },
    },
  },
  plugins: [
    {
      name: 'preview-static-entries',
      // Match Pages directory URLs in preview, including canonical paths without the trailing slash.
      configurePreviewServer(server) {
        server.middlewares.use((req, _res, next) => {
          const url = req.url ?? '';
          const route = url.split('?', 1)[0];
          if (/^\/[a-z0-9-]+(?:\/[a-z0-9-]+)?$/.test(route)) {
            const file = route + '/index.html';
            if (existsSync(path.join(server.config.build.outDir, file))) req.url = file + url.slice(route.length);
          }
          next();
        });
      },
    },
    {
      enforce: 'pre',
      ...mdx({
        providerImportSource: '@mdx-js/react',
        remarkPlugins: [remarkGfm, remarkFrontmatter, [remarkMdxFrontmatter, { name: 'frontmatter' }], remarkRouteJsx],
        rehypePlugins: [rehypeSlug, rehypeShortParagraphs],
      }),
    },
    react({ include: /\.(mdx|jsx|tsx)$/ }),
    contentIndex(),
  ],
});
