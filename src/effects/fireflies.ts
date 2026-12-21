import { onOverlayChange } from "@/lib/overlay";

import "./fireflies.css";
const ns = "http://www.w3.org/2000/svg";
const enabled = matchMedia(
  "(pointer:fine) and (hover:hover) and (prefers-reduced-motion:no-preference) and (forced-colors:none)",
);
const layer = document.createElementNS(ns, "svg");
layer.id = "fireflies";
layer.setAttribute("aria-hidden", "true");
layer.setAttribute("width", "1");
layer.setAttribute("height", "1");
function circle(fill: string, r: number) {
  const dot = document.createElementNS(ns, "circle");
  dot.setAttribute("fill", fill);
  dot.setAttribute("r", String(r));
  layer.append(dot);
  return dot;
}
const dots = Array.from({ length: 24 }, (_, i) => ({
  el: circle(i % 6 === 2 ? "#fff6d9" : "#f4c878", i % 6 === 2 ? 1.6 : 1.05),
  x: 0,
  vx: 0,
  vy: 0,
  angle: ((i % 6) * Math.PI) / 3 - Math.PI / 2,
  spring: 150 + ((i * 37) % 11) * 14,
  y: 0,
}));
const point = circle("#e8643c", 3.45);
point.setAttribute("stroke", "#fff6d9");
point.setAttribute("stroke-width", "1.15");
point.style.filter = "drop-shadow(0 0 1px #091a1c)";
let x = 0,
  y = 0,
  pressed = false,
  raf = 0,
  last = 0;
let target: Element | null = null;
let frame: {
  left: number;
  top: number;
  width: number;
  height: number;
  r: number;
  line: boolean;
} | null = null;
function dismiss() {
  document.documentElement.removeAttribute("data-fireflies");
  layer.remove();
  cancelAnimationFrame(raf);
  raf = 0;
  pressed = false;
  frame = target = null;
}
function draw(now: number) {
  raf = 0;
  const dt = Math.max(4, Math.min(now - last, 32)) / 1000;
  const ease = 1 - Math.exp(-dt / 0.036);
  last = now;
  let moving = false;
  for (const [i, d] of dots.entries()) {
    const f = frame;
    let tx = x,
      ty = y;
    if (f) {
      const pad = pressed ? 1 : 3;
      const r = f.r + pad;
      const angle = ((i % 6) * Math.PI) / 10;
      const side = i < 12 ? -1 : 1,
        edge = Math.floor(i / 6) % 2 ? -1 : 1;
      tx =
        f.left +
        f.width / 2 +
        side * (f.width / 2 + pad - r + r * Math.cos(angle));
      ty =
        f.top +
        f.height / 2 +
        edge * (f.height / 2 + pad - r + r * Math.sin(angle));
      if (f.line) {
        tx = f.left + (f.width * (i % 12)) / 11;
        ty = f.top + f.height + pad;
      }
      d.vx = d.vy = 0;
      const snap = Math.abs(tx - d.x) + Math.abs(ty - d.y) < 0.18;
      if (!snap) moving = true;
      d.x = snap ? tx : d.x + (tx - d.x) * ease;
      d.y = snap ? ty : d.y + (ty - d.y) * ease;
    } else {
      // Six springs trail the true point, then settle on a ten pixel ring.
      const r = pressed ? 6 : 10;
      tx += r * Math.cos(d.angle);
      ty += r * Math.sin(d.angle);
      if (i < 6) {
        const damping = 2 * Math.sqrt(d.spring);
        d.vx += ((tx - d.x) * d.spring - d.vx * damping) * dt;
        d.vy += ((ty - d.y) * d.spring - d.vy * damping) * dt;
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        if (
          Math.abs(tx - d.x) + Math.abs(ty - d.y) > 0.2 ||
          Math.abs(d.vx) + Math.abs(d.vy) > 3
        )
          moving = true;
        else {
          d.x = tx;
          d.y = ty;
          d.vx = d.vy = 0;
        }
      } else {
        d.x = tx;
        d.y = ty;
      }
    }
    if (i < 6) {
      d.el.setAttribute(
        "fill",
        f ? (i === 2 ? "#fff6d9" : "#f4c878") : i === 2 ? "#e8643c" : "#ece4d2",
      );
      d.el.setAttribute(
        "r",
        String(f ? (i === 2 ? 1.6 : 1.05) : 1.35 + ((i * 53) % 7) * 0.11),
      );
    }
    d.el.setAttribute("cx", String(d.x));
    d.el.setAttribute("cy", String(d.y));
    d.el.style.opacity = frame
      ? frame.line && i >= 12
        ? "0"
        : "1"
      : i < 6
        ? "0.8"
        : "0";
  }
  if (moving) raf = requestAnimationFrame(draw);
}
function topLayerHost(): Element {
  let modal: Element | null = null;
  try {
    const open = document.querySelectorAll("dialog:modal");
    modal = open[open.length - 1] ?? null;
  } catch {
    /* Browsers without :modal keep the layer in the page. */
  }
  return modal || document.fullscreenElement || document.body;
}
function update(el: Element | null) {
  if (!el || !enabled.matches) return dismiss();
  const anchor = el.closest("a[href],button:enabled,summary,[role=button]");
  if (
    el.closest(
      "input,textarea,select,[contenteditable=true],button:disabled,[aria-disabled=true]",
    ) ||
    (!anchor &&
      !el.matches(".miniature canvas") &&
      el.closest(
        "p,h1,h2,h3,h4,li,pre,code,blockquote,dt,dd,figcaption,td,th,label,time,article",
      ))
  )
    return dismiss();
  // A modal dialog sits in the top layer above everything in the page, so the grains move into it while it is open.
  const host = topLayerHost();
  if (!layer.isConnected) {
    for (const d of dots) {
      d.x = x;
      d.y = y;
      d.vx = d.vy = 0;
    }
    host.append(layer);
    document.documentElement.setAttribute("data-fireflies", "");
  } else if (layer.parentNode !== host) {
    host.append(layer);
  }
  point.setAttribute("cx", String(x));
  point.setAttribute("cy", String(y));
  if (anchor !== target) {
    target = anchor;
    frame = null;
    if (anchor) {
      const pseudo = getComputedStyle(anchor, "::after");
      const expanded =
        pseudo.position === "absolute" &&
        pseudo.top === "0px" &&
        pseudo.bottom === "0px" &&
        pseudo.right !== "auto";
      const box = expanded
        ? (anchor as HTMLElement).offsetParent || anchor
        : anchor;
      const style = expanded ? pseudo : getComputedStyle(anchor);
      const rect = box.getBoundingClientRect();
      const extra = expanded ? -parseFloat(pseudo.left) || 0 : 0;
      const width = rect.width + extra * 2,
        height = rect.height;
      const radius = style.borderTopLeftRadius;
      frame = {
        left: rect.left - extra,
        top: rect.top,
        width,
        height,
        r: Math.min(
          width / 2,
          height / 2,
          radius.endsWith("%") ? height / 2 : parseFloat(radius) || 0,
        ),
        line:
          !expanded &&
          style.display === "inline" &&
          style.textDecorationLine.includes("underline"),
      };
    }
  }
  if (!raf) {
    last = performance.now() - 8;
    raf = requestAnimationFrame(draw);
  }
}
function move(e: PointerEvent) {
  if (e.pointerType !== "mouse" || !enabled.matches) return dismiss();
  x = e.clientX;
  y = e.clientY;
  pressed = !!(e.buttons & 1);
  update(e.target as Element);
}
// While the grains are shown the system cursor is hidden, even if the layer was detached with its dialog.
function refresh() {
  if (!document.documentElement.hasAttribute("data-fireflies")) return;
  target = null;
  frame = null;
  update(document.elementFromPoint(x, y));
}
// A modal opening or closing changes the top layer, so the grains move to the new host (or give way to the
// system cursor) without waiting for the mouse to move. Every modal claims the overlay; the frame lets it
// finish opening or closing first.
onOverlayChange(() => requestAnimationFrame(refresh));
for (const event of ["pointermove", "pointerdown", "pointerup"] as const)
  window.addEventListener(event, move, { passive: true, capture: true });
window.addEventListener("scroll", refresh, true);
window.addEventListener("resize", refresh);
document.addEventListener("fullscreenchange", dismiss);
document.documentElement.addEventListener("pointerleave", dismiss);
window.addEventListener("pointerout", (e) => {
  if (!e.relatedTarget) dismiss();
});
for (const event of [
  "keydown",
  "blur",
  "pointercancel",
  "hashchange",
  "pagehide",
])
  window.addEventListener(event, dismiss);
enabled.addEventListener("change", dismiss);
