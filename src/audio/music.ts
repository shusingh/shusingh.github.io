import score from './music.mp3';
import '@/audio/sound.css';

let audio: AudioContext | undefined, volume: GainNode | undefined, src: AudioBufferSourceNode | undefined;
let start = 0,
  enabled = false,
  visible = true,
  timer = 0;
export function bindSound(el: HTMLButtonElement | null) {
  // React calls a ref with null when the button unmounts; there is nothing to bind then.
  if (!el) return;
  const button = el;
  const stage = button.closest('[data-pond]')!.querySelector<HTMLElement>('[role=img]')!;
  function reflect() {
    button.setAttribute('aria-pressed', String(enabled));
    button.title = enabled ? 'Mute music · Tidal Light' : 'Play music · Tidal Light';
  }
  function fade() {
    clearTimeout(timer);
    if (!audio || !volume || !src) return;
    const ctx = audio,
      now = ctx.currentTime,
      gain = volume.gain,
      level = gain.value;
    const play = enabled && visible && !document.hidden;
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(level, now);
    gain.linearRampToValueAtTime(play ? 0.48 : 0, now + (play ? 1.15 : document.hidden ? 0.07 : 0.24));
    if (play) void ctx.resume().catch(() => {});
    else
      timer = window.setTimeout(() => {
        if (!enabled || !visible || document.hidden) void ctx.suspend();
      }, 290);
  }
  async function switchMusic() {
    enabled = !enabled;
    reflect();
    if (!enabled) {
      fade();
      return;
    }
    try {
      if (!audio) {
        const ctx = (audio = new AudioContext());
        volume = ctx.createGain();
        volume.gain.value = 0;
        volume.connect(ctx.destination);
        const wake = ctx.resume();
        const bytes = await fetch(score).then(response => response.arrayBuffer());
        const [clip] = await Promise.all([ctx.decodeAudioData(bytes), wake]);
        src = ctx.createBufferSource();
        src.buffer = clip;
        src.loop = true;
        src.loopEnd = Math.min(72, clip.duration);
        src.connect(volume);
        start = ctx.currentTime;
        src.start(start);
      } else await audio.resume();
      fade();
    } catch {
      enabled = false;
      reflect();
      button.title = 'Audio unavailable. Click to retry.';
      void audio?.close();
      audio = undefined;
      src = undefined;
    }
  }
  button.addEventListener('click', switchMusic);
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    fade();
  });
  observer.observe(stage);
  document.addEventListener('visibilitychange', fade);
  const suspend = () => void audio?.suspend();
  window.addEventListener('pagehide', suspend);
  window.addEventListener('pageshow', fade);
  reflect();

  return () => {
    observer.disconnect();
    button.removeEventListener('click', switchMusic);
    document.removeEventListener('visibilitychange', fade);
    window.removeEventListener('pagehide', suspend);
    window.removeEventListener('pageshow', fade);
    visible = false;
    fade();
  };
}
