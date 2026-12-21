import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '..', '..');

interface FontSpec {
  name: string;
  weight: number;
  style: 'normal' | 'italic';
  filePath: string;
}

const FONTS: FontSpec[] = [
  {
    name: 'Zen Old Mincho',
    weight: 400,
    style: 'normal',
    filePath: 'node_modules/@fontsource/zen-old-mincho/files/zen-old-mincho-latin-400-normal.woff',
  },
  {
    name: 'Zen Old Mincho',
    weight: 500,
    style: 'normal',
    filePath: 'node_modules/@fontsource/zen-old-mincho/files/zen-old-mincho-latin-500-normal.woff',
  },
  {
    name: 'Zen Old Mincho',
    weight: 600,
    style: 'normal',
    filePath: 'node_modules/@fontsource/zen-old-mincho/files/zen-old-mincho-latin-600-normal.woff',
  },
];

export interface LoadedFont {
  name: string;
  data: ArrayBuffer;
  weight: number;
  style: 'normal' | 'italic';
}

async function loadOne(spec: FontSpec): Promise<LoadedFont> {
  const buffer = await fs.readFile(path.join(projectRoot, spec.filePath));
  return {
    name: spec.name,
    data: buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength),
    weight: spec.weight,
    style: spec.style,
  };
}

export async function loadFonts(): Promise<LoadedFont[]> {
  return Promise.all(FONTS.map(loadOne));
}
