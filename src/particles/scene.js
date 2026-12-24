import { onMode } from "../lib/mode";

// One clock per visible scene. Allocate the field only on first intersection.
export function mountScene(root, create) {
  if (!root) return;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const button = root.querySelector("button"),
    canvas = root.querySelector("canvas");
  let scene,
    paused = false,
    inView = false,
    frame = 0,
    last = 0,
    elapsed = 0,
    ended = false;
  function tick(now) {
    frame = 0;
    if (!scene || ended || paused || !inView || document.hidden) return;
    if (now - last >= 32) {
      const dt = Math.min(0.05, (now - last) / 1000);
      elapsed += dt;
      last = now;
      scene.render(elapsed, dt);
    }
    frame = requestAnimationFrame(tick);
  }
  function dispose() {
    scene?.dispose();
    scene = null;
    root.removeAttribute("data-live");
  }
  function sync() {
    cancelAnimationFrame(frame);
    if (ended) return;
    if (motion.matches) {
      dispose();
      return;
    }
    if (!inView || document.hidden) {
      scene?.leave();
      return;
    }
    if (!scene) {
      if (!canvas.getContext("2d")) return;
      scene = create(canvas);
      root.setAttribute("data-live", "");
      resize();
    }
    if (!paused) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    } else scene.leave();
    button.setAttribute(
      "aria-label",
      (paused ? "Play " : "Pause ") +
        (root.dataset.slug ? "illustration" : "shoreline"),
    );
    root.toggleAttribute("data-paused", paused);
  }
  function resize() {
    if (!scene || !canvas.clientWidth) return;
    scene.resize(canvas.clientWidth, canvas.clientHeight);
    scene.render(elapsed, 0);
  }
  function toggle() {
    paused = !paused;
    sync();
  }
  const io = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    sync();
  });
  const ro = new ResizeObserver(resize);
  // A paused scene is drawn again too, so it is never left in the other theme's colours.
  const offMode = onMode(() => scene?.render(elapsed, 0));
  io.observe(root);
  ro.observe(root);
  button.addEventListener("click", toggle);
  document.addEventListener("visibilitychange", sync);
  motion.addEventListener("change", sync);
  return () => {
    ended = true;
    cancelAnimationFrame(frame);
    io.disconnect();
    ro.disconnect();
    offMode();
    document.removeEventListener("visibilitychange", sync);
    motion.removeEventListener("change", sync);
    button.removeEventListener("click", toggle);
    dispose();
  };
}
