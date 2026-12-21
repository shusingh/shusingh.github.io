import { describe, expect, it } from 'vitest';

import type { Walkthrough } from '@/data/types';

import {
  CELL_H,
  CELL_W,
  EDGE_GAP,
  exitPoint,
  GEOMETRY,
  layoutSchematic,
  NODE_H,
  NODE_W,
  readingOrder,
  segmentHitsBox,
  segmentsCross,
  boxPercent,
} from '../layout';
import { walkthroughs } from '../walkthroughs';

const all = [...walkthroughs.values()];

const tiny: Pick<Walkthrough, 'nodes' | 'edges'> = {
  nodes: [
    { id: 'a', label: 'A', kind: 'service', col: 2, row: 1, responsibility: '', source: 'x' },
    { id: 'b', label: 'B', kind: 'service', col: 3, row: 1, responsibility: '', source: 'x' },
    { id: 'c', label: 'C', kind: 'store', col: 3, row: 2, responsibility: '', source: 'x' },
  ],
  edges: [
    { id: 'ab', from: 'a', to: 'b' },
    { id: 'ba', from: 'b', to: 'a' },
    { id: 'bc', from: 'b', to: 'c' },
  ],
};

describe('layoutSchematic', () => {
  it('draws only the columns and rows in use', () => {
    const layout = layoutSchematic(tiny);
    expect(layout.cols).toBe(2);
    expect(layout.rows).toBe(2);
    expect(layout.width).toBe(2 * CELL_W);
    expect(layout.height).toBe(2 * CELL_H);
    expect(layout.boxes.get('a')).toMatchObject({ x: CELL_W / 2, y: CELL_H / 2, w: NODE_W, h: NODE_H });
    expect(layout.boxes.get('c')).toMatchObject({ x: 1.5 * CELL_W, y: 1.5 * CELL_H });
  });

  it('ends an edge just outside both boxes', () => {
    const layout = layoutSchematic(tiny);
    const bc = layout.edges.find((e) => e.id === 'bc')!;
    expect(bc.start).toEqual({ x: 1.5 * CELL_W, y: CELL_H / 2 + NODE_H / 2 + EDGE_GAP });
    expect(bc.end).toEqual({ x: 1.5 * CELL_W, y: 1.5 * CELL_H - NODE_H / 2 - EDGE_GAP });
  });

  it('offsets two edges between the same nodes to opposite sides', () => {
    const layout = layoutSchematic(tiny);
    const ab = layout.edges.find((e) => e.id === 'ab')!;
    const ba = layout.edges.find((e) => e.id === 'ba')!;
    expect(ab.start.y).not.toBe(ba.start.y);
    expect(Math.abs(ab.start.y - ba.start.y)).toBeGreaterThanOrEqual(12);
    expect(ab.start.x).toBeLessThan(ab.end.x);
    expect(ba.start.x).toBeGreaterThan(ba.end.x);
  });

  it('gives button positions as percentages of the schematic', () => {
    const layout = layoutSchematic(tiny);
    const p = boxPercent(layout.boxes.get('a')!, layout);
    expect(p.left).toBeCloseTo(((CELL_W - NODE_W) / 2 / layout.width) * 100);
    expect(p.width).toBeCloseTo((NODE_W / layout.width) * 100);
    expect(p.top + p.height).toBeLessThanOrEqual(100);
  });
});

describe('reading top to bottom', () => {
  it('transposes the grid, so the flow runs down in the same order', () => {
    const { cellW, cellH, nodeW, nodeH } = GEOMETRY.down;
    const layout = layoutSchematic(tiny, 'down');
    expect(layout.cols).toBe(2);
    expect(layout.rows).toBe(2);
    expect(layout.width).toBe(2 * cellW);
    expect(layout.height).toBe(2 * cellH);
    // a (2,1) and b (3,1) share the dataset's row 1, so they share a column, a above b; c (3,2) sits beside b.
    expect(layout.boxes.get('a')).toMatchObject({ x: cellW / 2, y: cellH / 2, w: nodeW, h: nodeH });
    expect(layout.boxes.get('b')).toMatchObject({ x: cellW / 2, y: 1.5 * cellH });
    expect(layout.boxes.get('c')).toMatchObject({ x: 1.5 * cellW, y: 1.5 * cellH });
  });

  it('leaves no empty column for a row the dataset does not use', () => {
    // The EU DSA pipeline uses rows 0, 1 and 3.
    expect(layoutSchematic(walkthroughs.get('work:eu-dsa-pipeline')!, 'down').cols).toBe(3);
  });

  it('uses at most four columns for every walkthrough', () => {
    for (const w of all) expect(layoutSchematic(w, 'down').cols, w.id).toBeLessThanOrEqual(4);
  });
});

describe('side routes', () => {
  it('moves a diagonal edge to facing sides when its centre line would clip a node in between', () => {
    // Acquire (1,1) to DynamoDB (2,3) passes the corner of Release compensation (2,2) on a centre line.
    const layout = layoutSchematic(walkthroughs.get('work:disco-ta')!);
    const acquire = layout.boxes.get('acquire')!;
    const store = layout.boxes.get('store')!;
    const edge = layout.edges.find((e) => e.id === 'acquire-store')!;
    expect(edge.start).toEqual({ x: acquire.x + NODE_W / 4, y: acquire.y + NODE_H / 2 + EDGE_GAP });
    expect(edge.end).toEqual({ x: store.x - NODE_W / 2 - EDGE_GAP, y: store.y - NODE_H / 4 });
    // It no longer meets the stale-lock cleanup edge, which arrives at the middle of the same side.
    const cleanup = layout.edges.find((e) => e.id === 'cleanup-store')!;
    expect(Math.hypot(cleanup.end.x - edge.end.x, cleanup.end.y - edge.end.y)).toBeGreaterThan(NODE_H / 8);
  });
});

describe('exitPoint', () => {
  const box = { id: 'x', x: 0, y: 0, w: 100, h: 40 };
  it('leaves through the side the target lies beyond', () => {
    expect(exitPoint(box, { x: 500, y: 0 })).toEqual({ x: 50, y: 0 });
    expect(exitPoint(box, { x: 0, y: -300 })).toEqual({ x: 0, y: -20 });
    expect(exitPoint(box, { x: 100, y: 100 }, 0)).toEqual({ x: 20, y: 20 });
  });
  it('grows the box by the padding', () => {
    expect(exitPoint(box, { x: -500, y: 0 }, 5)).toEqual({ x: -55, y: 0 });
  });
});

describe('readingOrder', () => {
  it('goes column by column, top to bottom within a column', () => {
    expect(readingOrder(tiny.nodes).map((n) => n.id)).toEqual(['a', 'b', 'c']);
    const roundhouse = walkthroughs.get('projects:roundhouse')!;
    expect(readingOrder(roundhouse.nodes).map((n) => n.id)).toEqual(['agents', 'api', 'admission', 'pool', 'manager', 'templates', 'booter', 'guest', 'vmm']);
  });
});

describe('segment checks', () => {
  it('detects a proper crossing and ignores shared ends', () => {
    expect(segmentsCross({ x: 0, y: 0 }, { x: 10, y: 10 }, { x: 0, y: 10 }, { x: 10, y: 0 })).toBe(true);
    expect(segmentsCross({ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 })).toBe(false);
  });
  it('detects a segment through a box', () => {
    const box = { id: 'x', x: 50, y: 50, w: 20, h: 20 };
    expect(segmentHitsBox({ x: 0, y: 50 }, { x: 100, y: 50 }, box)).toBe(true);
    expect(segmentHitsBox({ x: 0, y: 0 }, { x: 100, y: 0 }, box)).toBe(false);
    expect(segmentHitsBox({ x: 0, y: 0 }, { x: 100, y: 0 }, box, 45)).toBe(true);
  });
});

// The schematics are drawn with straight edges, so every walkthrough must lay out cleanly as drawn, either way round.
describe.each(all.flatMap((w) => (['across', 'down'] as const).map((o) => [w.id, o, w] as const)))('%s schematic, %s', (_id, orientation, w) => {
  const layout = layoutSchematic(w, orientation);

  it('places every node in its own cell inside the drawing', () => {
    const cells = new Set(w.nodes.map((n) => `${n.col},${n.row}`));
    expect(cells.size).toBe(w.nodes.length);
    for (const box of layout.boxes.values()) {
      expect(box.x - box.w / 2).toBeGreaterThanOrEqual(0);
      expect(box.y - box.h / 2).toBeGreaterThanOrEqual(0);
      expect(box.x + box.w / 2).toBeLessThanOrEqual(layout.width);
      expect(box.y + box.h / 2).toBeLessThanOrEqual(layout.height);
    }
  });

  it('draws every edge with a visible length', () => {
    for (const e of layout.edges) expect(Math.hypot(e.end.x - e.start.x, e.end.y - e.start.y), e.id).toBeGreaterThan(20);
  });

  it('never runs an edge through a node it does not join', () => {
    for (const e of layout.edges) {
      for (const box of layout.boxes.values()) {
        if (box.id === e.from || box.id === e.to) continue;
        expect(segmentHitsBox(e.start, e.end, box, 4), `${e.id} through ${box.id}`).toBe(false);
      }
    }
  });

  it('never ends two edges at the same point', () => {
    const ends = layout.edges.flatMap((e) => [
      { id: `${e.id} start`, p: e.start },
      { id: `${e.id} end`, p: e.end },
    ]);
    for (let i = 0; i < ends.length; i++) {
      for (let j = i + 1; j < ends.length; j++) {
        const d = Math.hypot(ends[i].p.x - ends[j].p.x, ends[i].p.y - ends[j].p.y);
        expect(d, `${ends[i].id} meets ${ends[j].id}`).toBeGreaterThan(6);
      }
    }
  });

  it('never crosses two edges', () => {
    for (let i = 0; i < layout.edges.length; i++) {
      for (let j = i + 1; j < layout.edges.length; j++) {
        const a = layout.edges[i];
        const b = layout.edges[j];
        expect(segmentsCross(a.start, a.end, b.start, b.end), `${a.id} x ${b.id}`).toBe(false);
      }
    }
  });
});
