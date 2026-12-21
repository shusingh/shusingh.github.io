import { useEffect, useId, useMemo, useRef, type CSSProperties, type RefObject } from 'react';

import type { Walkthrough } from '@/data/types';
import { useScrollRegion } from '@/lib/useScrollRegion';

import styles from './Architecture.module.css';
import { ARCHITECTURE_STRINGS as S } from './constants';
import { KindIcon } from './KindIcon';
import { boxPercent, GEOMETRY, layoutSchematic, readingOrder, type Orientation } from './layout';
import type { Highlight } from './walkthroughState';

interface SchematicProps {
  walkthrough: Walkthrough;
  /** What to emphasise; none draws every part plainly (the printed version). */
  highlight?: Highlight;
  /** With a handler the parts are buttons; without one they are plain labels. */
  onSelect?: (node: string) => void;
  /** Left to right as drawn, or top to bottom for narrow screens. */
  orientation?: Orientation;
}

/** Space kept between the emphasised parts and the edge of the box when they are scrolled into view. */
const VIEW_MARGIN = 24;

/**
 * While the box scrolls sideways, marks which ends have more to see (for the edge fades) and, when the emphasis
 * changes, scrolls the box alone (never the page or dialog) so the emphasised parts are in view.
 */
function useSideScroll(scroller: RefObject<HTMLDivElement | null>, frame: RefObject<HTMLDivElement | null>, highlight?: Highlight) {
  useEffect(() => {
    const el = scroller.current;
    const f = frame.current;
    if (!el || !f) return;
    const update = () => {
      const max = el.scrollWidth - el.clientWidth;
      f.toggleAttribute('data-more-before', max > 1 && el.scrollLeft > 1);
      f.toggleAttribute('data-more-after', max > 1 && el.scrollLeft < max - 1);
    };
    update();
    el.addEventListener('scroll', update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(el);
    if (el.firstElementChild) observer.observe(el.firstElementChild);
    return () => {
      el.removeEventListener('scroll', update);
      observer.disconnect();
    };
  }, [scroller, frame]);

  useEffect(() => {
    const el = scroller.current;
    if (!el || !highlight || el.scrollWidth <= el.clientWidth + 1) return;
    const parts = [...el.querySelectorAll<HTMLElement>(highlight.source === 'selection' ? '[data-emphasis="selected"]' : '[data-emphasis="active"]')];
    if (!parts.length) return;
    const origin = el.getBoundingClientRect().left - el.scrollLeft;
    const left = Math.min(...parts.map((p) => p.getBoundingClientRect().left)) - origin - VIEW_MARGIN;
    const right = Math.max(...parts.map((p) => p.getBoundingClientRect().right)) - origin + VIEW_MARGIN;
    let target = el.scrollLeft;
    if (left < el.scrollLeft || right - left > el.clientWidth) target = left;
    else if (right > el.scrollLeft + el.clientWidth) target = right - el.clientWidth;
    if (Math.abs(target - el.scrollLeft) < 1) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollTo({ left: target, behavior: reduced ? 'auto' : 'smooth' });
  }, [scroller, highlight]);
}

/**
 * The walkthrough's schematic: directed edges drawn in SVG, and each part a real button laid over it at its
 * grid position, so the parts are reachable by keyboard in reading order and selecting one never moves anything.
 */
export function Schematic({ walkthrough, highlight, onSelect, orientation = 'across' }: SchematicProps) {
  const layout = useMemo(() => layoutSchematic(walkthrough, orientation), [walkthrough, orientation]);
  const nodes = useMemo(() => readingOrder(walkthrough.nodes), [walkthrough]);
  const marker = `arch-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const label = `${S.schematic}: ${walkthrough.title}`;
  const { ref, regionProps } = useScrollRegion<HTMLDivElement>(label);
  const frame = useRef<HTMLDivElement>(null);
  useSideScroll(ref, frame, highlight);
  // The longest word in any label sets the narrowest column, so a label wraps between words and never inside one.
  const longestWord = useMemo(() => Math.max(...walkthrough.nodes.flatMap((n) => n.label.split(/\s+/).map((w) => w.length))), [walkthrough]);
  const geometry = GEOMETRY[orientation];
  const dimmed = Boolean(highlight && (highlight.nodes.size > 0 || highlight.edges.size > 0));

  const canvasStyle = {
    '--cols': layout.cols,
    '--word': longestWord,
    '--node-share': geometry.nodeW / geometry.cellW,
    '--ratio': layout.width / layout.height,
    aspectRatio: `${layout.width} / ${layout.height}`,
  } as CSSProperties;

  return (
    <div ref={frame} className={styles.schematicFrame}>
      <div ref={ref} className={styles.schematicScroll} {...regionProps}>
        {/* While the box scrolls it is the labelled region; otherwise the canvas is a labelled group. Never both. */}
        <div
          className={styles.canvas}
          style={canvasStyle}
          role={regionProps.role ? undefined : 'group'}
          aria-label={regionProps.role ? undefined : label}
          data-dimmed={dimmed || undefined}
          data-orientation={orientation}
        >
          <svg className={styles.edges} viewBox={`0 0 ${layout.width} ${layout.height}`} aria-hidden="true" focusable="false">
            <defs>
              <marker id={`${marker}-idle`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="9" markerHeight="9" markerUnits="userSpaceOnUse" orient="auto">
                <path className={styles.arrowIdle} d="M0 0.8 10 5 0 9.2z" />
              </marker>
              <marker id={`${marker}-active`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="12" markerHeight="12" markerUnits="userSpaceOnUse" orient="auto">
                <path className={styles.arrowActive} d="M0 0.8 10 5 0 9.2z" />
              </marker>
            </defs>
            {layout.edges.map((e) => {
              const active = highlight?.edges.has(e.id) ?? false;
              return (
                <line
                  key={e.id}
                  className={styles.edge}
                  data-edge-id={e.id}
                  data-active={active || undefined}
                  x1={e.start.x}
                  y1={e.start.y}
                  x2={e.end.x}
                  y2={e.end.y}
                  markerEnd={`url(#${marker}-${active ? 'active' : 'idle'})`}
                />
              );
            })}
          </svg>
          {nodes.map((n) => {
            const box = boxPercent(layout.boxes.get(n.id)!, layout);
            const emphasis = highlight?.nodes.get(n.id);
            const style = { left: `${box.left}%`, top: `${box.top}%`, width: `${box.width}%`, height: `${box.height}%` };
            const content = (
              <>
                <span className={styles.badge}>
                  <KindIcon kind={n.kind} className={styles.badgeIcon} />
                </span>
                <span className={styles.nodeLabel}>{n.label}</span>
                <span className="visually-hidden">, {S.kinds[n.kind]}</span>
              </>
            );
            if (!onSelect) {
              return (
                <div key={n.id} className={styles.node} data-kind={n.kind} style={style}>
                  {content}
                </div>
              );
            }
            return (
              <button
                key={n.id}
                type="button"
                className={styles.node}
                data-kind={n.kind}
                data-node-id={n.id}
                data-emphasis={emphasis}
                aria-pressed={emphasis === 'selected'}
                style={style}
                onClick={() => onSelect(n.id)}
              >
                {content}
                {emphasis === 'active' || emphasis === 'related' ? (
                  <span className="visually-hidden">{emphasis === 'active' ? S.activeSuffix : S.relatedSuffix}</span>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
