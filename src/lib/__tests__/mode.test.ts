import { readdirSync, readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { artwork } from '../mode';

describe('artwork by theme', () => {
  it('points only themed files at their day versions', () => {
    expect(artwork('/grain/waymark.webp', 'light')).toBe('/day/grain/waymark.webp');
    expect(artwork('/diagrams/dify-socketio.webp', 'light')).toBe('/day/diagrams/dify-socketio.webp');
    expect(artwork('/shore.webp', 'light')).toBe('/day/shore.webp');
    expect(artwork('/sub/banks.webp', 'light')).toBe('/sub/day/banks.webp');
    expect(artwork('/shubham.jpg', 'light')).toBe('/shubham.jpg');
    expect(artwork('/grain/waymark.webp', 'dark')).toBe('/grain/waymark.webp');
  });

  it.each(['grain', 'diagrams'])('has a day version of every file in public/%s', (dir) => {
    const files = (path: string) => readdirSync(path).filter((f) => f.endsWith('.webp')).sort();
    expect(files(`public/day/${dir}`)).toEqual(files(`public/${dir}`));
  });

  it('matches the pattern the page uses before its code arrives', () => {
    const pattern = /src\.replace\((\/.+?\/), '\$1day\/'\)/;
    const inline = pattern.exec(readFileSync('index.html', 'utf8'))?.[1];
    expect(inline).toBeTruthy();
    expect(pattern.exec(readFileSync('src/lib/mode.ts', 'utf8'))?.[1]).toBe(inline);
  });
});
