import { describe, expect, it } from 'vitest';

import {
  connectionsOf,
  currentStep,
  highlightFor,
  initialState,
  stepConnections,
  stepNodeLabels,
  walkthroughReducer,
  type WalkthroughAction,
  type WalkthroughState,
} from '../walkthroughState';
import { walkthroughs } from '../walkthroughs';

const roundhouse = walkthroughs.get('projects:roundhouse')!;
const run = (actions: WalkthroughAction[], from: WalkthroughState = initialState) =>
  actions.reduce((s, a) => walkthroughReducer(roundhouse, s, a), from);

describe('walkthroughReducer', () => {
  it('steps forward and stops at the last step', () => {
    const steps = roundhouse.scenarios[0].steps.length;
    const end = run(Array.from({ length: steps + 3 }, () => ({ type: 'next' }) as const));
    expect(end.step).toBe(steps - 1);
  });

  it('steps back and stops at the first step', () => {
    expect(run([{ type: 'next' }, { type: 'next' }, { type: 'previous' }]).step).toBe(1);
    expect(run([{ type: 'previous' }, { type: 'previous' }]).step).toBe(0);
  });

  it('restarts the current scenario', () => {
    const s = run([{ type: 'scenario', index: 2 }, { type: 'next' }, { type: 'next' }, { type: 'restart' }]);
    expect(s).toEqual({ scenario: 2, step: 0, selected: null });
  });

  it('switches scenario at its first step and ignores unknown scenarios', () => {
    const s = run([{ type: 'next' }, { type: 'scenario', index: 1 }]);
    expect(s).toEqual({ scenario: 1, step: 0, selected: null });
    expect(run([{ type: 'scenario', index: 99 }], s)).toBe(s);
    // Pressing the scenario already shown keeps the reader's place.
    const midway = run([{ type: 'scenario', index: 0 }, { type: 'next' }]);
    expect(run([{ type: 'scenario', index: 0 }], midway)).toBe(midway);
    expect(run([{ type: 'scenario', index: -1 }], s)).toBe(s);
  });

  it('toggles a selection and clears it on any step change', () => {
    const selected = run([{ type: 'select', node: 'booter' }]);
    expect(selected.selected).toBe('booter');
    expect(run([{ type: 'select', node: 'booter' }], selected).selected).toBeNull();
    expect(run([{ type: 'select', node: 'pool' }], selected).selected).toBe('pool');
    for (const type of ['next', 'previous', 'restart', 'clear'] as const) expect(run([{ type }], selected).selected).toBeNull();
    expect(run([{ type: 'select', node: 'nope' }], selected)).toBe(selected);
  });
});

describe('highlightFor', () => {
  it('shows the current step', () => {
    const s = run([{ type: 'next' }]);
    const step = currentStep(roundhouse, s);
    const h = highlightFor(roundhouse, s);
    expect(h.source).toBe('step');
    expect([...h.nodes.keys()]).toEqual(step.nodes);
    expect([...h.nodes.values()].every((v) => v === 'active')).toBe(true);
    expect([...h.edges]).toEqual(step.edges);
  });

  it('shows a selected node with its neighbours and edges instead', () => {
    const h = highlightFor(roundhouse, run([{ type: 'select', node: 'booter' }]));
    expect(h.source).toBe('selection');
    expect(h.nodes.get('booter')).toBe('selected');
    expect(Object.fromEntries(h.nodes)).toEqual({ booter: 'selected', manager: 'related', templates: 'related', vmm: 'related' });
    expect([...h.edges].sort()).toEqual(['booter-templates', 'booter-vmm', 'manager-booter']);
  });
});

describe('connections', () => {
  it('lists a node’s edges with direction and the node at the other end', () => {
    const c = connectionsOf(roundhouse, 'manager');
    expect(c.map((x) => [x.direction, x.node.id, x.edge.label ?? ''])).toEqual([
      ['in', 'admission', ''],
      ['out', 'pool', 'claim'],
      ['out', 'booter', 'restore'],
      ['out', 'guest', 'vsock'],
    ]);
  });

  it('names a step’s nodes and edges in order', () => {
    const step = roundhouse.scenarios[0].steps[2];
    expect(stepNodeLabels(roundhouse, step)).toEqual(['Sandbox manager', 'Booter', 'Templates']);
    expect(stepConnections(roundhouse, step).map((c) => `${c.from.id}>${c.to.id}`)).toEqual(['manager>booter', 'booter>templates']);
  });
});

// Every step of every walkthrough must be reachable by stepping, and highlight exactly what its data names.
describe.each([...walkthroughs.values()].map((w) => [w.id, w] as const))('%s steps', (_id, w) => {
  it('reaches every step of every scenario with Next', () => {
    w.scenarios.forEach((scenario, index) => {
      let s = walkthroughReducer(w, initialState, { type: 'scenario', index });
      for (let k = 0; k < scenario.steps.length; k++) {
        expect(currentStep(w, s)).toBe(scenario.steps[k]);
        const h = highlightFor(w, s);
        expect([...h.nodes.keys()]).toEqual(scenario.steps[k].nodes);
        expect([...h.edges]).toEqual(scenario.steps[k].edges);
        s = walkthroughReducer(w, s, { type: 'next' });
      }
      expect(s.step).toBe(scenario.steps.length - 1);
    });
  });
});
