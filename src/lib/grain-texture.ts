import { mode, onMode } from './mode';

/**
 * Makes a small tile of film-like grain and exposes it as --grain-texture, a light speckle with its own
 * transparency, so it can sit in the page background with no blend layer over the moving artwork.
 */
export function installGrainTexture() {
  onMode(paintGrain);
  paintGrain();
}

function paintGrain() {
  const day = mode() === 'light';
  const size = 160;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const img = ctx.createImageData(size, size);
  let seed = 20261220;
  for (let i = 0; i < size * size; i++) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const v = (seed >>> 24) / 255;
    const light = v > 0.5;
    img.data[i * 4] = light ? (day ? 255 : 236) : day ? 40 : 4;
    img.data[i * 4 + 1] = light ? (day ? 255 : 228) : day ? 88 : 14;
    img.data[i * 4 + 2] = light ? (day ? 252 : 210) : day ? 82 : 16;
    img.data[i * 4 + 3] = Math.round(Math.abs(v - 0.5) * 2 * (day ? (light ? 30 : 7) : 14));
  }
  ctx.putImageData(img, 0, 0);
  document.documentElement.style.setProperty('--grain-texture', `url(${canvas.toDataURL('image/png')})`);
}
