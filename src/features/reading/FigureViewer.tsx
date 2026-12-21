import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';

import { activeOverlay, claimOverlay, releaseOverlay } from '@/lib/overlay';

import { shortName } from './articleText';
import { READING_STRINGS as S } from './constants';
import { FigureViewerContext, type OpenFigure, type ViewerFigure } from './figureContext';
import styles from './FigureViewer.module.css';
import { CloseIcon } from './icons';
import { canPan, clampPan, fitScale, ZOOM_LIMITS, zoomAbout, type Size, type View } from './zoom';

const ZERO: Size = { width: 0, height: 0 };
/** Room kept between the figure and the edge of the stage when it is fitted. */
const STAGE_INSET = 24;

/** Provides the figure viewer to the figures of one article and renders it while a figure is open. */
export function FigureViewerProvider({ children }: { children: ReactNode }) {
  const [shown, setShown] = useState<{ figure: ViewerFigure; opener: HTMLElement } | null>(null);
  const open = useCallback<OpenFigure>((figure, opener) => {
    if (activeOverlay()) return;
    setShown({ figure, opener });
  }, []);
  const close = useCallback(() => setShown(null), []);
  return (
    <FigureViewerContext.Provider value={open}>
      {children}
      {shown ? createPortal(<FigureViewer figure={shown.figure} opener={shown.opener} onClose={close} />, document.body) : null}
    </FigureViewerContext.Provider>
  );
}

/**
 * A modal viewer for one figure: fit, zoom, reset, and pan by drag, touch, wheel or arrow keys. The dialog
 * itself is never transformed (the pointer grains rely on that); only the figure inside it is.
 */
function FigureViewer({ figure, opener, onClose }: { figure: ViewerFigure; opener: HTMLElement; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLDivElement>(null);
  const hintId = useId();
  const [content, setContent] = useState<Size>(ZERO);
  const [room, setRoom] = useState<Size>(ZERO);
  const [view, setView] = useState<View>({ scale: 1, x: 0, y: 0 });
  // Until the reader zooms or pans, the figure keeps its opening view through resizes and late image loads.
  const touched = useRef(false);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const [spoken, setSpoken] = useState('');
  const [touch] = useState(() => window.matchMedia('(pointer: coarse)').matches);

  const fit = fitScale(content, room);
  const resetView = useCallback((): View => ({ scale: Math.min(1, fit), x: 0, y: 0 }), [fit]);

  // Open as a modal, holding the shared overlay; on close, release it and return focus to the opener.
  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (!claimOverlay('diagram')) {
      onClose();
      return;
    }
    if (!el.open) el.showModal();
    el.querySelector<HTMLElement>('[data-autofocus]')?.focus();
    document.documentElement.setAttribute('data-figure-open', '');
    return () => {
      if (el.open) el.close();
      document.documentElement.removeAttribute('data-figure-open');
      releaseOverlay('diagram');
      if (opener.isConnected) opener.focus({ preventScroll: true });
    };
  }, [opener, onClose]);

  // The figure's own size and the room the stage has for it, kept current through resizes and late loads.
  useLayoutEffect(() => {
    const box = canvas.current;
    const area = stage.current;
    if (!box || !area) return;
    const measure = () => {
      setContent({ width: box.offsetWidth, height: box.offsetHeight });
      setRoom({ width: Math.max(0, area.clientWidth - STAGE_INSET * 2), height: Math.max(0, area.clientHeight - STAGE_INSET * 2) });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    observer.observe(area);
    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    setView((v) => (touched.current ? clampPan(v, content, room) : resetView()));
  }, [content, room, resetView]);

  const change = useCallback(
    (next: (v: View) => View) => {
      touched.current = true;
      setView((v) => clampPan(next(v), content, room));
    },
    [content, room],
  );

  // Wheel zoom about the pointer. Not passive: the page underneath must not scroll.
  useEffect(() => {
    const area = stage.current;
    if (!area) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = area.getBoundingClientRect();
      const point = { x: e.clientX - rect.left - rect.width / 2, y: e.clientY - rect.top - rect.height / 2 };
      change((v) => zoomAbout(v, Math.exp(-e.deltaY * 0.0015), point));
    };
    area.addEventListener('wheel', onWheel, { passive: false });
    return () => area.removeEventListener('wheel', onWheel);
  }, [change]);

  // A zoom step (a button or key, Fit, Reset) says the scale it reached; wheel and pinch zoom stay quiet.
  const stepTo = (next: View) => {
    setView(next);
    setSpoken(S.figure.announceZoom(Math.round(next.scale * 100)));
  };
  const zoomBy = (factor: number) => {
    touched.current = true;
    stepTo(clampPan(zoomAbout(view, factor, { x: 0, y: 0 }), content, room));
  };
  const reset = () => {
    touched.current = false;
    stepTo(resetView());
  };
  const fitAll = () => {
    touched.current = true;
    stepTo({ scale: fit, x: 0, y: 0 });
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDialogElement>) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const step = ZOOM_LIMITS.pan * (e.shiftKey ? 4 : 1);
    const moves: Record<string, [number, number]> = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] };
    if (moves[e.key]) {
      const [dx, dy] = moves[e.key];
      change((v) => ({ ...v, x: v.x + dx, y: v.y + dy }));
    } else if (e.key === '+' || e.key === '=') zoomBy(ZOOM_LIMITS.step);
    else if (e.key === '-' || e.key === '_') zoomBy(1 / ZOOM_LIMITS.step);
    else if (e.key === '0') reset();
    else return;
    e.preventDefault();
  };

  // One pointer pans; two pinch, zooming about their midpoint.
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const all = pointers.current;
    const before = all.get(e.pointerId);
    if (!before) return;
    const now = { x: e.clientX, y: e.clientY };
    if (all.size === 1) {
      change((v) => ({ ...v, x: v.x + now.x - before.x, y: v.y + now.y - before.y }));
    } else if (all.size === 2) {
      const other = [...all.entries()].find(([id]) => id !== e.pointerId)?.[1];
      if (other) {
        const rect = e.currentTarget.getBoundingClientRect();
        const distance = (a: { x: number; y: number }) => Math.hypot(a.x - other.x, a.y - other.y);
        const mid = { x: (now.x + other.x) / 2 - rect.left - rect.width / 2, y: (now.y + other.y) / 2 - rect.top - rect.height / 2 };
        const ratio = distance(before) > 0 ? distance(now) / distance(before) : 1;
        const shift = { x: (now.x - before.x) / 2, y: (now.y - before.y) / 2 };
        change((v) => {
          const zoomed = zoomAbout(v, ratio, mid);
          return { ...zoomed, x: zoomed.x + shift.x, y: zoomed.y + shift.y };
        });
      }
    }
    all.set(e.pointerId, now);
  };
  const onPointerEnd = (e: PointerEvent<HTMLDivElement>) => {
    pointers.current.delete(e.pointerId);
  };

  const pannable = canPan(view.scale, content, room);
  const description = figure.kind === 'image' ? figure.alt : '';
  const name = figure.caption || figure.name || S.figure.fallbackName;

  return (
    <dialog
      ref={dialog}
      className={styles.viewer}
      aria-label={S.figure.dialogLabel(shortName(name))}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      // A close event queued by an earlier close (a remount in development) must not shut a reopened viewer.
      onClose={() => {
        if (!dialog.current?.open) onClose();
      }}
      onKeyDown={onKeyDown}
    >
      <div className={styles.bar}>
        <h2 className={styles.title}>{S.figure.dialog}</h2>
        <div className={styles.controls}>
          <button type="button" className={styles.control} onClick={() => zoomBy(1 / ZOOM_LIMITS.step)} aria-label={S.figure.zoomOut} aria-disabled={view.scale <= ZOOM_LIMITS.min}>
            <span aria-hidden="true">−</span>
          </button>
          <span className={styles.percent} aria-hidden="true">
            {S.figure.zoom(Math.round(view.scale * 100))}
          </span>
          <button type="button" className={styles.control} onClick={() => zoomBy(ZOOM_LIMITS.step)} aria-label={S.figure.zoomIn} aria-disabled={view.scale >= ZOOM_LIMITS.max}>
            <span aria-hidden="true">+</span>
          </button>
          <button type="button" className={styles.control} onClick={fitAll}>
            {S.figure.fit}
          </button>
          <button type="button" className={styles.control} onClick={reset}>
            {S.figure.reset}
          </button>
        </div>
        <button type="button" className={styles.close} onClick={onClose} data-autofocus="">
          <CloseIcon />
          {S.figure.close}
        </button>
      </div>
      <div
        ref={stage}
        className={styles.stage}
        data-pannable={pannable || undefined}
        tabIndex={0}
        role="group"
        aria-label={name}
        aria-describedby={hintId}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
      >
        <div
          ref={canvas}
          className={styles.canvas}
          style={{ transform: `translate(-50%, -50%) translate(${view.x}px, ${view.y}px) scale(${view.scale})` }}
        >
          {figure.kind === 'image' ? (
            <img
              src={figure.src}
              alt={figure.alt}
              width={figure.width}
              height={figure.height}
              className={styles.image}
              draggable={false}
            />
          ) : (
            <div className={`${styles.node} ${figure.frameClass ?? ''}`} style={{ width: figure.width }}>
              {figure.node}
            </div>
          )}
        </div>
      </div>
      <div className={styles.notes}>
        {figure.caption ? <p className={styles.caption}>{figure.caption}</p> : null}
        {description ? (
          <p className={styles.alt} aria-hidden="true">
            <span className={styles.altLabel}>{S.figure.altLabel}</span> {description}
          </p>
        ) : null}
        <p id={hintId} className={styles.hint}>
          {touch ? S.figure.hintTouch : S.figure.hint}
        </p>
        <p className="visually-hidden" role="status">
          {spoken}
        </p>
      </div>
    </dialog>
  );
}
