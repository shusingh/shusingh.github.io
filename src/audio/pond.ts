import pond from "./pond.mp3";
import "./sound.css";
const key = "grain:sound";

function oneShot(context: AudioContext, output: AudioNode, drop: boolean) {
  const now = context.currentTime;
  for (const [frequency, level, tail] of drop
    ? [
        [350, 0.023, 0.29],
        [700, 0.005, 0.14],
      ]
    : [
        [440, 0.015, 2.1],
        [880, 0.004, 1.35],
        [1320, 0.001, 0.83],
      ]) {
    const wave = context.createOscillator(),
      amp = context.createGain();
    wave.frequency.setValueAtTime(frequency, now);
    if (drop)
      wave.frequency.exponentialRampToValueAtTime(
        frequency * 1.75,
        now + 0.093,
      );
    amp.gain.setValueAtTime(0, now);
    amp.gain.linearRampToValueAtTime(level, now + (drop ? 0.012 : 0.095));
    amp.gain.exponentialRampToValueAtTime(0.00005, now + tail);
    amp.gain.linearRampToValueAtTime(0, now + tail + 0.02);
    wave.connect(amp).connect(output);
    wave.start(now);
    wave.stop(now + tail + 0.03);
  }
}

export function bindSound(button: HTMLButtonElement | null) {
  if (!button) return;
  const control = button;
  const stage = control
    .closest("[data-pond]")!
    .querySelector<HTMLElement>("[role=img]")!;
  const listeners = new AbortController(),
    options = { signal: listeners.signal };
  let enabled = false,
    visible = false,
    closing = 0;
  let context: AudioContext | undefined,
    master: GainNode | undefined,
    loop: AudioBufferSourceNode | undefined;
  try {
    enabled = sessionStorage.getItem(key) === "on";
  } catch {
    /* Storage is unavailable; sound stays off and the choice is not remembered. */
  }
  function reflect() {
    control.setAttribute("aria-pressed", String(enabled));
    control.title = enabled ? "Turn sound off" : "Turn sound on";
  }
  function audible() {
    return enabled && visible && !document.hidden;
  }
  function update() {
    clearTimeout(closing);
    if (!context || !master || !loop) return;
    const ctx = context,
      now = ctx.currentTime,
      gain = master.gain;
    const level = gain.value;
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(level, now);
    const active = audible();
    gain.linearRampToValueAtTime(
      active ? 1 : 0,
      now + (document.hidden ? 0.08 : 1.4),
    );
    if (active) void ctx.resume().catch(() => {});
    else
      closing = window.setTimeout(() => {
        if (!audible() && ctx.state === "running") void ctx.suspend();
      }, 1500);
  }
  async function begin() {
    if (context || !enabled || document.hidden) return;
    try {
      const ctx = (context = new AudioContext());
      master = ctx.createGain();
      master.gain.value = 0;
      master.connect(ctx.destination);
      await ctx.resume();
      const response = await fetch(pond, { signal: listeners.signal });
      if (!response.ok) throw Error("Audio unavailable");
      const buffer = await ctx.decodeAudioData(await response.arrayBuffer());
      if (listeners.signal.aborted) return;
      loop = ctx.createBufferSource();
      loop.buffer = buffer;
      loop.loop = true;
      loop.connect(master);
      loop.start();
      update();
    } catch {
      if (listeners.signal.aborted) return;
      enabled = false;
      reflect();
      try {
        sessionStorage.removeItem(key);
      } catch {
        /* Storage is unavailable; sound stays off and the choice is not remembered. */
      }
      void context?.close();
      context = undefined;
    }
  }
  function gesture(e: Event) {
    if (!e.isTrusted || control.contains(e.target as Node)) return;
    if (enabled && visible && !context) void begin();
  }
  reflect();
  control.addEventListener(
    "click",
    (e) => {
      if (!e.isTrusted) return;
      enabled = !enabled;
      reflect();
      try {
        sessionStorage.setItem(key, enabled ? "on" : "off");
      } catch {
        /* Storage is unavailable; sound stays off and the choice is not remembered. */
      }
      if (enabled && !context) void begin();
      else update();
    },
    options,
  );
  const watch = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    update();
  });
  watch.observe(stage);
  document.addEventListener("visibilitychange", update, options);
  document.addEventListener("pointerdown", gesture, options);
  document.addEventListener("keydown", gesture, options);
  function effect(e: Event) {
    if (audible() && context && master && loop)
      oneShot(context, master, e.type === "click");
  }
  stage.addEventListener("click", effect, options);
  stage.addEventListener("morph", effect, options);
  return () => {
    listeners.abort();
    watch.disconnect();
    clearTimeout(closing);
    loop?.stop();
    loop?.disconnect();
    if (context && context.state !== "closed") void context.close();
  };
}
