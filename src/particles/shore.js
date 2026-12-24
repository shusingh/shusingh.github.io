import { artwork, onMode } from "../lib/mode";
import { CanvasRenderer, thin } from "./render-2d";
import { createWake } from "./stir";
import { mountScene } from "./scene";

// Match the 1440 by 336 shoreline plate. Keep the symbols aligned with the banks.
export function shoreline() {
  let seed = 4251;
  const random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const noise = () => random() + random() + random() - 1.5;
  const pos = [],
    colors = [],
    alphas = [],
    phase = [];
  const cream = 0xffedc7,
    gold = 0xe8ae58,
    teal = 0x88b7b3;
  function dot(x, y, c, a, p = random() * 6.283) {
    pos.push(x, y, 0);
    colors.push((c >> 16) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255);
    alphas.push(a);
    phase.push(p);
  }
  for (let i = 0; i < 6500; i++) {
    const a = random() * 6.283;
    const r =
      i < 5300
        ? Math.sqrt(random()) * 42 + noise() * 1.9
        : 42 + random() ** 3 * 72;
    dot(
      765 + Math.cos(a) * r,
      118 + Math.sin(a) * r,
      random() < 0.54 ? cream : gold,
      i < 5300 ? 0.46 + 0.58 * random() : random() * 0.24 * (1 - (r - 42) / 72),
    );
  }
  const water = alphas.length;
  for (let i = 0; i < 185; i++) {
    const d = random() ** 1.7,
      y = 213 + d * 120,
      x = 765 + noise() * (42 + 125 * d);
    const span = random() * 28 + 2;
    for (let j = 0; j < span * 1.55; j++) {
      dot(
        x + noise() * span * 0.58,
        y + noise() * 1.35,
        random() < 0.35 ? gold : cream,
        (1 - d * 0.74) * random() * 0.86,
        y * 0.14,
      );
    }
  }
  for (let i = 0; i < 4400; i++) {
    const x = random() * 1440,
      y = 213 + random() * 123;
    dot(x, y, teal, random() * 0.17, y * 0.14);
  }
  const reeds = alphas.length;
  for (const side of [-1, 1])
    for (const start of [20, 150, 268, 402, 494]) {
      const base = side === 1 ? 1440 - start : start;
      for (let i = 0; i < 16; i++) {
        const root = base + noise() * 62,
          height = (0.26 + 0.74 * random()) * (218 - 0.33 * start),
          lean = noise() * 58;
        for (let j = 0; j < 81; j++) {
          const t = random();
          dot(
            root + lean * t * t + noise() * (3 - 2 * t),
            336 - height * t,
            random() < 0.2 ? gold : teal,
            0.07 + 0.33 * random(),
            root * 0.012,
          );
          if (i % 3 === 0 && j < 34)
            dot(
              root + lean + t * lean * 0.24 + 3 * noise(),
              336 - height - t * 22,
              random() < 0.67 ? gold : cream,
              0.67,
              root * 0.012,
            );
        }
      }
    }
  const air = alphas.length;
  for (let i = 0; i < 3200; i++)
    dot(
      random() * 1440,
      random() * 310,
      random() < 0.3 ? cream : teal,
      random() ** 3 * 0.21,
    );
  for (let i = 0; i < 86; i++) {
    const x = random() * 1440,
      y = 115 + random() * 192,
      p = random() * 6.283;
    dot(x, y, cream, 1, p);
    for (let j = 0; j < 13; j++)
      dot(x + noise() * 4, y + noise() * 4, gold, random() * 0.38, p);
  }
  const scene = thin(pos, colors, alphas, 3.7);
  const before = limit => scene.indices.filter(i => i < limit).length;
  return {
    ...scene,
    phase: Float32Array.from(scene.indices, i => phase[i]),
    water: before(water),
    reeds: before(reeds),
    air: before(air),
  };
}

// Generated with the entry stills for visitors who prefer reduced motion.
export function shoreStill() {
  const {pos, colors, alphas} = shoreline();
  const canvas = document.createElement("canvas");
  const renderer = new CanvasRenderer(canvas, colors, true);
  renderer.resize(1440,336,2,1.06);
  for(let k=0;k<pos.length;k+=3){
    pos[k]=(pos[k]-720)*2.12/336;
    pos[k+1]=(168-pos[k+1])*2.12/336;
  }
  renderer.render(pos, alphas, 0);
  return canvas.toDataURL().split(",")[1];
}

export function mountShore(root) {
  if (!root) return;
  const img = root.querySelector("img"),
    { poster } = img.dataset,
    { banks } = root.querySelector("canvas").dataset;
  // The still has its symbols painted in; behind the live scene only the banks show. Both follow the theme.
  let live = false;
  function plate() {
    const src = artwork(live ? banks : poster);
    if (img.getAttribute("src") !== src) img.src = src;
  }
  plate();
  const offMode = onMode(plate);
  const end = mountScene(root, (canvas) => {
    live = true;
    plate();
    const { pos, colors, alphas, phase, water, reeds, air } = shoreline();
    const count = alphas.length;
    const renderer = new CanvasRenderer(canvas, colors, true);
    const wake = createWake(canvas, count);
    const xyz = new Float32Array(pos.length),
      opacity = new Float32Array(count);
    let scale = 1,
      midX = 720,
      midY = 168;
    function resize(w, h) {
      const cover = Math.max(w / 1440, h / 336);
      midX = 1440 * 0.53 - (0.03 * w) / cover;
      midY = 336 - (0.5 * h) / cover;
      scale = (2.12 * cover) / h;
      const ratio = Math.min(2, devicePixelRatio, Math.sqrt(1600000 / (w * h)));
      renderer.resize(w, h, ratio, 1.06);
    }
    function render(t, dt) {
      for (let i = 0, k = 0; i < count; i++, k += 3) {
        let x = pos[k],
          y = pos[k + 1],
          a = alphas[i];
        const p = phase[i];
        if (i < water) {
          x += 0.66 * Math.sin(t * 0.64 + p);
          y += 0.68 * Math.cos(t * 0.62 + p);
          a *= 0.86 + 0.15 * Math.cos(t * 1.1 + p);
        } else if (i < reeds) {
          const swell = Math.sin(p + x * 0.009 + t * 1.3);
          x += swell * 6;
          y += 1.35 * Math.cos(t * 1.15 + x * 0.013 + y * 0.12);
          a *= 0.84 + 0.29 * swell;
        } else if (i < air) {
          x +=
            0.00021 *
            (336 - y) ** 2 *
            (Math.sin(0.82 * t + p) + 0.33 * Math.sin(1.52 * t + p));
        } else {
          x += Math.sin(t * 0.42 + p) * 12;
          y += Math.cos(t * 0.68 + p) * 6;
          a *= 0.7 + 0.4 * Math.sin(1.9 * t + p);
        }
        xyz[k] = (x - midX) * scale;
        xyz[k + 1] = (midY - y) * scale;
        opacity[i] = a;
      }
      wake.step(xyz, dt);
      renderer.render(xyz, opacity, t);
    }
    return {
      resize,
      render,
      leave: wake.leave,
      dispose() {
        wake.dispose();
        live = false;
        plate();
      },
    };
  });
  return () => {
    end();
    offMode();
  };
}
