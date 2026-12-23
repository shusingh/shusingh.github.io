import { useEffect, useRef, useState } from 'react';

import { useReducedMotion } from '@/lib/useReducedMotion';
import { bindSound } from '@/audio/music';
import { bindScreen } from '@/effects/screen';
import type { FieldState, GrainField } from '@/particles/engine';
import type { FormDef } from '@/particles/types';

import { PARTICLE_FIELD_STRINGS as S } from './constants';
import styles from './ParticleField.module.css';
import '@/effects/screen.css';

interface ParticleFieldProps {
  forms: FormDef[];
  className?: string;
  /** Testing aids, read from the URL by the lab page. */
  startIndex?: number;
  skipIntro?: boolean;
  keepQuality?: boolean;
  forceReduced?: boolean;
  holdSeconds?: number;
  onFormChange?: (index: number) => void;
}

function Icon({ name }: { name: 'prev' | 'next' | 'pause' | 'play' }) {
  const paths = {
    prev: <path d="M12.5 4.5 7 10l5.5 5.5" />,
    next: <path d="M7.5 4.5 13 10l-5.5 5.5" />,
    pause: (
      <>
        <path d="M7.25 4.75v10.5" />
        <path d="M12.75 4.75v10.5" />
      </>
    ),
    play: <path d="M6.75 4.3v11.4L15.6 10z" className={styles.fill} />,
  };
  return (
    <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true" className={styles.icon}>
      {paths[name]}
    </svg>
  );
}

/** Exposes the field to the automated checks in tools/, only in development or when the URL asks for it. */
function inspectable() {
  return import.meta.env.DEV || new URLSearchParams(window.location.search).has('inspect');
}

export function ParticleField({
  forms,
  className,
  startIndex,
  skipIntro,
  keepQuality,
  forceReduced,
  holdSeconds,
  onFormChange,
}: ParticleFieldProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const fieldRef = useRef<GrainField | null>(null);
  const reduced = useReducedMotion() || forceReduced === true;
  const [state, setState] = useState<FieldState | null>(null);
  const [failed, setFailed] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const asked = useRef(false);
  const onChange = useRef(onFormChange);
  onChange.current = onFormChange;

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    let field: GrainField | null = null;
    let cancelled = false;
    // The symbol renderer loads after the page's words, so text never waits on the artwork.
    import('@/particles/engine')
      .then(({ GrainField: Field }) => {
        if (cancelled) return;
        field = new Field(mount, forms, {
          reducedMotion: reduced,
          startIndex,
          skipIntro,
          keepQuality,
          holdSeconds,
          onState: (s) => setState(s),
        });
        fieldRef.current = field;
        if (inspectable()) (window as unknown as { __grain?: GrainField }).__grain = field;
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
      field?.dispose();
      fieldRef.current = null;
      const w = window as unknown as { __grain?: GrainField };
      if (w.__grain === field) delete w.__grain;
    };
  }, [forms, reduced, startIndex, skipIntro, keepQuality, holdSeconds]);

  const index = state?.index ?? startIndex ?? 0;
  const form = forms[index];
  useEffect(() => {
    onChange.current?.(index);
    // Only a change the visitor asked for is announced; the timer's own changes stay quiet.
    if (asked.current) {
      setAnnouncement(`${form.name}, ${form.note}`);
      asked.current = false;
    }
  }, [index, form]);

  const paused = state?.paused ?? false;
  const [effects, setEffects] = useState({ erosion: true, decode: true });
  useEffect(() => {
    fieldRef.current?.refresh();
  }, [effects]);
  const toggle = (key: keyof typeof effects) => {
    setEffects((previous) => ({ ...previous, [key]: !previous[key] }));
  };
  const go = (dir: 'prev' | 'next') => {
    asked.current = true;
    if (dir === 'prev') fieldRef.current?.prev();
    else fieldRef.current?.next();
  };

  return (
    <div data-pond="" className={`${styles.field} ${className ?? ''}`}>
      <div
        data-erosion={effects.erosion}
        data-decode={effects.decode}
        className={styles.stage}
        ref={mountRef}
        role="img"
        aria-label={`${S.regionLabel}: ${form.description}`}
      />
      <div className={styles.controls}>
        <div className={styles.buttons}>
          <button
            type="button"
            disabled={failed}
            className="symbol-effect"
            aria-pressed={effects.erosion}
            onClick={() => toggle('erosion')}
          >
            Erosion
          </button>
          <button
            type="button"
            className={styles.button}
            onClick={() => go('prev')}
            aria-label={S.previous}
            disabled={failed}
          >
            <Icon name="prev" />
          </button>
          {reduced ? null : (
            <button
              type="button"
              className={styles.button}
              onClick={() => fieldRef.current?.setPaused(!paused)}
              aria-label={paused ? S.play : S.pause}
              disabled={failed}
            >
              <Icon name={paused ? 'play' : 'pause'} />
            </button>
          )}
          <button
            type="button"
            className={styles.button}
            onClick={() => go('next')}
            aria-label={S.next}
            disabled={failed}
          >
            <Icon name="next" />
          </button>
          <button
            type="button"
            className={styles.button}
            ref={bindScreen}
            data-enlarge=""
            aria-label={S.fullScreen}
            title={S.fullScreen}
          >
            <svg className={styles.icon} viewBox="0 0 20 20" width={20} height={20} aria-hidden="true">
              <path className="expand" d="M3 8V3H8M12 3H17V8M17 12V17H12M8 17H3V12" />
              <path className="contract" d="M4 4L16 16M16 4L4 16" />
            </svg>
          </button>
          {/* Music is opt-in: off on a fresh visit, and the audio only starts on a gesture (src/audio/music.ts). */}
          <button className={styles.button} type="button" ref={bindSound} aria-label={S.sound} aria-pressed={false}>
            <svg viewBox="0 0 20 20" width={20} height={20} className={styles.icon} aria-hidden="true">
              <path d="M2 8H5L10 4V16L5 12H2Z" />
              <path className="sound-muted" d="M14 8L18 12M18 8L14 12" />
              <path className="sound-waves" d="M13 7Q16 10 13 13M16 4.5Q21 10 16 15.5" />
            </svg>
          </button>
          <button
            type="button"
            disabled={failed}
            className="symbol-effect"
            aria-pressed={effects.decode}
            onClick={() => toggle('decode')}
          >
            Decode
          </button>
        </div>
        {failed ? <p role="status">{S.failed}</p> : null}
      </div>
      <p className="visually-hidden" aria-live="polite">
        {announcement}
      </p>
    </div>
  );
}
