import { gauss, hexToRgb, mix, smoothstep, type Rng } from '../rng';
import { PartMask, spline, taperedStroke, type PartDraw } from '../shape';
import { allocForm, FormWriter, KIND, shuffleForm, type FormData, type FormDef } from '../types';
import { feather, heronWing } from './revised';

/*
 * A heron standing in still water, in profile, facing left toward the words.
 * The silhouette is drawn as parts in a 1000 x 1000 sketch (y down), sampled into grains,
 * mirrored below the waterline as a wavering reflection, with rings spreading from its legs.
 */

const SIZE = 1000;
const WATER = 772;
const CX = 515;
const CY = 470;
const SCALE = 480;
const toX = (px: number) => (px - CX) / SCALE;
const toY = (py: number) => (CY - py) / SCALE;

const PART = { leg: 1, body: 2, neck: 3, wing: 4, plume: 5, head: 6, bill: 7, crest: 8, eye: 9 } as const;
const ROLE = { bird: 0, reflection: 1, ripple: 2, glint: 3, mist: 4 } as const;

const C = {
  body: hexToRgb('#aebec6'),
  breast: hexToRgb('#e4e8e2'),
  neckFront: hexToRgb('#e9ece5'),
  neckBack: hexToRgb('#b3c1c8'),
  streak: hexToRgb('#5d7480'),
  head: hexToRgb('#eceee8'),
  bill: hexToRgb('#e6ba5e'),
  crest: hexToRgb('#3d525d'),
  plume: hexToRgb('#dfe5e1'),
  leg: hexToRgb('#a08f5e'),
  eye: hexToRgb('#f3d47c'),
  water: hexToRgb('#7fa9ad'),
  glint: hexToRgb('#a9cdcc'),
  glintGold: hexToRgb('#e7cb8c'),
  mist: hexToRgb('#8fb0ad'),
};

const LEGS = [
  [
    [561, 512, 5],
    [553, 590, 3.8],
    [548, 642, 4.3],
    [546, 700, 3.2],
    [545, WATER + 38, 3],
  ],
  [
    [607, 510, 5],
    [616, 590, 3.8],
    [623, 642, 4.3],
    [628, 700, 3.2],
    [632, WATER + 38, 3],
  ],
];
const FEET = [
  [545, WATER],
  [632, WATER + 2],
];

// One drawing per part, in paint order: legs first so the body covers their tops.
const PARTS: Array<[number, PartDraw]> = [
  [
    PART.leg,
    (ctx) => {
      for (const leg of LEGS) taperedStroke(ctx, spline(leg, 14));
    },
  ],
  [
    PART.body,
    (ctx) => {
      ctx.beginPath();
      ctx.moveTo(428, 392);
      ctx.bezierCurveTo(470, 350, 566, 344, 648, 398);
      ctx.bezierCurveTo(692, 432, 726, 472, 744, 524);
      ctx.bezierCurveTo(702, 532, 642, 524, 592, 521);
      ctx.bezierCurveTo(522, 518, 454, 490, 431, 452);
      ctx.bezierCurveTo(418, 432, 415, 406, 428, 392);
      ctx.fill();
    },
  ],
  [
    PART.neck,
    // The neck is one S-shaped outline, filled.
    (ctx) =>
      ctx.fill(new Path2D('M374 195C429 213 447 242 391 294C344 337 378 409 432 453L485 390C402 363 390 341 421 307C486 237 437 200 400 178Z')),
  ],
  [PART.wing, heronWing],
  [
    PART.plume,
    (ctx) => {
      for (let k = 0; k < 5; k++) {
        taperedStroke(
          ctx,
          spline(
            [
              [385 + k * 6, 338 + k * 12, 3.1],
              [389 + k * 8, 380 + k * 11, 2.5],
              [405 + k * 6, 428 + k * 8, 1.5],
              [432 + k * 3, 466 + k * 6, 0.7],
            ],
            10
          )
        );
      }
    },
  ],
  [
    PART.head,
    (ctx) => {
      ctx.beginPath();
      ctx.ellipse(378, 185, 31, 19.5, -0.14, 0, Math.PI * 2);
      ctx.fill();
    },
  ],
  [
    PART.bill,
    (ctx) => {
      ctx.beginPath();
      ctx.moveTo(357, 175.5);
      ctx.lineTo(205, 211);
      ctx.lineTo(358, 196.5);
      ctx.closePath();
      ctx.fill();
    },
  ],
  [
    PART.crest,
    (ctx) => {
      taperedStroke(
        ctx,
        spline(
          [
            [366, 177, 4.6],
            [392, 171, 5.6],
            [414, 169, 4.2],
            [442, 173, 2.4],
            [474, 184, 1.1],
          ],
          12
        )
      );
      taperedStroke(
        ctx,
        spline(
          [
            [402, 175, 2.6],
            [432, 181, 1.8],
            [462, 196, 0.8],
          ],
          10
        )
      );
    },
  ],
  [
    PART.eye,
    (ctx) => {
      ctx.beginPath();
      ctx.arc(371, 181, 5.6, 0, Math.PI * 2);
      ctx.fill();
    },
  ],
];

const WEIGHT: Record<number, number> = {
  [PART.leg]: 2.2,
  [PART.body]: 1,
  [PART.neck]: 1.15,
  [PART.wing]: 1,
  [PART.plume]: 1.1,
  [PART.head]: 1.5,
  [PART.bill]: 2.2,
  [PART.crest]: 1.9,
  [PART.eye]: 3.5,
};

function partColour(part: number, x: number, y: number, depth: number, rng: Rng): number[] {
  let c: number[];
  switch (part) {
    case PART.body: {
      const front = smoothstep(530, 432, x);
      c = [0, 1, 2].map((k) => mix(C.body[k], C.breast[k], front));
      break;
    }
    case PART.neck: {
      // The front of the neck is pale with a dark streak running down it.
      c = rng() < 0.5 ? C.neckFront : C.neckBack;
      if (rng() < 0.09) c = C.streak;
      break;
    }
    case PART.head:
      c = C.head;
      break;
    case PART.bill:
      // One dark streak runs along the bill.
      c = Math.abs(y - 211 + (x - 205) * 0.16) < 0.75 ? C.streak : C.bill;
      break;
    case PART.crest:
      c = C.crest;
      break;
    case PART.wing:
      // Layered coverts over the flight feathers (revised.ts).
      c = feather(x, y);
      break;
    case PART.plume:
      c = C.plume;
      break;
    case PART.leg:
      c = C.leg;
      break;
    case PART.eye:
      // A small dark pupil inside the eye.
      c = Math.hypot(x - 371, y - 181) < 3.4 ? [0.03, 0.07, 0.07] : C.eye;
      break;
    default:
      c = C.body;
  }
  // Rounded volume: grains deep inside a part are lit, edges fall away; light from the upper left.
  const light = 0.74 + 0.26 * depth + 0.06 * ((CX - x) / 400 + (CY - y) / 400);
  const j = 0.93 + rng() * 0.12;
  return [c[0] * light * j, c[1] * light * j, c[2] * light * j];
}

function build(n: number, rng: Rng): FormData {
  const mask = new PartMask(SIZE, PARTS);
  const fd = allocForm(n);
  const w = new FormWriter(fd);
  const parts = [PART.leg, PART.body, PART.neck, PART.wing, PART.plume, PART.head, PART.bill, PART.crest, PART.eye];
  const weighted = parts.map((p) => mask.area(p) * WEIGHT[p]);
  const total = weighted.reduce((a, b) => a + b, 0);
  const birdShare = 0.7;
  const ordY = (py: number) => smoothstep(WATER + 10, 160, py);

  parts.forEach((part, idx) => {
    const count = Math.round((n * birdShare * weighted[idx]) / total);
    const maxD = mask.maxDist.get(part) ?? 1;
    for (let k = 0, tries = 0; k < count && tries < count * 4; tries++) {
      const p = mask.pick(part, rng);
      if (!p) break;
      // Legs are sketched past the waterline; only the part above the water is bird.
      if (part === PART.leg && p.y > WATER + 2) continue;
      k++;
      const depth = Math.sqrt(Math.min(1, p.d / maxD));
      const z = (part === PART.leg && p.x > 590 ? -0.03 : 0) + 0.05 * depth + (part === PART.wing ? 0.012 : 0);
      const thin = part === PART.plume || part === PART.crest;
      const kind = thin ? KIND.soft : part === PART.eye || part === PART.bill ? KIND.detail : KIND.body;
      const headPart = part === PART.head || part === PART.bill || part === PART.crest || part === PART.eye;
      const edge = Math.min(1, (1 - depth) * 0.9 * (headPart ? 0.2 : 1) + (part === PART.wing && p.x > 712 ? 0.4 : 0));
      const alpha = thin ? 0.62 : 0.92;
      w.push(toX(p.x), toY(p.y), z, partColour(part, p.x, p.y, depth, rng), kind, 0.85 + rng() * 0.5, edge, ordY(p.y), alpha, ROLE.bird, part, p.x, p.y);
    }
  });

  // Reflection: the bird mirrored under the waterline, compressed slightly, darker and sparser.
  const nRefl = Math.round(n * 0.13);
  for (let k = 0; k < nRefl; ) {
    const r = rng() * total;
    let acc = 0;
    let part: number = PART.body;
    for (let j = 0; j < parts.length; j++) {
      acc += weighted[j];
      if (r <= acc) {
        part = parts[j];
        break;
      }
    }
    const p = mask.pick(part, rng);
    if (!p || p.y > WATER) continue;
    const my = WATER + (WATER - p.y) * 0.93;
    const below = (my - WATER) / 250;
    if (below > 1.05) continue;
    const maxD = mask.maxDist.get(part) ?? 1;
    const base = partColour(part, p.x, p.y, Math.sqrt(Math.min(1, p.d / maxD)), rng);
    const c = [0, 1, 2].map((q) => base[q] * 0.5 + C.water[q] * 0.22);
    const a = 0.34 * (1 - smoothstep(0.1, 1.0, below));
    w.push(toX(p.x), toY(my), -0.02, c, KIND.ambient, 0.75 + rng() * 0.4, 0, ordY(p.y), a, ROLE.reflection, part, p.x, p.y);
    k++;
  }

  // Rings spreading from where the legs meet the water.
  const nRing = Math.round(n * 0.075);
  for (let k = 0; k < nRing; k++) {
    const leg = k % 2;
    const ring = Math.floor(rng() * 3);
    const phase = ring / 3 + leg * 0.17 + rng() * 0.012;
    const th = rng() * Math.PI * 2;
    w.push(toX(FEET[leg][0]), toY(FEET[leg][1]), 0, C.water, KIND.ambient, 0.62 + rng() * 0.35, 0, 0.02, 0.6, ROLE.ripple, leg, phase, th);
  }

  // Glints on the water surface: short horizontal streaks, densest at the waterline.
  const nGlint = Math.round(n * 0.05);
  for (let k = 0; k < nGlint; ) {
    const streakX = 200 + rng() * 680;
    const streakY = WATER - 2 + Math.pow(rng(), 2.2) * 120;
    const len = 6 + rng() * 34;
    const count = 3 + Math.floor(rng() * 7);
    const gold = rng() < 0.18;
    for (let j = 0; j < count && k < nGlint; j++, k++) {
      const x = streakX + (rng() - 0.5) * len;
      const y = streakY + (rng() - 0.5) * 1.6;
      const fade = 1 - smoothstep(WATER + 20, WATER + 125, y);
      w.push(toX(x), toY(y), -0.01, gold ? C.glintGold : C.glint, KIND.ambient, 0.6 + rng() * 0.35, 0, 0.0, 0.42 * fade + 0.06, ROLE.glint, x, y, rng() * 6.283);
    }
  }

  // Mist over the water, carried slowly to the right.
  while (!w.full) {
    const x = Math.max(-40, Math.min(1040, 540 + gauss(rng) * 230));
    const y = WATER - Math.abs(gauss(rng)) * 150;
    w.push(toX(x), toY(y), -0.2 + rng() * 0.2, C.mist, KIND.ambient, 0.5 + rng() * 0.5, 0, rng(), 0.2 + rng() * 0.16, ROLE.mist, toX(x), toY(y), rng() * 6.283);
  }
  return shuffleForm(fd, rng);
}

/** Animated position of a bird grain sketched at (px, py) in part `part`. */
function pose(part: number, px: number, py: number, t: number, out: number[]) {
  let x = px;
  let y = py;
  const breath = 1 + 0.007 * Math.sin(1.25 * t);
  if (part === PART.body || part === PART.wing || part === PART.plume) {
    x = 578 + (x - 578) * breath;
    y = 452 + (y - 452) * breath;
  }
  if (part === PART.wing && px > 700) {
    y += 2.2 * Math.sin(1.7 * t + px * 0.03) * ((px - 700) / 110);
  }
  if (part === PART.neck || part === PART.head || part === PART.bill || part === PART.crest || part === PART.eye) {
    const wgt = part === PART.neck ? smoothstep(405, 195, py) : 1;
    const look = 0.055 * Math.sin(0.19 * t) + 0.02 * Math.sin(0.53 * t + 2);
    if (part !== PART.neck) {
      // The head turns a little about its own centre, so the bill tip moves the most.
      const dx = x - 378;
      const dy = y - 185;
      const c = Math.cos(look);
      const s = Math.sin(look);
      x = 378 + dx * c - dy * s;
      y = 185 + dx * s + dy * c;
    }
    const sway = Math.pow(wgt, 1.4);
    x += sway * (6 * Math.sin(0.31 * t) + 2 * Math.sin(0.83 * t + 1));
    y += sway * (2.5 * Math.sin(0.27 * t + 0.6));
    if (part === PART.crest) y += 1.6 * Math.sin(2.3 * t + px * 0.05) * smoothstep(400, 470, px);
  }
  if (part === PART.plume) x += 1.8 * Math.sin(1.4 * t + py * 0.04) * smoothstep(380, 470, py);
  out[0] = x;
  out[1] = y;
}

const tmp = [0, 0];

function animate(fd: FormData, t: number, target: Float32Array, alpha: Float32Array) {
  const { param, base, alpha: rest, n } = fd;
  for (let i = 0; i < n; i++) {
    const role = param[i * 4];
    const i3 = i * 3;
    if (role === ROLE.bird) {
      pose(param[i * 4 + 1], param[i * 4 + 2], param[i * 4 + 3], t, tmp);
      target[i3] = toX(tmp[0]);
      target[i3 + 1] = toY(tmp[1]);
      target[i3 + 2] = base[i3 + 2];
      alpha[i] = rest[i];
    } else if (role === ROLE.reflection) {
      pose(param[i * 4 + 1], param[i * 4 + 2], param[i * 4 + 3], t, tmp);
      const my = WATER + (WATER - tmp[1]) * 0.93;
      const below = (my - WATER) / 250;
      const wob = 9 * below * Math.sin(below * 21 - 1.35 * t) + 2.5 * Math.sin(below * 47 + 0.9 * t);
      target[i3] = toX(tmp[0] + wob);
      target[i3 + 1] = toY(my + 1.5 * Math.sin(t * 0.8 + tmp[0] * 0.02));
      target[i3 + 2] = base[i3 + 2];
      alpha[i] = rest[i] * (0.8 + 0.2 * Math.sin(2.1 * t + below * 30));
    } else if (role === ROLE.ripple) {
      const leg = param[i * 4 + 1];
      const f = (t / 7.5 + param[i * 4 + 2]) % 1;
      const th = param[i * 4 + 3];
      const jitter = 0.95 + 0.1 * ((Math.sin(th * 917.3) * 43758.5) % 1);
      const r = 300 * f * jitter;
      const fx = FEET[leg][0];
      const fy = FEET[leg][1];
      target[i3] = toX(fx + r * Math.cos(th));
      target[i3 + 1] = toY(fy + r * 0.16 * Math.sin(th));
      target[i3 + 2] = 0;
      const arc = 0.2 + 0.8 * smoothstep(0.25, 0.75, 0.5 + 0.5 * Math.sin(3 * th + leg * 2.1 + param[i * 4 + 2] * 9));
      alpha[i] = rest[i] * 0.75 * arc * Math.pow(1 - f, 1.5) * smoothstep(0, 0.06, f);
    } else if (role === ROLE.glint) {
      const x = param[i * 4 + 1] + 6 * Math.sin(0.25 * t + param[i * 4 + 3] * 0.01);
      target[i3] = toX(x);
      target[i3 + 1] = toY(param[i * 4 + 2]);
      target[i3 + 2] = base[i3 + 2];
      alpha[i] = rest[i] * (0.55 + 0.45 * Math.sin(1.1 * t + param[i * 4 + 3]));
    } else {
      const span = 2.4;
      let x = param[i * 4 + 1] + 0.022 * t;
      x = ((((x + 1.2) % span) + span) % span) - 1.2;
      target[i3] = x;
      target[i3 + 1] = param[i * 4 + 2] + 0.02 * Math.sin(0.35 * t + param[i * 4 + 3]);
      target[i3 + 2] = base[i3 + 2];
      alpha[i] = rest[i] * smoothstep(1.2, 0.9, Math.abs(x)) * (0.6 + 0.4 * Math.sin(0.6 * t + param[i * 4 + 3] * 2));
    }
  }
}

export const heron: FormDef = {
  id: 'heron',
  name: 'Heron',
  note: 'waiting in still water',
  description: 'A heron made of grains of light, standing in still water, with rings spreading from its legs and its reflection wavering below.',
  current: [0.075, 0.004],
  eddy: 0.028,
  driftShare: 0.035,
  centre: [0.0, -0.05],
  extent: 0.94,
  build,
  animate,
};
