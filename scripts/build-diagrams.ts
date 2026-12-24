// Renders the diagrams in diagrams/ to WebP images in public/diagrams/, and for
// the light theme in public/day/diagrams/, using
// the site's own typefaces. A diagram is either a spec module (diagrams/*.ts,
// built with scripts/diagrams/kit.ts, default-exporting a Diagram) or a plain
// SVG file. Run with `npm run diagrams` after editing one; the outputs are
// committed so the site build does not depend on this step.
//
// Diagrams are rasterized because an SVG loaded through <img> cannot use the
// page's web fonts. Pass diagram names to render only those.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import zlib from 'node:zlib';

import { Resvg } from '@resvg/resvg-js';
import sharp from 'sharp';

import { toDay, type Diagram } from './diagrams/kit';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const sourceDir = path.join(root, 'diagrams');
const outputs = [
  { dir: path.join(root, 'public', 'diagrams'), recolour: (svg: string) => svg },
  { dir: path.join(root, 'public', 'day', 'diagrams'), recolour: toDay },
];
const fontCacheDir = path.join(root, 'node_modules', '.cache', 'diagram-fonts');

// Rendered at twice the SVG's size so text stays sharp on high-density screens.
const SCALE = 2;

const FONTS = [
  '@fontsource/m-plus-2/files/m-plus-2-latin-400-normal.woff',
  '@fontsource/m-plus-2/files/m-plus-2-latin-500-normal.woff',
  '@fontsource/m-plus-2/files/m-plus-2-latin-600-normal.woff',
  '@fontsource/m-plus-1-code/files/m-plus-1-code-latin-400-normal.woff',
  '@fontsource/m-plus-1-code/files/m-plus-1-code-latin-500-normal.woff',
];

/**
 * Converts a WOFF 1.0 font to the TrueType/OpenType file it wraps, which is
 * what resvg can load. WOFF stores each table, optionally zlib-compressed,
 * after a directory; the sfnt rebuilds that as an offset table and a
 * 4-byte-aligned table directory.
 */
function woffToSfnt(woff: Buffer): Buffer {
  if (woff.toString('latin1', 0, 4) !== 'wOFF') {
    throw new Error('not a WOFF 1.0 font');
  }
  const flavor = woff.readUInt32BE(4);
  const numTables = woff.readUInt16BE(12);

  const tables = Array.from({ length: numTables }, (_, i) => {
    const entry = 44 + i * 20;
    const tag = woff.readUInt32BE(entry);
    const offset = woff.readUInt32BE(entry + 4);
    const compLength = woff.readUInt32BE(entry + 8);
    const origLength = woff.readUInt32BE(entry + 12);
    const checksum = woff.readUInt32BE(entry + 16);
    const raw = woff.subarray(offset, offset + compLength);
    const data = compLength < origLength ? zlib.inflateSync(raw) : raw;
    return { tag, checksum, data };
  });

  const entrySelector = Math.floor(Math.log2(numTables));
  const searchRange = 2 ** entrySelector * 16;
  const header = Buffer.alloc(12 + numTables * 16);
  header.writeUInt32BE(flavor, 0);
  header.writeUInt16BE(numTables, 4);
  header.writeUInt16BE(searchRange, 6);
  header.writeUInt16BE(entrySelector, 8);
  header.writeUInt16BE(numTables * 16 - searchRange, 10);

  const chunks: Buffer[] = [header];
  let offset = header.length;
  tables.forEach((table, i) => {
    const entry = 12 + i * 16;
    header.writeUInt32BE(table.tag, entry);
    header.writeUInt32BE(table.checksum, entry + 4);
    header.writeUInt32BE(offset, entry + 8);
    header.writeUInt32BE(table.data.length, entry + 12);
    const padding = (4 - (table.data.length % 4)) % 4;
    chunks.push(table.data, Buffer.alloc(padding));
    offset += table.data.length + padding;
  });
  return Buffer.concat(chunks);
}

async function prepareFonts(): Promise<string[]> {
  await fs.mkdir(fontCacheDir, { recursive: true });
  return Promise.all(
    FONTS.map(async (font) => {
      const target = path.join(fontCacheDir, path.basename(font, '.woff') + '.ttf');
      const woff = await fs.readFile(path.join(root, 'node_modules', font));
      await fs.writeFile(target, woffToSfnt(woff));
      return target;
    })
  );
}

async function loadSvg(file: string): Promise<string> {
  const full = path.join(sourceDir, file);
  if (file.endsWith('.svg')) return fs.readFile(full, 'utf8');
  const mod = (await import(pathToFileURL(full).href)) as { default: Diagram };
  return mod.default.render();
}

async function main(): Promise<void> {
  const only = process.argv.slice(2);
  const fontFiles = await prepareFonts();
  for (const { dir } of outputs) await fs.mkdir(dir, { recursive: true });
  const sources = (await fs.readdir(sourceDir)).filter(
    (file) => /\.(svg|ts)$/.test(file) && (only.length === 0 || only.includes(file.replace(/\.(svg|ts)$/, '')))
  );

  for (const file of sources) {
    const name = file.replace(/\.(svg|ts)$/, '');
    const svg = await loadSvg(file);
    for (const { dir, recolour } of outputs) {
      const resvg = new Resvg(recolour(svg), {
        font: { fontFiles, loadSystemFonts: false, defaultFontFamily: 'M PLUS 2' },
        fitTo: { mode: 'zoom', value: SCALE },
      });
      const png = resvg.render().asPng();
      const outPath = path.join(dir, `${name}.webp`);
      // Flat diagram colors compress far better losslessly than with lossy
      // quantization, which also blurs thin lines and small text.
      const info = await sharp(png).webp({ lossless: true, effort: 6 }).toFile(outPath);
      console.log(
        `[diagrams] ${file} -> ${path.relative(root, outPath)} ` +
          `(${info.width}x${info.height}, ${(info.size / 1024).toFixed(0)} KB)`
      );
    }
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
