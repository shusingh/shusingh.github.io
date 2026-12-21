// Offsets from each moving target, in the same plane as the hero field.
// Keep momentum between frames. No per-grain work once the wake settles.
export function createWake(canvas, count) {
  const state = new Float32Array(count * 4);
  const input = new AbortController();
  let x = 0,
    y = 0,
    vx = 0,
    vy = 0,
    energy = 0,
    last = 0,
    inside = false,
    remaining = 0;
  function move(e) {
    if (canvas.parentElement.hasAttribute("data-paused")) return;
    const rect = canvas.getBoundingClientRect();
    const scale = 2.12 / rect.height;
    const u = (e.clientX - rect.left - rect.width / 2) * scale;
    const v = (rect.top + rect.height / 2 - e.clientY) * scale;
    if (inside && e.timeStamp > last) {
      const dt = Math.max(1 / 240, Math.min(0.1, (e.timeStamp - last) / 1000));
      vx = 0.55 * vx + (0.45 * (u - x)) / dt;
      vy = 0.55 * vy + (0.45 * (v - y)) / dt;
      const speed = Math.hypot(vx, vy);
      energy = Math.max(energy, Math.min(1, speed / 2.4));
      if (speed > 6) {
        vx *= 6 / speed;
        vy *= 6 / speed;
      }
    } else {
      vx = vy = 0;
    }
    if (e.type === "pointerdown") energy = 1;
    x = u;
    y = v;
    last = e.timeStamp;
    remaining = 2;
    inside = true;
  }
  function leave() {
    inside = false;
  }
  for (const type of [
    "pointermove",
    "pointerdown",
    "pointerleave",
    "pointercancel",
    "pointerup",
  ]) {
    canvas.addEventListener(
      type,
      type === "pointermove" || type === "pointerdown" ? move : leave,
      { passive: true, signal: input.signal },
    );
  }
  function step(xyz, dt) {
    if (!dt) return;
    if (inside) remaining = 2;
    else if (remaining <= 0) return;
    else remaining -= dt;
    const power = (inside ? 0.05 : 0) + energy;
    const decay = Math.exp(-7.25 * dt);
    // Use a swept segment so a fast stroke also catches grains between samples.
    const sx = vx * dt,
      sy = vy * dt;
    const length2 = sx * sx + sy * sy;
    const reach = 0.3 + Math.sqrt(length2);
    for (let i = 0, k = 0, j = 0; i < count; i++, k += 3, j += 4) {
      let dx = state[j],
        dy = state[j + 1],
        ux = state[j + 2],
        uy = state[j + 3];
      let a = xyz[k] + dx - x,
        b = xyz[k + 1] + dy - y;
      if (a * a + b * b < reach * reach && power > 0.002) {
        const t =
          length2 > 1e-7
            ? Math.min(1, Math.max(0, -(a * sx + b * sy) / length2))
            : 0;
        a += sx * t;
        b += sy * t;
        const seed = ((i * 2654435761) >>> 0) / 4294967296;
        const radius = 0.224 * (0.72 + 0.6 * seed);
        const r = Math.sqrt(a * a + b * b) + 0.0001;
        if (r < radius) {
          const influence = (1 - r / radius) ** 2 * (0.55 + (i % 13) / 12);
          const force = (power * influence * dt * 4) / r;
          const spin = seed > 0.5 ? 2 : -2;
          ux += (a * 1.7 - b * spin) * force + sx * influence * 6;
          uy += (b * 1.7 + a * spin) * force + sy * influence * 6;
        }
      } else if (dx === 0 && dy === 0) continue;
      ux = ux * decay - dx * 30 * dt;
      uy = uy * decay - dy * 30 * dt;
      dx += ux * dt;
      dy += uy * dt;
      if (Math.abs(dx) + Math.abs(dy) + Math.abs(ux) + Math.abs(uy) < 0.0005)
        dx = dy = ux = uy = 0;
      state[j] = dx;
      state[j + 1] = dy;
      state[j + 2] = ux;
      state[j + 3] = uy;
      xyz[k] += dx;
      xyz[k + 1] += dy;
    }
    energy *= Math.exp(-dt / 0.3);
    vx *= Math.exp(-dt / 0.25);
    vy *= Math.exp(-dt / 0.25);
    if (remaining <= 0) state.fill(0);
  }
  return { step, leave, dispose: () => input.abort() };
}
