import { glyphs } from '@/particles/symbols';

import { topLayerHost } from './fireflies';
import './pop.css';

/*
 * A click or tap anywhere pops a handful of the site's symbols out of the pointer; now and then one of them is a
 * small text face. Nothing listens to the layer, so it never gets in the way of what was clicked.
 */

const calm = matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)');
const FACES = ['<3', ':)', ';)', '^^', ':D'];
const INKS = ['--paper', '--paper', '--kin', '--shu', '--mizu'];
/** How often a burst carries a face. */
const FACE_CHANCE = 0.3;
/** Symbols on screen at once, so quick clicking stays light. */
const MOST = 240;
/** A mouse press that travels further than this is a drag or a text selection. A touch drag scrolls and never clicks. */
const SLACK = 6;

const layer = document.createElement('div');
layer.id = 'pops';
layer.setAttribute('aria-hidden', 'true');

const between = (from: number, to: number) => from + Math.random() * (to - from);
const pick = <T>(from: ArrayLike<T>) => from[Math.floor(Math.random() * from.length)];

const smooth = (t: number) => {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
};

/** How quickly the air stops a symbol, per second, and how hard it falls, in px per second squared. */
const DRAG = 5.5;
const GRAVITY = 420;
const STEPS = 30;

/**
 * One throw as keyframes: launched hard, slowed by the air, then sinking. The path is worked out in full here and
 * played by the browser's compositor, so it stays even while the page is busy, and as a single motion it never
 * pauses between stages.
 */
function flight(dx: number, dy: number, spin: number, seconds: number): Keyframe[] {
  return Array.from({ length: STEPS + 1 }, (_, i) => {
    // Closer together at the start, where the speed changes fastest.
    const offset = (i / STEPS) ** 1.5;
    const t = offset * seconds;
    const thrown = 1 - Math.exp(-DRAG * t);
    const fall = (GRAVITY / DRAG) * (t - thrown / DRAG);
    const scale = (0.3 + 0.7 * smooth(t / 0.14)) * (1 - 0.35 * smooth((offset - 0.5) / 0.5));
    return {
      offset,
      transform: `translate(-50%, -50%) translate(${(dx * thrown).toFixed(2)}px, ${(dy * thrown + fall).toFixed(2)}px) rotate(${(spin * (0.7 * thrown + 0.3 * offset)).toFixed(2)}deg) scale(${scale.toFixed(3)})`,
      opacity: smooth(t / 0.06) * (1 - smooth((offset - 0.45) / 0.55)),
    };
  });
}

function pop(x: number, y: number) {
  // Read once the click has been handled: a dialog it opened or closed changes what is on top.
  const host = topLayerHost();
  if (layer.parentElement !== host) host.append(layer);
  const count = Math.round(between(18, 24));
  const face = Math.random() < FACE_CHANCE ? Math.floor(Math.random() * count) : -1;
  const turn = Math.random() * Math.PI * 2;
  for (let i = 0; i < count; i++) {
    const symbol = document.createElement('span');
    symbol.textContent = i === face ? pick(FACES) : pick(glyphs);
    symbol.style.cssText = `left:${x}px;top:${y}px;color:var(${pick(INKS)});font-size:${i === face ? 15 : between(9, 15)}px`;
    // Spread evenly around the pointer with a little disorder, thrown slightly upward.
    const angle = turn + ((i + between(-0.3, 0.3)) / count) * Math.PI * 2;
    const reach = between(26, 84);
    // A face stays nearly upright, so it can be read.
    const spin = i === face ? between(-14, 14) : between(-170, 170);
    const seconds = between(0.85, 1.2);
    layer.append(symbol);
    symbol.animate(flight(Math.cos(angle) * reach, Math.sin(angle) * reach - 20, spin, seconds), {
      duration: seconds * 1000,
      fill: 'both',
    }).onfinish = () => {
      symbol.remove();
      if (!layer.childElementCount) layer.remove();
    };
  }
  while (layer.childElementCount > MOST) layer.firstElementChild?.remove();
}

let downX = 0,
  downY = 0,
  mouse = true;
window.addEventListener(
  'pointerdown',
  (e) => {
    downX = e.clientX;
    downY = e.clientY;
    mouse = e.pointerType === 'mouse';
  },
  { passive: true, capture: true },
);
window.addEventListener(
  'click',
  (e) => {
    // detail is 0 for a click made with the keyboard, which has no place on the screen.
    if (!e.isTrusted || !e.detail || calm.matches) return;
    if (mouse && Math.hypot(e.clientX - downX, e.clientY - downY) > SLACK) return;
    if (e.target instanceof Element && e.target.closest('input,textarea,select,[contenteditable=true]')) return;
    const { clientX, clientY } = e;
    requestAnimationFrame(() => pop(clientX, clientY));
  },
  true,
);
