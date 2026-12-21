import { createWake } from "./stir";
import { mountScene } from "./scene";
import { motifs, paint } from "./motifs";
import { CanvasRenderer } from "./render-2d";
import manifest from "./stills.json";

// An entry without a rendered still (scripts/build-stills.ts not yet run) still animates: its motif comes from the
// motif list, defaulting to ripples, and its seed from the slug.
function sceneFor(slug) {
  if (manifest[slug]) return manifest[slug];
  const kind = Object.keys(motifs).find((k) => motifs[k].split(" ").includes(slug)) ?? "ripple";
  let seed = 2166136261;
  for (let i = 0; i < slug.length; i++) seed = Math.imul(seed ^ slug.charCodeAt(i), 16777619) >>> 0;
  return { kind, seed };
}

// The poster and the animated scene share the same seeded particle positions.
export function mountMiniature(root) {
  return mountScene(root, (canvas) => {
    const { kind, seed } = sceneFor(root.dataset.slug);
    const { pos, colors, alphas, offset, scale } = paint(kind, seed);
    const renderer = new CanvasRenderer(canvas);
    const count = alphas.length,
      xyz = new Float32Array(pos.length),
      opacity = new Float32Array(count);
    const phase = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (pos[i * 3] - offset) / scale;
      pos[i * 3 + 1] /= scale;
      phase[i] = (i * 2.399963) % 6.28318;
    }
    renderer.setLook(colors, colors, null, null, new Float32Array(count));
    const wake = createWake(canvas, count);
    const flutter = kind === "dragonfly",
      wind = kind === "reeds" || kind === "feather",
      floating = ["boat", "lotus", "shoal", "lily", "lantern"].includes(kind);
    function render(t, dt) {
      const breath = Math.sin(t * 0.88),
        sway = Math.sin(t * 0.65) * 0.055;
      const flutterHeight = 0.88 + 0.12 * Math.cos(5 * t);
      for (let i = 0; i < count; i++) {
        const k = i * 3,
          a = phase[i],
          x = pos[k],
          y = pos[k + 1];
        const dust = i < 4200,
          water = i >= 4200 && i < 6504;
        const gather = Math.max(0, 1 - t / (0.76 + 0.1 * a)) ** 2;
        const stray = i % 37 === 0 ? 0.078 : 0.007;
        const wave = Math.sin(t * 1.65 + x * 3.2 + y * 4);
        let u = x + Math.sin(a + t * 0.93) * (stray + gather * 0.63),
          v = y + Math.cos(a + t * 1.18) * (stray + gather * 0.47);
        if (dust) {
          u += 0.2 * Math.sin(t * 0.57 + a);
          v += 0.13 * Math.cos(t * 0.34 + a);
        } else if (water || y < -0.46) {
          v += wave * 0.027;
          u += 0.064 * Math.sin(t + y * 12);
        } else if (flutter) {
          v +=
            0.068 * breath +
            (y - 0.15) * (flutterHeight - 1) * Math.min(1, Math.abs(x) * 2.5);
          u += sway * 1.4;
        } else if (wind) {
          u += sway * (y + 0.58) ** 2;
          v += 0.019 * wave;
        } else if (floating) {
          u += sway;
          v += 0.034 * breath + 0.029 * x * Math.sin(0.95 * t);
        } else if (kind === "ripple") {
          v += y > 0 ? 0.065 * breath : 0.03 * wave;
          u += 0.055 * x * wave;
        }
        xyz[k] = u;
        xyz[k + 1] = v;
        opacity[i] =
          alphas[i] * (0.92 + 0.23 * Math.sin(t * 1.5 + a) + 0.095 * wave);
      }
      wake.step(xyz, dt);
      renderer.render(xyz, opacity, count, t, 0);
    }
    return {
      render,
      resize(w, h) {
        renderer.resize(w, h, Math.min(devicePixelRatio, 2), 1.06, 1.16);
      },
      leave: wake.leave,
      dispose() {
        wake.dispose();
        renderer.dispose();
      },
    };
  });
}
