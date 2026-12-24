/*
 * Renders the pond still for each entry into public/grain/<slug>.webp, and for the light theme into
 * public/day/grain/<slug>.webp, and records the first in
 * src/particles/stills.json, which the animated miniatures read so the poster and the live scene match.
 *
 *   npx tsx scripts/build-stills.ts            render entries that have no still yet
 *   npx tsx scripts/build-stills.ts --all      re-render every entry and the shoreline
 *
 * An entry's motif comes from the lists in src/particles/motifs.js (add a new slug to the list that suits it);
 * its seed is the first four bytes of the SHA-256 of its slug. Rendering uses the site's own 2D renderer in
 * headless Chromium, served by a Vite dev server on 127.0.0.1 (STILLS_PORT, default 46329).
 */
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import { chromium } from '@playwright/test';
import sharp from 'sharp';
import { createServer } from 'vite';

import { slugOf } from '../src/catalog/extract';
import { motifs } from '../src/particles/motifs.js';

const root = process.cwd();
const manifestPath = path.join(root, 'src/particles/stills.json');
const port = Number(process.env.STILLS_PORT ?? 46329);
const all = process.argv.includes('--all');
const MAX_BYTES = 60_000;

interface Still {
  kind: string;
  seed: number;
  bytes: number;
  hash: string;
}

const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as Record<string, Still>;
const kindOf = new Map(
  Object.entries(motifs as Record<string, string>).flatMap(([kind, slugs]) =>
    slugs.split(' ').map((slug) => [slug, kind] as const)
  )
);

const slugs = ['work', 'projects', 'writing'].flatMap((section) =>
  readdirSync(path.join(root, 'content', section))
    .filter((f) => f.endsWith('.mdx'))
    .map((f) => slugOf(readFileSync(path.join(root, 'content', section, f), 'utf8')))
    .filter((slug): slug is string => Boolean(slug))
);
const missingMotif = slugs.filter((slug) => !kindOf.has(slug));
if (missingMotif.length) {
  console.error(`[stills] add these slugs to a motif in src/particles/motifs.js: ${missingMotif.join(', ')}`);
  process.exit(1);
}
const todo = slugs.filter((slug) => all || !manifest[slug] || !existsSync(path.join(root, 'public/day/grain', `${slug}.webp`)));
if (!todo.length) {
  console.log('[stills] every entry has a still');
  process.exit(0);
}

// Only the renderer module is served, so the site's config (MDX, React) is not loaded, and a one-shot render
// needs no file watching (a busy host may have no watchers to spare).
const server = await createServer({
  configFile: false,
  appType: 'custom',
  optimizeDeps: { noDiscovery: true },
  root,
  server: { host: '127.0.0.1', port, strictPort: true, watch: null },
  logLevel: 'error',
});
await server.listen();
const browser = await chromium.launch();
let changed = 0;
try {
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${port}/src/particles/render-2d.ts`);
  await page.evaluate(async () => {
    const font = new FontFace(
      'M PLUS 1 Code',
      'url(/node_modules/@fontsource/m-plus-1-code/files/m-plus-1-code-latin-500-normal.woff2)',
      { weight: '500' }
    );
    document.fonts.add(await font.load());

    Object.assign(window, {
      still: (await import(/* @vite-ignore */ '/src/particles/motifs.js')).still,
      shoreStill: (await import(/* @vite-ignore */ '/src/particles/shore.js')).shoreStill,
    });
  });
  const setMode = (mode: string) => page.evaluate((m) => void (document.documentElement.dataset.mode = m), mode);
  for (const mode of all ? ['dark', 'light'] : []) {
    await setMode(mode);
    const dir = mode === 'light' ? 'public/day' : 'public';
    const layer = Buffer.from((await page.evaluate('window.shoreStill()')) as string, 'base64');
    const shore = await sharp(`${dir}/banks.webp`)
      .composite([{ input: layer }])
      .webp({ quality: 88 })
      .toBuffer();
    writeFileSync(path.join(root, dir, 'shore.webp'), shore);
  }
  for (const slug of todo) {
    const kind = kindOf.get(slug)!;
    const seed = createHash('sha256').update(slug).digest().readUInt32BE();
    const render = async (mode: string) => {
      await setMode(mode);
      const png = Buffer.from(
        (await page.evaluate(`window.still(${JSON.stringify(kind)}, ${seed})`)) as string,
        'base64'
      );
      let quality = 88;
      let webp: Buffer;
      do {
        webp = await sharp(png).webp({ quality }).toBuffer();
        quality -= 6;
      } while (webp.length > MAX_BYTES && quality > 10);
      return webp;
    };
    writeFileSync(path.join(root, 'public/day/grain', `${slug}.webp`), await render('light'));
    const webp = await render('dark');
    const hash = createHash('sha256').update(webp).digest('hex');
    if (manifest[slug] && manifest[slug].hash !== hash) changed++;
    writeFileSync(path.join(root, 'public/grain', `${slug}.webp`), webp);
    manifest[slug] = { kind, seed, bytes: webp.length, hash };
    console.log(`[stills] ${slug} (${kind}) ${webp.length} bytes`);
  }
  writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
  console.log(`[stills] rendered ${todo.length}${all ? `, ${changed} changed from the recorded hash` : ''}`);
} finally {
  await browser.close();
  await server.close();
}
