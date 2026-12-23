/** The same mix of digits, operators and brackets across the hero and smaller scenes. */
export const glyphs = '01+−×÷=<>{}()[]/;*';
export function glyphIndex(v: number) {
  return v < 0.4 ? Math.floor(v * 5) : v < 0.8 ? 2 + Math.floor((v - 0.4) * 17.4) : 9 + Math.floor((v - 0.8) * 44.9);
}
export function symbolAt(index: number, tick: number) {
  const n = Math.sin(tick * 12.9898 + index * 78.233) * 43758.5453;
  return glyphs[glyphIndex(n - Math.floor(n))];
}
