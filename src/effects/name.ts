import { token } from '@/lib/mode';
import { symbolAt } from "@/particles/symbols";

const once = "grain:name";
export function gatherName() {
  const title = document.getElementById("hero-title");
  const media = matchMedia("(prefers-reduced-motion: reduce)");
  if (!title || !document.fonts) return;
  try {
    if (sessionStorage.getItem(once)) return;
    sessionStorage.setItem(once, "1");
  } catch {
    return;
  }
  if (media.matches || matchMedia("(forced-colors:active)").matches) return;
  const layer = document.createElement("canvas");
  layer.setAttribute("aria-hidden", "true");
  layer.className = "gather";
  const ctx = layer.getContext("2d", { willReadFrequently: true });
  if (!ctx || !("letterSpacing" in ctx)) return;
  let frame = 0,
    done = false;
  const timeout = window.setTimeout(stop, 1500);
  function stop() {
    done = true;
    cancelAnimationFrame(frame);
    clearTimeout(timeout);
    layer.remove();
    title?.style.removeProperty("opacity");
    media.removeEventListener("change", stop);
    window.removeEventListener("resize", stop);
  }
  const text = title.textContent!;
  const style = getComputedStyle(title);
  const font = style.fontWeight + " " + style.fontSize + ' "Zen Old Mincho"';
  title.style.opacity = "0";
  media.addEventListener("change", stop);
  window.addEventListener("resize", stop);
  document.fonts
    .load(font, text)
    .then(async (faces) => {
      await document.fonts.ready;
      if (done || !faces.length || !document.fonts.check(font, text))
        return stop();
      clearTimeout(timeout);
      const rect = title.getBoundingClientRect();
      if (rect.height > parseFloat(style.lineHeight) * 1.1) return stop();
      // Obtain the browser's baseline without changing the heading.
      const ruler = document.createElement("span");
      ruler.style.cssText =
        "position:absolute;visibility:hidden;white-space:nowrap;font:" +
        font +
        ";line-height:" +
        style.lineHeight;
      const pin = document.createElement("span");
      pin.style.display = "inline-block";
      ruler.append(text, pin);
      document.body.append(ruler);
      const baseline =
        pin.getBoundingClientRect().top - ruler.getBoundingClientRect().top;
      ruler.remove();
      const w = Math.ceil(rect.width) + 96,
        h = Math.ceil(rect.height) + 100;
      layer.width = w * 2;
      layer.height = h * 2;
      layer.style.cssText =
        "pointer-events:none;position:absolute;width:" +
        w +
        "px;height:" +
        h +
        "px;left:" +
        (title.offsetLeft - 48) +
        "px;top:" +
        (title.offsetTop - 50) +
        "px";
      ctx.scale(2, 2);
      ctx.font = font;
      ctx.letterSpacing = style.letterSpacing;
      ctx.fillText(text, 48, 50 + baseline);
      const data = ctx.getImageData(0, 0, w * 2, h * 2).data;
      const points: {
        x: number;
        y: number;
        dx: number;
        dy: number;
        delay: number;
      }[] = [];
      for (let i = 0; i < data.length; i += 4)
        if (data[i + 3] > 90 && Math.random() < 0.029) {
          const x = ((i / 4) % (2 * w)) / 2,
            y = Math.floor(i / 4 / (2 * w)) / 2;
          points.push({
            x,
            y,
            dx: Math.random() * 136 - 68,
            dy: Math.random() * 98 - 49,
            delay: Math.random() * 0.25 + (0.1 * x) / w,
          });
        }
      ctx.font = '600 8px "M PLUS 1 Code", monospace';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      title.after(layer);
      const start = performance.now();
      const ink = token("--paper"), gold = token("--kin");
      function draw(now: number) {
        const t = Math.max(0, (now - start) / 1060);
        if (done || t >= 1) return stop();
        ctx!.clearRect(0, 0, w, h);
        const blend = Math.max(0, (t - 0.76) / 0.24);
        title!.style.opacity = String(blend);
        ctx!.globalAlpha = (1 - blend) * Math.min(1, t * 5 + 0.12);
        for (let i = 0; i < points.length; i++) {
          const { x, y, dx, dy, delay } = points[i];
          const drift = Math.min(1, Math.max(0, 1 - (t - delay) / 0.63)) ** 2;
          ctx!.fillStyle = i % 13 === 0 ? gold : ink;
          ctx!.fillText(symbolAt(i, Math.floor(9 * drift)), x + dx * drift, y + dy * drift);
        }
        frame = requestAnimationFrame(draw);
      }
      frame = requestAnimationFrame(draw);
    })
    .catch(stop);
  return () => {
    stop();
    if (!frame)
      try {
        sessionStorage.removeItem(once);
      } catch {
        /* Storage is unavailable; the effect simply runs again next time. */
      }
  };
}
