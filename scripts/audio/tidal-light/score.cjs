const fs = require('fs');
const sr = 44100,
  T = 72,
  N = T * sr,
  tau = Math.PI * 2;
const L = new Float32Array(N),
  R = new Float32Array(N);
let seed = 371;
const roll = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
const cues = [];
function hz(n) {
  return 440 * Math.pow(2, (n - 69) / 12);
}
function tone(sec, freq, amp, attack, decay, duration, pan, vibrato = 0, glide = 0) {
  const origin = Math.round((sec + T) * sr) % N,
    step = (tau * freq) / sr;
  const left = Math.sqrt(0.5 - pan * 0.5) * amp,
    right = Math.sqrt(0.5 + pan * 0.5) * amp;
  const fall = Math.exp(-1 / (sr * decay)),
    rise = Math.exp(-1 / (sr * attack)),
    len = (duration * sr) | 0;
  let a = 1,
    b = 1,
    phase = roll() * tau,
    drift = roll() * tau;
  for (let i = 0, j = origin; i < len; i++, j++) {
    if (j >= N) j = 0;
    let fade = i > len - sr * 0.44 ? (len - i) / (sr * 0.44) : 1;
    let value = Math.sin(phase) * a * (1 - b) * fade;
    L[j] += left * value;
    R[j] += right * value;
    phase += step * (1 + vibrato * Math.sin(drift + i * 0.000022) + glide * b);
    a *= fall;
    b *= rise;
  }
}
function felt(t, midi, v, pan, scale = 1) {
  const f = hz(midi),
    d = scale * Math.pow(245 / f, 0.43);
  tone(t, f, 0.68 * v, 0.012, 1.52 * d, 7.2 * d, pan, 0.00018, 0.006);
  tone(t + 0.004, f * 1.0013, 0.31 * v, 0.016, 1.89 * d, 7 * d, pan + 0.12, 0.00021);
  tone(t, f * 2.0008, 0.24 * v, 0.007, 0.78 * d, 4.2 * d, pan - 0.09);
  tone(t, f * 3.002, 0.095 * v, 0.005, 0.5 * d, 2.9 * d, pan);
  tone(t, f * 4.007, 0.043 * v, 0.004, 0.19 * d, 1.3 * d, pan);
  tone(t, f * 0.5004, 0.033 * v, 0.008, 0.07, 0.5, pan);
}
function bell(t, midi, v, pan) {
  cues.push([+t.toFixed(4), +v.toFixed(3), midi]);
  const f = hz(midi);
  tone(t, f, 0.66 * v, 0.021, 1.48, 8, pan, 0.00031, 0.006);
  tone(t + 0.003, f * 0.9987, 0.26 * v, 0.06, 1.18, 7, pan - 0.12, 0.00023);
  tone(t, f * 2.008, 0.089 * v, 0.006, 0.6, 3.5, pan + 0.07);
  tone(t, f * 2.998, 0.062 * v, 0.004, 0.23, 1.5, pan - 0.09);
  tone(t, f * 4.187, 0.021 * v, 0.008, 0.14, 0.95, pan);
}
function strings(t, notes, level) {
  notes.forEach((n, k) => {
    const f = hz(n),
      pan = [0, -0.24, 0.18, -0.1][k];
    for (let side of [-1, 1]) {
      tone(
        t - 1.4 + roll() * 0.35,
        f * (1 + side * 0.00145),
        level * (k ? 0.48 : 0.79),
        1.72,
        3.91,
        10.7,
        pan + side * 0.43,
        0.0014
      );
      tone(
        t - 0.95 + roll() * 0.23,
        f * 2 * (1 + side * 0.0018),
        level * 0.094,
        1.81,
        3.73,
        10.25,
        pan + side * 0.39,
        0.0008
      );
    }
  });
}
// Two-bar phrases in 3/4. The lead answers the broken chords across the bar line.
const phrases = [
  [
    [38, 45, 54, 61],
    [50, 57, 64, 66],
    [
      [0.13, 76, 0.46],
      [1.52, 73, 0.27],
      [3, 69, 0.42],
      [5.48, 66, 0.23],
    ],
  ],
  [
    [35, 42, 50, 57],
    [47, 54, 61, 62],
    [
      [0.56, 69, 0.37],
      [2.03, 74, 0.46],
      [4.04, 73, 0.26],
    ],
  ],
  [
    [31, 38, 47, 54],
    [43, 50, 57, 59],
    [
      [0.49, 71, 0.39],
      [1.56, 69, 0.24],
      [3.02, 66, 0.39],
      [4.65, 62, 0.24],
    ],
  ],
  [
    [33, 40, 50, 57],
    [45, 52, 59, 62],
    [
      [1.04, 64, 0.34],
      [2.53, 69, 0.38],
      [4.54, 71, 0.31],
      [5.52, 73, 0.23],
    ],
  ],
  [
    [38, 45, 52, 54],
    [50, 57, 61, 66],
    [
      [0.11, 76, 0.44],
      [1, 78, 0.26],
      [2.57, 81, 0.36],
      [4.1, 76, 0.32],
    ],
  ],
  [
    [30, 37, 45, 52],
    [42, 49, 57, 61],
    [
      [0.56, 73, 0.38],
      [2.07, 69, 0.35],
      [4.51, 66, 0.32],
    ],
  ],
  [
    [31, 38, 47, 54],
    [43, 50, 57, 62],
    [
      [0.06, 74, 0.41],
      [1.58, 71, 0.32],
      [3.6, 69, 0.35],
      [5.04, 66, 0.22],
    ],
  ],
  [
    [40, 47, 55, 62],
    [47, 52, 59, 66],
    [
      [0.59, 67, 0.41],
      [2.02, 71, 0.35],
      [3.53, 76, 0.29],
    ],
  ],
  [
    [35, 42, 50, 54],
    [47, 54, 61, 62],
    [
      [0.07, 74, 0.39],
      [1.51, 73, 0.25],
      [3.04, 69, 0.35],
      [5.56, 66, 0.23],
    ],
  ],
  [
    [31, 38, 47, 57],
    [43, 50, 59, 62],
    [
      [0.58, 67, 0.31],
      [2.02, 69, 0.33],
      [3.5, 74, 0.39],
      [4.6, 76, 0.23],
    ],
  ],
  [
    [33, 40, 50, 59],
    [45, 52, 59, 62],
    [
      [0.1, 71, 0.36],
      [1.57, 69, 0.27],
      [3.04, 64, 0.38],
    ],
  ],
  [
    [33, 40, 49, 57],
    [45, 52, 57, 61],
    [
      [0.6, 66, 0.31],
      [2.05, 64, 0.34],
      [4.5, 69, 0.24],
    ],
  ],
];
for (let [i, [pad, keys, lead]] of phrases.entries()) {
  let t = i * 6;
  strings(t, pad, 0.32);
  let shape =
    i % 3 === 0
      ? [
          [0, 0, 0.47],
          [1, 1, 0.32],
          [2.5, 2, 0.34],
          [3.5, 3, 0.25],
          [4.5, 1, 0.25],
        ]
      : i % 3 === 1
        ? [
            [0, 0, 0.48],
            [1, 1, 0.31],
            [2, 2, 0.27],
            [3.04, 3, 0.26],
            [4.53, 2, 0.28],
          ]
        : [
            [0, 0, 0.46],
            [1.52, 1, 0.31],
            [2.01, 2, 0.3],
            [3.51, 3, 0.33],
            [5, 1, 0.22],
          ];
  for (let [at, num, vel] of shape) felt(t + at + roll() * 0.041, keys[num], vel, 0.08 * num - 0.28, 0.88);
  for (let [n, [at, note, vel]] of lead.entries())
    bell(t + at, note, vel, 0.24 * Math.sin(i * 1.45 + n * 0.36) + 0.08);
}
// Circular stereo delay, diffuse tail and early reflections.
const l = L.slice(),
  r = R.slice();
for (let [duration, gain] of [
  [0.748, 0.13],
  [1.492, 0.068],
  [2.244, 0.039],
  [3.01, 0.022],
]) {
  let d = Math.round(sr * duration);
  for (let i = 0; i < N; i++) {
    let j = (i + N - d) % N;
    L[i] += r[j] * gain;
    R[i] += l[j] * gain;
  }
}
const combs = [0.0397, 0.04137, 0.0431, 0.0473, 0.0538, 0.0613, 0.0672, 0.0719, 0.0754, 0.0797, 0.08093, 0.08965];
for (let c = 0; c < 2; c++) {
  let side = c ? r : l,
    other = c ? l : r,
    wet = new Float32Array(N);
  for (let period of combs) {
    let delay = Math.round((period + c * 0.00139) * sr),
      buf = new Float32Array(delay),
      fb = 10 ** ((-3 * period) / 4.86),
      low = 0;
    for (let i = -sr * 7, j = 0; i < N; i++, j++) {
      if (j === delay) j = 0;
      let k = i < 0 ? i + N : i;
      low += 0.34 * (buf[j] - low);
      buf[j] = side[k] * 0.72 + other[k] * 0.28 + low * fb;
      if (i >= 0) wet[i] += low * 0.089;
    }
  }
  for (let period of [0.00511, 0.00967, 0.01379, 0.01737]) {
    const len = Math.round(sr * (period + c * 0.00023)),
      buffer = new Float32Array(len);
    for (let i = -sr, j = 0; i < N; i++, j++) {
      if (j === len) j = 0;
      const x = wet[i < 0 ? N + i : i],
        y = buffer[j] - 0.61 * x;
      buffer[j] = x + 0.61 * y;
      if (i >= 0) wet[i] = y;
    }
  }
  for (let i = 0; i < N; i++) (c ? R : L)[i] += wet[i] * 0.57;
}
let stereo = new Float32Array(2 * N),
  peak = 0;
for (let i = 0; i < N; i++) {
  peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
  stereo[2 * i] = L[i];
  stereo[2 * i + 1] = R[i];
}
for (let i = 0; i < stereo.length; i++) stereo[i] *= 0.53 / peak;
fs.writeFileSync('music.raw', Buffer.from(stereo.buffer));
fs.writeFileSync('events.json', JSON.stringify(cues));
