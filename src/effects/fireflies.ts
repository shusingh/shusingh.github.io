import { onOverlayChange } from '@/lib/overlay';

import './fireflies.css';
const ns = 'http://www.w3.org/2000/svg';
const enabled = matchMedia(
  '(pointer:fine) and (hover:hover) and (prefers-reduced-motion:no-preference) and (forced-colors:none)'
);
const layer = document.createElementNS(ns, 'svg');
layer.id = 'fireflies';
layer.setAttribute('aria-hidden', 'true');
layer.setAttribute('width', '1');
layer.setAttribute('height', '1');
layer.setAttribute('focusable', 'false');

// The dot stays at the mouse coordinates. Only the two chevrons travel.
const marks = document.createElementNS(ns, 'g');
marks.style.filter = 'drop-shadow(0 1px 1px var(--cursor-shadow))';
const angles = document.createElementNS(ns, 'path');
angles.setAttribute('fill', 'none');
angles.style.stroke = 'var(--cursor)';
angles.setAttribute('stroke-width', '1.45');
angles.setAttribute('stroke-linecap', 'round');
angles.setAttribute('stroke-linejoin', 'round');
const point = document.createElementNS(ns, 'circle');
point.style.fill = 'var(--shu)';
point.style.stroke = 'var(--cursor-rim)';
point.setAttribute('stroke-width', '1.05');
marks.append(angles, point);
layer.append(marks);

let x = 0,
  y = 0,
  tracking = false,
  pressed = false,
  raf = 0,
  last = 0;
let target: Element | null = null;
type Bounds = { left: number; right: number; middle: number };
let bounds: Bounds | null = null;
let pose: (Bounds & { open: number }) | null = null;

function dismiss() {
  tracking = pressed = false;
  hideAngles();
}

function hideAngles() {
  if (!layer.parentElement) return;
  document.documentElement.removeAttribute('data-fireflies');
  layer.remove();
  cancelAnimationFrame(raf);
  raf = 0;
  target = bounds = pose = null;
}

function draw(now: number) {
  raf = 0;
  const dt = Math.min(42, Math.max(4, now - last));
  last = now;
  const ease = 1 - Math.exp(-dt / (bounds ? 44 : 21));
  const gap = pressed ? (bounds ? 7 : 8) : 10;
  const aim = bounds
    ? {
        left: Math.max(2, bounds.left - gap),
        right: Math.min(window.innerWidth - 2, bounds.right + gap),
        middle: bounds.middle,
        open: 1,
      }
    : { left: x - gap, right: x + gap, middle: y, open: 0 };

  // Follow a free mouse directly and ease just the opening and closing motion.
  let moving = false;
  if (!pose || (!bounds && pose.open < 0.02)) pose = aim;
  else {
    for (const key of ['left', 'right', 'middle', 'open'] as const) {
      const delta = aim[key] - pose[key];
      if (Math.abs(delta) < (key === 'open' ? 0.004 : 0.09)) pose[key] = aim[key];
      else {
        pose[key] += delta * ease;
        moving = true;
      }
    }
  }
  const { left, right, middle, open } = pose;
  const h = 4.4 + open * 2.4,
    w = 3.4 + open * 1.5;
  angles.setAttribute(
    'd',
    `M${left + w} ${middle - h} L${left} ${middle} L${left + w} ${middle + h} ` +
      `M${right - w} ${middle - h} L${right} ${middle} L${right - w} ${middle + h}`
  );
  if (moving) raf = requestAnimationFrame(draw);
}

function measure(anchor: Element): Bounds {
  // The title link on a list row extends over the entire row via ::after.
  const pseudo = getComputedStyle(anchor, '::after');
  const expanded =
    pseudo.position === 'absolute' && pseudo.top === '0px' && pseudo.bottom === '0px' && pseudo.right !== 'auto';
  const box = expanded ? (anchor as HTMLElement).offsetParent || anchor : anchor;
  const rect = box.getBoundingClientRect();
  return {
    left: rect.left + (expanded ? parseFloat(pseudo.left) || 0 : 0),
    right: rect.right - (expanded ? parseFloat(pseudo.right) || 0 : 0),
    middle: rect.top + rect.height / 2,
  };
}

export function topLayerHost(): Element {
  let modal: Element | null = null;
  try {
    const open = document.querySelectorAll('dialog:modal');
    modal = open[open.length - 1] ?? null;
  } catch {
    /* Browsers without :modal keep the layer in the page. */
  }
  return modal || document.fullscreenElement || document.body;
}

// Only the hit element's own text can be under the mouse. Each wrapped line has its
// own rectangle, so the space past a short line stays available to the angles.
function overText(el: Element) {
  for (const node of el.childNodes) {
    if (!(node instanceof Text) || !node.data.trim()) continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    for (const rect of range.getClientRects()) {
      if (x >= rect.left && x < rect.right && y >= rect.top && y < rect.bottom)
        return getComputedStyle(el).userSelect !== 'none';
    }
  }
  return false;
}

function update(el: Element | null) {
  if (!el || !enabled.matches) return dismiss();
  const control = el.closest('a[href],button,summary,[role=button]');
  if (el.closest('input,textarea,select,[contenteditable=true],[data-pannable]') || (!control && overText(el)))
    return hideAngles();
  const anchor = control?.closest(':disabled,[aria-disabled=true]') ? null : control;
  const host = topLayerHost();
  if (layer.parentElement !== host) {
    host.append(layer);
    document.documentElement.setAttribute('data-fireflies', '');
  }
  point.setAttribute('cx', String(x));
  point.setAttribute('cy', String(y));
  point.setAttribute('r', pressed ? '2.4' : '3.2');
  if (target !== anchor) {
    target = anchor;
    bounds = anchor ? measure(anchor) : null;
  }
  if (!raf) {
    last = performance.now() - 8;
    raf = requestAnimationFrame(draw);
  }
}
function move(e: PointerEvent) {
  if (e.pointerType !== 'mouse' || !enabled.matches) return dismiss();
  tracking = true;
  x = e.clientX;
  y = e.clientY;
  pressed = !!(e.buttons & 1);
  update(e.target as Element);
}
// Scrolling can move text into or out of the pointer even while the mouse is still.
function refresh() {
  if (!tracking) return;
  target = null;
  bounds = null;
  update(document.elementFromPoint(x, y));
}
// A modal opening or closing changes the top layer, so the angles move to the new host (or give way to the
// system cursor) without waiting for the mouse to move. Every modal claims the overlay; the frame lets it
// finish opening or closing first.
onOverlayChange(() => requestAnimationFrame(refresh));
for (const event of ['pointermove', 'pointerdown', 'pointerup'] as const)
  window.addEventListener(event, move, { passive: true, capture: true });
window.addEventListener('scroll', refresh, true);
window.addEventListener('resize', refresh);
document.addEventListener('fullscreenchange', dismiss);
document.documentElement.addEventListener('pointerleave', dismiss);
window.addEventListener('pointerout', (e) => {
  if (!e.relatedTarget) dismiss();
});
for (const event of ['keydown', 'blur', 'pointercancel', 'hashchange', 'pagehide'])
  window.addEventListener(event, dismiss);
enabled.addEventListener('change', dismiss);
