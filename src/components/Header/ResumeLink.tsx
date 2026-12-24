import { useEffect, useRef } from 'react';
import { NavLink } from 'react-router-dom';

import { token } from '@/lib/mode';
import { symbolAt } from '@/particles/symbols';
import { useReducedMotion } from '@/lib/useReducedMotion';

import styles from './Header.module.css';

/** How far beyond the pill the grains start and end, in CSS pixels. */
const REACH = 16;
/** Spacing of the grains once they have settled inside the pill. */
const SPACING = 5.9;
/** Paper, with the odd vermilion grain, as in the hero. */
const COLOURS = [...Array(13).fill('--paper'), '--shu'];
/** When the settled grains give way to the solid fill (the CSS fill finishes at about the same moment). */
const FADE_AT = 560;
const FADE_FOR = 260;

interface Grain {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  /** Unit vector across the path, for the slight curl of each grain's flight. */
  nx: number;
  ny: number;
  curl: number;
  delay: number;
  dur: number;
  seed: number;
  colour: string;
}

type Phase = 'gather' | 'scatter';

const ease = (phase: Phase, p: number) => (phase === 'gather' ? 1 - (1 - p) ** 3 : p ** 1.5);

function where(g: Grain, phase: Phase, t: number) {
  const p = Math.min(1, Math.max(0, (t - g.delay) / g.dur));
  const e = ease(phase, p);
  const bend = Math.sin(Math.PI * e) * g.curl;
  return { p, x: g.x0 + (g.x1 - g.x0) * e + g.nx * bend, y: g.y0 + (g.y1 - g.y0) * e + g.ny * bend };
}

/** Points on a jittered grid inside a pill of width w and height h, offset into canvas space. */
function insidePill(w: number, h: number) {
  const r = h / 2;
  const inset = 2.2;
  const out: Array<[number, number]> = [];
  for (let y = inset; y <= h - inset; y += SPACING) {
    for (let x = inset; x <= w - inset; x += SPACING) {
      const jx = x + (Math.random() - 0.5) * 1.8;
      const jy = y + (Math.random() - 0.5) * 1.8;
      const cx = Math.min(Math.max(jx, r), w - r);
      if (Math.hypot(jx - cx, jy - r) <= r - inset) out[out.length] = [jx + REACH, jy + REACH];
    }
  }
  return out;
}

function grain(x0: number, y0: number, x1: number, y1: number, phase: Phase): Grain {
  const len = Math.hypot(x1 - x0, y1 - y0) || 1;
  return {
    x0,
    y0,
    x1,
    y1,
    nx: -(y1 - y0) / len,
    ny: (x1 - x0) / len,
    curl: (Math.random() - 0.5) * 14,
    delay: Math.random() * (phase === 'gather' ? 150 : 90),
    dur: phase === 'gather' ? 340 + Math.random() * 220 : 380 + Math.random() * 260,
    seed: Math.random(),
    colour: COLOURS[Math.floor(Math.random() * COLOURS.length)],
  };
}

/**
 * The header's résumé link. On hover or keyboard focus, grains drift in from the water around the pill and
 * settle into it as it fills, the way the hero gathers a form; on leaving, the fill loosens back into grains
 * that drift away. Under reduced motion the fill simply switches.
 */
export function ResumeLink({ to, label, activeClassName }: { to: string; label: string; activeClassName: string }) {
  const link = useRef<HTMLAnchorElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();
  const state = useRef<{ frame: number; start: number; phase: Phase | null; grains: Grain[] }>({ frame: 0, start: 0, phase: null, grains: [] });

  useEffect(() => () => cancelAnimationFrame(state.current.frame), []);

  const run = (phase: Phase) => {
    const a = link.current;
    const c = canvas.current;
    if (!a || !c) return;
    // Only a change of state animates: no gathering twice, and no scattering from a pill that never filled.
    const lit = a.dataset.lit === 'true';
    if (phase === 'gather' ? lit : !lit) return;
    a.dataset.lit = String(phase === 'gather');
    if (reduced) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;

    const s = state.current;
    const w = a.offsetWidth;
    const h = a.offsetHeight;
    const cw = w + REACH * 2;
    const ch = h + REACH * 2;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (c.width !== Math.round(cw * dpr) || c.height !== Math.round(ch * dpr)) {
      c.width = Math.round(cw * dpr);
      c.height = Math.round(ch * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '600 8px "M PLUS 1 Code", monospace';
    const now = performance.now();
    const cx = cw / 2;
    const cy = ch / 2;
    // Where every grain is right now: mid-flight if the last motion is still running, otherwise settled in the pill.
    const settled = s.phase === 'gather' && now - s.start > FADE_AT + FADE_FOR;
    const from: Array<[number, number]> =
      s.phase && !settled ? s.grains.map((g) => { const p = where(g, s.phase as Phase, now - s.start); return [p.x, p.y]; }) : insidePill(w, h);

    if (phase === 'gather') {
      const targets = s.phase === 'scatter' && s.grains.length ? s.grains.map((g) => [g.x0, g.y0] as [number, number]) : insidePill(w, h);
      s.grains = targets.map(([x1, y1], i) => {
        const [fx, fy] =
          s.phase === 'scatter' && from[i]
            ? from[i]
            : (() => {
                const angle = Math.random() * Math.PI * 2;
                const spread = 0.72 + Math.random() * 0.28;
                return [cx + Math.cos(angle) * (w / 2 + REACH * spread), cy + Math.sin(angle) * (h / 2 + REACH * spread)];
              })();
        return grain(fx, fy, x1, y1, 'gather');
      });
    } else {
      s.grains = from.map(([x0, y0]) => {
        const dx = x0 - cx;
        const dy = (y0 - cy) * 1.6;
        const len = Math.hypot(dx, dy) || 1;
        const reach = REACH * (0.55 + Math.random() * 0.45);
        return grain(x0, y0, x0 + (dx / len) * reach + (Math.random() - 0.5) * 6, y0 + (dy / len) * reach * 0.7, 'scatter');
      });
    }
    s.phase = phase;
    s.start = now;

    cancelAnimationFrame(s.frame);
    const tint: Record<string, string> = { '--paper': token('--paper'), '--shu': token('--shu') };
    const draw = (time: number) => {
      const t = time - s.start;
      ctx.clearRect(0, 0, cw, ch);
      // Gathering, the grains give way to the solid fill once it is in; scattering, they fade as they go.
      const giveWay = phase === 'gather' ? 1 - Math.min(1, Math.max(0, (t - FADE_AT) / FADE_FOR)) : 1;
      let visible = false;
      for (const g of s.grains) {
        const { p, x, y } = where(g, phase, t);
        const alpha = (phase === 'gather' ? Math.min(1, p * 3) : 0.9 * (1 - p)) * giveWay;
        if (alpha < 0.02) continue;
        visible = true;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = tint[g.colour];
        ctx.fillText(symbolAt(g.seed, Math.floor(4 * p)), x, y);
      }
      ctx.globalAlpha = 1;
      if (visible || t < 120) s.frame = requestAnimationFrame(draw);
      else ctx.clearRect(0, 0, cw, ch);
    };
    s.frame = requestAnimationFrame(draw);
  };

  return (
    <NavLink
      ref={link}
      to={to}
      className={({ isActive }) => `${styles.resume} ${isActive ? activeClassName : ''}`}
      onPointerEnter={(e) => e.pointerType === 'mouse' && run('gather')}
      onPointerLeave={(e) => e.pointerType === 'mouse' && run('scatter')}
      onFocus={(e) => e.currentTarget.matches(':focus-visible') && run('gather')}
      onBlur={() => run('scatter')}
    >
      <canvas ref={canvas} className={styles.resumeGrains} aria-hidden="true" />
      <span className={styles.resumeLabel}>{label}</span>
    </NavLink>
  );
}
