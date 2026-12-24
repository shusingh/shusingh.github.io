import { mode } from "../lib/mode";
import { CanvasRenderer, thin } from "./render-2d";

// Motifs follow each subject, including the five upstream contributions.
export const motifs = {
  lantern:
    "maverick-iq verification-is-the-new-bottleneck agentops-rag hidden-engineering-behind-rag-citations giskard-oss",
  bridge:
    "eu-dsa-pipeline waymark typescript-at-the-api-boundary hld-cross-team-review dify",
  ripple:
    "zero-touch distributed-rate-limiter idempotency-the-underloved-primitive error-isolation-batch-pipelines agent-replay",
  reeds:
    "disco-ta strands-multi-agent four-queues-one-gpu human-feedback-is-not-a-chat-message markitdown",
  dragonfly:
    "switchyard rendering-50k-agent-spans-at-60fps the-web-is-being-rebuilt-for-agents agent-framework",
  lotus:
    "roundhouse jotdown-live-markdown-sticky-notes schema-problem-llm-outputs",
  moon: "one-line one-line-a-day-building-a-journal the-disappearing-junior-engineer choosing-analytics-for-a-personal-portfolio chill-pixel",
  boat: "trip-planner building-michi-a-map-first-trip-planner shipping-a-local-first-memory-cli from-chained-lambdas-to-step-functions",
  lily: "kanban-board driftboard-a-local-first-kanban-board local-first-ai-is-personal-computing-again what-production-agents-need posthog-code",
  feather:
    "jotdown rust-blog-api delete-more-features why-internal-tools-feel-worse designing-interfaces-for-agentic-systems",
  shoal:
    "rag-platform agentic-systems-basics hybrid-retrieval-bm25-knn-tradeoffs",
};
export function paint(kind, seed) {
  const pos = [],
    colors = [],
    alphas = [];
  const rnd = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const { PI, sin, cos, sqrt, abs, pow } = Math,
    tau = PI * 2;
  const scale = 0.8 + rnd() * 0.32,
    flip = rnd() < 0.5 ? -1 : 1,
    offset = rnd() * 0.84 - 0.42;
  const paper = 0xffeed0,
    sea = 0x80b4b6,
    gold = 0xebbf6b,
    accent = [0xf28252, 0xffc363, 0x86cdca, 0xffb29c, 0xecdfac][seed % 5];
  const pick = (a, b = paper, p = 0.22) => (rnd() < p ? b : a);
  const noise = () => rnd() + rnd() + rnd() - 1.5;
  function dot(x, y, c = paper, a = 0.85, j = 0.009) {
    pos.push(
      offset + scale * flip * x + noise() * j,
      scale * y + noise() * j,
      0,
    );
    colors.push((c >> 16) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255);
    alphas.push(a * (0.54 + 0.65 * rnd()));
  }
  function many(n, f) {
    for (let i = 0; i < n; i++) f(rnd(), rnd(), i);
  }
  function line(x, y, X, Y, c = paper, n = 600, j = 0.01) {
    many(n, (t) => dot(x + (X - x) * t, y + (Y - y) * t, c, 0.78, j));
  }
  function leaf(x, y, angle, len, w, c, n = 1400) {
    many(n, (t, u) => {
      const v =
        sin(PI * t) ** 0.82 *
        w *
        (rnd() < 0.18 ? 1 : rnd() < 0.26 ? 0.05 : u) *
        (rnd() < 0.5 ? -1 : 1);
      dot(
        x + cos(angle) * t * len - sin(angle) * v,
        y + sin(angle) * t * len + cos(angle) * v,
        pick(c),
        0.5 + t * 0.44,
      );
    });
  }
  function ring(x, y, w, h, c, n = 950) {
    many(n, (t) =>
      dot(x + w * cos(t * tau), y + h * sin(t * tau), c, 0.68, 0.014),
    );
  }
  many(4200, (t, u) =>
    dot((t - 0.5) * 6, (u - 0.5) * 2.3, pick(sea, accent), 0.12 + rnd() * 0.26),
  );
  for (let i = 0; i < 24; i++) {
    const cy = -0.46 - rnd() * 0.32,
      cx = noise() * 1.32;
    many(96, (t) =>
      dot(
        cx + (t - 0.5) * 0.82,
        cy + 0.015 * sin(t * 7 + i),
        pick(sea, accent),
        0.32,
        0.007,
      ),
    );
  }
  switch (kind) {
    case "lantern":
      for (let i = -1; i <= 1; i++) {
        const x = i * 0.84,
          y = 0.03 + (i === 0 ? 0.23 : -0.19),
          r = i === 0 ? 0.34 : 0.2;
        many(4800, (t, u) => {
          const h = u * 2 - 1;
          dot(
            x + r * (2 * t - 1) * sqrt(1 - h * h),
            y + h * r * 1.08,
            pick(accent, gold),
            0.35 + 0.5 * cos(h * 18) ** 2,
          );
        });
        for (const side of [-1, 1])
          line(x - 0.13, y + side * r, x + 0.13, y + side * r, paper, 400);
        line(x, y - r, x, y - r - 0.14, accent, 180);
        many(900, (t) =>
          dot(x + noise() * 0.25, -0.51 - t * 0.22, accent, 0.46),
        );
      }
      break;
    case "bridge":
      for (const sign of [1, -1])
        many(7800, (t, u) => {
          const x = (t - 0.5) * 3,
            h = 0.68 - x * x * 0.32;
          dot(
            x,
            -0.39 + sign * (h + (u < 0.52 ? 0 : u < 0.72 ? 0.21 : 0.05 * u)),
            sign > 0 ? pick(gold, accent) : sea,
            sign > 0 ? 0.83 : 0.32,
            sign > 0 ? 0.012 : 0.038,
          );
        });
      for (let i = -7; i <= 7; i++) {
        let x = i * 0.18,
          y = 0.29 - x * x * 0.32;
        line(x, y, x, y + 0.24, accent, 155);
      }
      break;
    case "ripple":
      for (let i = 1; i < 7; i++)
        ring(0, -0.32, i * 0.272, i * 0.059, i % 2 ? sea : accent, 1300);
      many(5000, (t, u) =>
        dot(
          (u * 2 - 1) * 0.18 * sin(PI * pow(t, 0.56)),
          0.02 + 0.56 * t,
          pick(accent),
          0.72,
        ),
      );
      break;
    case "reeds":
      for (let i = -5; i <= 5; i++) {
        let x = i * 0.217,
          y = 0.12 + rnd() * 0.48,
          lean = noise() * 0.29;
        line(x, -0.54, x + lean, y, sea, 610);
        leaf(x + lean, y, PI / 2 - lean, 0.19, 0.042, accent, 560);
        leaf(x, -0.49, i % 2 ? 0.86 : 2.16, 0.58, 0.042, sea, 430);
      }
      break;
    case "dragonfly":
      for (const s of [-1, 1]) {
        leaf(0.04, 0.19, s === 1 ? 0.38 : PI - 0.38, 1.02, 0.135, sea, 3550);
        leaf(0, 0.12, s === 1 ? -0.24 : PI + 0.24, 0.89, 0.155, accent, 3150);
      }
      for (let i = 0; i < 12; i++)
        ring(
          -0.002 * i * i,
          0.36 - i * 0.08,
          0.061 - i * 0.0034,
          0.043,
          i % 3 ? gold : paper,
          205,
        );
      break;
    case "lotus":
      for (let i = -4; i <= 4; i++)
        leaf(
          0,
          -0.38,
          PI / 2 + i * 0.343,
          1.04 - 0.032 * abs(i),
          0.147,
          abs(i) % 2 ? accent : paper,
          2250,
        );
      ring(0, -0.48, 1.24, 0.096, sea);
      break;
    case "moon":
      many(15000, (t, u) => {
        const a = t * tau,
          r = 0.51 * sqrt(u);
        let x = r * cos(a),
          y = r * sin(a);
        if ((x - 0.24) ** 2 + (y - 0.12) ** 2 > 0.198)
          dot(x, y + 0.14, pick(accent), 0.9);
      });
      for (let i = 0; i < 8; i++)
        many(380, (t) =>
          dot(noise() * (0.56 - i * 0.035), -0.43 - i * 0.04, accent, 0.54),
        );
      break;
    case "boat":
      many(9500, (t, u) => {
        const x = (t - 0.5) * 2;
        dot(
          x,
          -0.28 + 0.12 * x * x - u * 0.205 * (1 - x ** 4),
          pick(gold),
          0.77,
        );
      });
      line(-0.15, -0.3, -0.15, 0.68);
      many(6400, (t, u) => {
        const x = sqrt(t);
        dot(
          -0.13 + x * (0.66 * u + 0.14 * (1 - x)),
          0.61 - x * 0.81,
          pick(accent),
          0.76,
        );
      });
      break;
    case "lily":
      for (const [x, y, r] of [
        [-0.53, 0.17, 0.64],
        [0.61, -0.24, 0.51],
        [0.62, 0.38, 0.27],
        [-1.25, -0.35, 0.24],
      ]) {
        const a = rnd() * tau;
        many(9900 * r, (t, u) => {
          const v = a + t * 5.69,
            d = sqrt(u) * r;
          dot(
            x + d * cos(v),
            y + d * sin(v) * 0.57,
            pick(sea, accent, u > 0.9 ? 0.9 : 0.13),
            0.64,
          );
        });
      }
      break;
    case "feather":
      many(18300, (t, u) => {
        const q = t * 2 - 1,
          y = 0.37 * q + 0.115 * cos(q * 4),
          b =
            (rnd() < 0.5 ? 1 : -1) *
            sin(PI * t) ** 0.64 *
            0.32 *
            (u < 0.12 ? 0 : u);
        dot(
          q + abs(b) * 0.75,
          y + b,
          abs(b) < 0.02 ? paper : pick(b > 0 ? accent : sea),
          0.46 + 0.54 * cos(75 * q) ** 8,
        );
      });
      line(-1.32, -0.46, -0.9, -0.4, paper, 480);
      break;
    case "shoal":
      for (let i = 0; i < 12; i++) {
        let x = ((i % 4) - 1.5) * 0.65 + noise() * 0.21,
          y = (Math.floor(i / 4) - 1) * 0.343 + noise() * 0.14,
          a = 0.16 + 0.2 * sin(i);
        leaf(x - 0.18, y, a, 0.4, 0.087, i === 6 ? accent : sea, 1050);
        for (const s of [-1, 1])
          leaf(x - 0.15, y, a + PI + s * 0.54, 0.145, 0.029, gold, 165);
      }
      break;
  }
  // The air and water must sit well behind the subject, even at thumbnail size.
  for (let i = 0; i < 4200; i++) alphas[i] *= i % 4 === 0 ? 0.29 : 0;
  for (let i = 4200; i < 6504; i++) alphas[i] *= 0.54;
  const scene = thin(pos, colors, alphas, 0.035 * scale);
  return { ...scene, offset, scale };
}

export function still(kind, seed) {
  const { pos, colors, alphas } = paint(kind, seed);
  const canvas = document.createElement("canvas"),
    renderer = new CanvasRenderer(canvas, colors);
  renderer.resize(720, 280, 2, 1);
  renderer.render(pos, alphas, 0);
  const ctx = canvas.getContext("2d");
  ctx.globalCompositeOperation = "destination-over";
  const wash = ctx.createRadialGradient(720, 246, 10, 720, 246, 760);
  const day = mode() === "light";
  wash.addColorStop(0, day ? "#f4f8f4" : "#153839");
  wash.addColorStop(1, day ? "#cfe0d8" : "#091a1c");
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, 1440, 560);
  return canvas.toDataURL().split(",")[1];
}
