import { useLayoutEffect, useRef, useState } from 'react';

import styles from './TopicMap.module.css';

interface Branch {
  id: string;
  d: string;
  active: boolean;
}

/** Level out to the edge of its column, then an S-curve across the gap, so a line never runs through a label. */
function curve(x1: number, edge: number, y1: number, x2: number, y2: number): string {
  const mid = Math.round((edge + x2) / 2);
  return `M${x1} ${y1}H${edge}C${mid} ${y1} ${mid} ${y2} ${x2} ${y2}`;
}

function measure(root: HTMLElement): Branch[] {
  const box = root.getBoundingClientRect();
  const all = Array.from(root.querySelectorAll<HTMLElement>('[data-branch-to]'));
  return all.flatMap((el) => {
    const from = root.querySelector<HTMLElement>(`[data-branch-from="${el.dataset.branchTo}"]`);
    const mark = el.querySelector('svg');
    if (!from || !mark) return [];
    const a = from.getBoundingClientRect();
    const b = mark.getBoundingClientRect();
    const start = (from.querySelector('svg') ?? from).getBoundingClientRect();
    const edge = Math.max(a.right, from.closest('nav')?.getBoundingClientRect().right ?? 0);
    const x = (n: number) => Math.round((n - box.left) * 2) / 2;
    const y = (r: DOMRect) => Math.round((r.top + r.height / 2 - box.top) * 2) / 2;
    return {
      id: el.dataset.branchId ?? '',
      d: curve(x(a.right + 8), x(edge + 8), y(start), x(b.left - 6), y(b)),
      active: el.dataset.branchActive === 'true',
    };
  });
}

/**
 * The lines between the columns of the map this sits in, measured from the laid-out text and again when `view` changes.
 * Hidden in the compact layout, which nests instead.
 */
export function Branches({ view }: { view: string }) {
  const svg = useRef<SVGSVGElement>(null);
  const [branches, setBranches] = useState<Branch[]>([]);

  useLayoutEffect(() => {
    const el = svg.current?.parentElement;
    if (!el) return;
    const update = () => setBranches(measure(el));
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    void document.fonts?.ready.then(update);
    return () => observer.disconnect();
  }, [view]);

  return (
    <svg ref={svg} className={styles.branches} aria-hidden="true" focusable="false">
      {[...branches].sort((a, b) => Number(a.active) - Number(b.active)).map((b) => (
        <path key={b.id} d={b.d} data-active={b.active || undefined} />
      ))}
    </svg>
  );
}
