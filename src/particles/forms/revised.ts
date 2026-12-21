type Random = () => number;
type Writer = {
  push: (
    x: number,
    y: number,
    z: number,
    color: number[],
    kind: number,
    size: number,
    edge: number,
    order: number,
    alpha: number,
    part: number,
    u?: number,
    v?: number,
    t?: number,
  ) => void;
};
const { sin, cos, sqrt, abs, pow, PI } = Math;
const rgb = (hex: number, value = 1) =>
  [hex >> 16, (hex >> 8) & 255, hex & 255].map((x) => (x * value) / 255);
const clamp = (x: number) => Math.min(1, Math.max(0, x));

// The first four fifths of the swimming spine carry the body.
export function girth(s: number) {
  const t = clamp(s / 0.788);
  return (
    0.165 *
    sqrt(1 - Math.exp(-13 * t)) *
    (1 + 0.12 * sin(PI * t) - 0.89 * pow(t, 1.7) + 0.092 * pow(t, 10))
  );
}
const islands = [
  [0.113, 0.08, 0.062, 0.68],
  [0.27, -0.45, 0.077, 0.63],
  [0.343, 0.08, 0.081, 0.55],
  [0.404, 0.54, 0.05, 0.55],
  [0.545, 0.37, 0.076, 0.79],
  [0.595, -0.3, 0.044, 0.54],
  [0.704, -0.18, 0.036, 0.61],
];
function pigment(x: number, y: number, rand: Random) {
  const distance = Math.min(
    ...islands.map(([u, v, a, b]) => Math.hypot((x - u) / a, (y - v) / b)),
  );
  const noise =
    0.12 * sin(x * 85 + y * 3) +
    0.08 * cos(y * 9 - 61 * x) +
    0.06 * sin(x * 196 + y * 7);
  const red = rand() < clamp(0.5 + (1 - distance + noise) * 3.3);
  const shade = (0.84 + 0.2 * rand()) * (1 - 0.46 * y * y + 0.065 * y);
  return rgb(red ? (rand() < 0.18 ? 0xff7838 : 0xe34022) : 0xfbf1df, shade);
}
export function koi(n: number, rand: Random, out: Writer) {
  for (let i = 0; i < n;) {
    const p = i / n;
    const side = rand() < 0.5 ? -1 : 1;
    if (p < 0.681) {
      const x = rand() * 0.785,
        w = girth(x);
      if (rand() * 0.18 > w) continue;
      const y = 2 * rand() - 1;
      // A small dark oval at the outside of the head. The water supplies the pupil.
      const socket = Math.hypot((x - 0.084) / 0.0105, (abs(y) - 0.855) / 0.092);
      if (socket < 1) continue;
      const rim = clamp((socket - 1) / 0.68);
      const edge = abs(y) ** 3;
      const seam = abs(x - 0.205 + 0.034 * y * y) < 0.003;
      out.push(
        0,
        0,
        0.05 * sqrt(1 - y * y),
        pigment(x, y, rand),
        0,
        0.95 + rand() * 0.54,
        edge,
        x,
        seam ? 0.22 : (0.84 - 0.21 * edge) * (0.24 + 0.76 * rim),
        0,
        x,
        w * y,
      );
    } else if (p < 0.831) {
      // Longer outer rays define the two caudal lobes.
      const ray = rand() < 0.47;
      const v = ray ? (Math.floor(rand() * 10) + rand() * 0.16) / 9.2 : rand();
      const t = sqrt(rand()),
        l = 0.104 + 0.11 * pow(v, 0.68);
      const x = 0.766 + t * l + 0.014 * sin(t * PI) * v;
      const y =
        side *
        (0.03 * v +
          t * (0.194 * v + 0.019 * sin(PI * v)) +
          0.025 * sin(PI * t) * v);
      out.push(
        0,
        0,
        0,
        rgb(ray ? 0xffefd9 : 0xc4c9bf),
        1,
        0.78 + rand() * 0.55,
        t,
        x,
        ray ? 0.64 : 0.34,
        1,
        x,
        y,
      );
    } else if (p < 0.972) {
      const pec = p < 0.929,
        ray = rand() < 0.52;
      const q = ray
        ? Math.round(rand() * 10) / 10 + (rand() - 0.5) * 0.015
        : rand();
      const t = Math.sqrt(rand()),
        a = (q - 0.5) * 1.08,
        scale = pec ? 1 : 0.59;
      const len = scale * t * (0.234 + 0.056 * sin(PI * q) - 0.065 * q);
      const x = len * cos(a),
        y = side * (len * sin(a) + 0.027 * scale * sin(PI * t));
      out.push(
        0,
        0,
        -0.025,
        rgb(ray ? 0xffefd6 : 0xc5d5cc),
        1,
        0.8 + rand() * 0.45,
        t,
        pec ? 0.24 : 0.5,
        ray ? 0.69 : 0.23,
        (pec ? 2 : 4) + (side > 0 ? 0 : 1),
        x,
        y,
      );
    } else if (p < 0.986) {
      const t = rand();
      out.push(
        0,
        0,
        0.056,
        rgb(0xffedcc),
        3,
        0.87,
        0,
        t,
        0.52,
        6,
        0.286 + 0.34 * t,
        sin(PI * t) * (0.006 + rand() * 0.012),
      );
    } else {
      const x = rand() * 2.5 - 1.25,
        y = rand() * 1.4 - 0.7;
      out.push(
        x,
        y,
        -0.1,
        rgb(0xc0c9ae),
        2,
        1,
        0,
        rand(),
        0.29,
        9,
        x,
        y,
        rand() * 6.28,
      );
    }
    i++;
  }
}
export function ginkgo(n: number, rand: Random, out: Writer) {
  for (let i = 0; i < n; i++) {
    const p = i / n;
    if (p > 0.964) {
      const x = rand() * 2.4 - 1.2,
        y = rand() * 2 - 1;
      out.push(
        x,
        y,
        -0.16,
        rgb(0xeebe63),
        2,
        0.92,
        0,
        rand(),
        0.38,
        3,
        x,
        y,
        rand() * 6.28,
      );
    } else if (p > 0.93) {
      const t = rand();
      out.push(
        0.105 * t * t - 0.055 * t + 0.016 * (rand() - 0.5),
        -0.233 - 0.55 * t,
        0.04 * t,
        rgb(0xeabb55),
        3,
        1.1,
        0.06,
        0,
        0.78,
        1,
      );
    } else {
      const vein = p < 0.36;
      const t = vein ? 0.002 + 0.998 * rand() : sqrt(rand());
      const branch = Math.floor(rand() * 48);
      const split = clamp((t - 0.43) * 3);
      const angle = vein
        ? (branch +
            0.5 +
            (rand() - 0.5) * 0.16 +
            split * (rand() < 0.5 ? 0.25 : -0.25)) /
            24 -
          1
        : rand() * 2 - 1;
      const a = angle * (0.87 + 0.43 * t);
      const end =
        1 -
        0.256 * abs(angle) ** 3 -
        0.29 * Math.exp(-abs(angle) * 14) +
        0.011 * sin(38 * angle) +
        0.008 * cos(66 * angle) +
        0.019 * sin(7 * angle);
      const r = t * end,
        x = r * sin(a),
        y = -0.25 + r * cos(a);
      const z = 0.12 * x * x + 0.026 * t * sin(15 * angle) + 0.06 * t * t;
      const color = vein
        ? 0xffecaa
        : t > 0.963
          ? 0xef8b22
          : sin(12 * angle) > 0
            ? 0xe99829
            : 0xd5a334;
      out.push(
        x,
        y,
        z,
        rgb(color, 0.76 + 0.24 * rand()),
        0,
        vein ? 1.26 : 0.92 + 0.43 * rand(),
        t ** 5,
        t,
        vein ? 0.97 : 0.51,
        0,
      );
    }
  }
}
export function heronWing(ctx: CanvasRenderingContext2D) {
  ctx.fill(
    new Path2D(
      "M458 392C518 336 609 361 682 415Q721 447 797 533Q764 533 721 512Q771 546 775 550Q729 548 677 517Q698 535 732 552C635 509 473 476 458 392Z",
    ),
  );
}
export function feather(x: number, y: number) {
  const u = x - 478,
    v = y - 367 - 0.00135 * u * u + 0.063 * u;
  // Short coverts overlap the tips of the longer flight feathers.
  const band = Math.floor(v / 22);
  const length = band < 2 ? 46 : band < 4 ? 75 : 115;
  const t = ((((u + band * 32) % length) + length) % length) / length;
  const ridge = (v + 7 * sin(t * PI) + 22 * 8) % 22;
  const light =
    ridge < 2.3 ? 1.33 : ridge < 5 ? 0.44 : ridge < 13 ? 0.78 : 1.02;
  return rgb(u > 213 ? 0x7894a4 : band < 2 ? 0xb6cbd0 : 0x829aa9, light);
}
