import type { ArchEdge, ArchNode, Walkthrough } from '@/data/types';

/*
 * Geometry for a walkthrough schematic. Nodes sit on the dataset's 6 by 4 grid; only the columns and rows a
 * walkthrough uses are drawn, so a small schematic has no empty margin. Units are viewBox units: the SVG and
 * the HTML node buttons laid over it share them, the buttons as percentages of the same box.
 */

export const CELL_W = 170;
export const CELL_H = 112;
export const NODE_W = 136;
export const NODE_H = 64;

/** Which way the schematic reads: left to right as the dataset draws it, or top to bottom for narrow screens. */
export type Orientation = 'across' | 'down';

/**
 * Cell and node sizes for each orientation. Read top to bottom, columns hold the dataset's rows, so there are at
 * most four of them, and each node is a little taller for labels that wrap onto more lines.
 */
export const GEOMETRY: Record<Orientation, { cellW: number; cellH: number; nodeW: number; nodeH: number }> = {
  across: { cellW: CELL_W, cellH: CELL_H, nodeW: NODE_W, nodeH: NODE_H },
  down: { cellW: 140, cellH: 120, nodeW: 108, nodeH: 80 },
};
/** Space between an edge's ends and the node boxes it joins (the arrowhead tip stops here). */
export const EDGE_GAP = 5;
/** Sideways offset for each of two edges that join the same pair of nodes, so both stay visible. */
export const PAIR_OFFSET = 9;

export interface Point {
  x: number;
  y: number;
}

export interface NodeBox {
  id: string;
  /** Centre of the box. */
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface EdgeLine {
  id: string;
  from: string;
  to: string;
  start: Point;
  end: Point;
}

export interface SchematicLayout {
  width: number;
  height: number;
  /** Number of grid columns drawn, for sizing the schematic's minimum width. */
  cols: number;
  rows: number;
  boxes: Map<string, NodeBox>;
  edges: EdgeLine[];
}

/** Where the segment from a box's centre towards `toward` leaves the box, grown by `pad` on every side. */
export function exitPoint(box: NodeBox, toward: Point, pad = 0): Point {
  const dx = toward.x - box.x;
  const dy = toward.y - box.y;
  if (dx === 0 && dy === 0) return { x: box.x, y: box.y };
  const hw = box.w / 2 + pad;
  const hh = box.h / 2 + pad;
  const t = Math.min(dx === 0 ? Infinity : hw / Math.abs(dx), dy === 0 ? Infinity : hh / Math.abs(dy));
  return { x: box.x + dx * t, y: box.y + dy * t };
}

const pairKey = (e: ArchEdge) => (e.from < e.to ? `${e.from}|${e.to}` : `${e.to}|${e.from}`);

/**
 * Lays out the nodes and edges of a walkthrough. Read `down`, the grid is transposed: the dataset's columns
 * become rows, so the flow runs top to bottom in the same order, and its rows become columns.
 */
export function layoutSchematic(walkthrough: Pick<Walkthrough, 'nodes' | 'edges'>, orientation: Orientation = 'across'): SchematicLayout {
  const { edges } = walkthrough;
  // Read down, the dataset's rows become columns, closed up so an unused row leaves no empty column on a narrow screen.
  const usedRows = [...new Set(walkthrough.nodes.map((n) => n.row))].sort((a, b) => a - b);
  const nodes = orientation === 'down' ? walkthrough.nodes.map((n) => ({ ...n, col: usedRows.indexOf(n.row), row: n.col })) : walkthrough.nodes;
  const { cellW, cellH, nodeW, nodeH } = GEOMETRY[orientation];
  const minCol = Math.min(...nodes.map((n) => n.col));
  const maxCol = Math.max(...nodes.map((n) => n.col));
  const minRow = Math.min(...nodes.map((n) => n.row));
  const maxRow = Math.max(...nodes.map((n) => n.row));
  const cols = maxCol - minCol + 1;
  const rows = maxRow - minRow + 1;

  const boxes = new Map<string, NodeBox>();
  for (const n of nodes) {
    boxes.set(n.id, {
      id: n.id,
      x: (n.col - minCol + 0.5) * cellW,
      y: (n.row - minRow + 0.5) * cellH,
      w: nodeW,
      h: nodeH,
    });
  }

  const pairs = new Map<string, number>();
  for (const e of edges) pairs.set(pairKey(e), (pairs.get(pairKey(e)) ?? 0) + 1);

  const lines: EdgeLine[] = edges.map((e) => {
    const a = boxes.get(e.from)!;
    const b = boxes.get(e.to)!;
    let start = exitPoint(a, b, EDGE_GAP);
    let end = exitPoint(b, a, EDGE_GAP);
    if ((pairs.get(pairKey(e)) ?? 0) > 1) {
      // Shift to the right of the direction of travel: the two directions of a pair end up on opposite sides.
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      const nx = -(b.y - a.y) / len;
      const ny = (b.x - a.x) / len;
      const shiftedA = { ...a, x: a.x + nx * PAIR_OFFSET, y: a.y + ny * PAIR_OFFSET };
      const shiftedB = { ...b, x: b.x + nx * PAIR_OFFSET, y: b.y + ny * PAIR_OFFSET };
      start = exitPoint(shiftedA, shiftedB, EDGE_GAP);
      end = exitPoint(shiftedB, shiftedA, EDGE_GAP);
    }
    if (obstructed(start, end, e, boxes)) {
      const routed = sideRoutes(a, b).find(([p, q]) => !obstructed(p, q, e, boxes));
      if (routed) [start, end] = routed;
    }
    return { id: e.id, from: e.from, to: e.to, start, end };
  });

  return { width: cols * cellW, height: rows * cellH, cols, rows, boxes, edges: lines };
}

const obstructed = (p: Point, q: Point, e: ArchEdge, boxes: Map<string, NodeBox>) =>
  [...boxes.values()].some((box) => box.id !== e.from && box.id !== e.to && segmentHitsBox(p, q, box, EDGE_GAP));

/**
 * A point on the side of `box` that faces `toward` along one axis, just outside the box. It sits a quarter of
 * the side away from the middle, towards the other node, so it never meets the straight edges that end mid-side.
 */
function sidePoint(box: NodeBox, toward: NodeBox, axis: 'x' | 'y'): Point {
  if (axis === 'x') {
    return { x: box.x + Math.sign(toward.x - box.x) * (box.w / 2 + EDGE_GAP), y: box.y + Math.sign(toward.y - box.y) * (box.h / 4) };
  }
  return { x: box.x + Math.sign(toward.x - box.x) * (box.w / 4), y: box.y + Math.sign(toward.y - box.y) * (box.h / 2 + EDGE_GAP) };
}

/**
 * Side-to-side alternatives for a diagonal edge whose straight centre line would clip a node in between:
 * leave from a facing side and arrive at a facing side.
 */
function sideRoutes(a: NodeBox, b: NodeBox): [Point, Point][] {
  const combos: ['x' | 'y', 'x' | 'y'][] = [
    ['y', 'x'],
    ['x', 'y'],
    ['y', 'y'],
    ['x', 'x'],
  ];
  return combos
    .filter(([from, to]) => (from === 'x' ? a.x !== b.x : a.y !== b.y) && (to === 'x' ? a.x !== b.x : a.y !== b.y))
    .map(([from, to]) => [sidePoint(a, b, from), sidePoint(b, a, to)]);
}

/** A node box as percentages of the schematic, for positioning the HTML button laid over the SVG. */
export function boxPercent(box: NodeBox, layout: Pick<SchematicLayout, 'width' | 'height'>) {
  return {
    left: ((box.x - box.w / 2) / layout.width) * 100,
    top: ((box.y - box.h / 2) / layout.height) * 100,
    width: (box.w / layout.width) * 100,
    height: (box.h / layout.height) * 100,
  };
}

/** Nodes in the order a keyboard reaches them: column by column, the way the schematics read, top to bottom within a column. */
export function readingOrder(nodes: ArchNode[]): ArchNode[] {
  return [...nodes].sort((a, b) => a.col - b.col || a.row - b.row);
}

/* ---------- Checks used by the tests: no edge may cross another or run through a node it does not join. ---------- */

const cross = (o: Point, a: Point, b: Point) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);

/** True when two segments cross at a point inside both. */
export function segmentsCross(p1: Point, p2: Point, q1: Point, q2: Point): boolean {
  const d1 = cross(q1, q2, p1);
  const d2 = cross(q1, q2, p2);
  const d3 = cross(p1, p2, q1);
  const d4 = cross(p1, p2, q2);
  return d1 * d2 < 0 && d3 * d4 < 0;
}

/** True when the segment touches the box grown by `pad` (Liang-Barsky clipping). */
export function segmentHitsBox(p: Point, q: Point, box: NodeBox, pad = 0): boolean {
  const xmin = box.x - box.w / 2 - pad;
  const xmax = box.x + box.w / 2 + pad;
  const ymin = box.y - box.h / 2 - pad;
  const ymax = box.y + box.h / 2 + pad;
  const dx = q.x - p.x;
  const dy = q.y - p.y;
  let t0 = 0;
  let t1 = 1;
  const clips: [number, number][] = [
    [-dx, p.x - xmin],
    [dx, xmax - p.x],
    [-dy, p.y - ymin],
    [dy, ymax - p.y],
  ];
  for (const [den, num] of clips) {
    if (den === 0) {
      if (num < 0) return false;
      continue;
    }
    const t = num / den;
    if (den < 0) t0 = Math.max(t0, t);
    else t1 = Math.min(t1, t);
    if (t0 > t1) return false;
  }
  return true;
}
