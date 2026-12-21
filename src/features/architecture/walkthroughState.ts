import type { ArchEdge, ArchNode, ArchScenario, ArchStep, Walkthrough } from '@/data/types';

/*
 * The state of one walkthrough: which scenario, which step, and which node the reader has selected.
 * Stepping or switching scenario clears the selection, so the schematic always shows one thing at a time:
 * the current step, or the selected node and its connections.
 */

export interface WalkthroughState {
  scenario: number;
  step: number;
  selected: string | null;
}

export type WalkthroughAction =
  | { type: 'next' }
  | { type: 'previous' }
  | { type: 'restart' }
  | { type: 'scenario'; index: number }
  | { type: 'select'; node: string }
  | { type: 'clear' };

export const initialState: WalkthroughState = { scenario: 0, step: 0, selected: null };

export function walkthroughReducer(walkthrough: Walkthrough, state: WalkthroughState, action: WalkthroughAction): WalkthroughState {
  const steps = walkthrough.scenarios[state.scenario]?.steps.length ?? 0;
  switch (action.type) {
    case 'next':
      return state.step >= steps - 1 ? { ...state, selected: null } : { ...state, step: state.step + 1, selected: null };
    case 'previous':
      return state.step <= 0 ? { ...state, selected: null } : { ...state, step: state.step - 1, selected: null };
    case 'restart':
      return { ...state, step: 0, selected: null };
    case 'scenario':
      if (action.index < 0 || action.index >= walkthrough.scenarios.length || action.index === state.scenario) return state;
      return { scenario: action.index, step: 0, selected: null };
    case 'select':
      if (!walkthrough.nodes.some((n) => n.id === action.node)) return state;
      // Selecting the selected node again clears it, like a toggle.
      return { ...state, selected: state.selected === action.node ? null : action.node };
    case 'clear':
      return { ...state, selected: null };
  }
}

export const currentScenario = (w: Walkthrough, s: WalkthroughState): ArchScenario => w.scenarios[s.scenario] ?? w.scenarios[0];
export const currentStep = (w: Walkthrough, s: WalkthroughState): ArchStep => {
  const scenario = currentScenario(w, s);
  return scenario.steps[s.step] ?? scenario.steps[0];
};

export type NodeEmphasis = 'active' | 'selected' | 'related';

export interface Highlight {
  /** Nodes to emphasise and how; nodes not listed are drawn plainly. */
  nodes: Map<string, NodeEmphasis>;
  edges: Set<string>;
  /** What the emphasis shows. */
  source: 'step' | 'selection';
}

/** What the schematic emphasises: the selected node with its connections, or else the current step. */
export function highlightFor(w: Walkthrough, s: WalkthroughState): Highlight {
  if (s.selected) {
    const nodes = new Map<string, NodeEmphasis>([[s.selected, 'selected']]);
    const edges = new Set<string>();
    for (const e of w.edges) {
      if (e.from !== s.selected && e.to !== s.selected) continue;
      edges.add(e.id);
      const other = e.from === s.selected ? e.to : e.from;
      if (!nodes.has(other)) nodes.set(other, 'related');
    }
    return { nodes, edges, source: 'selection' };
  }
  const step = currentStep(w, s);
  return { nodes: new Map(step.nodes.map((id) => [id, 'active'])), edges: new Set(step.edges), source: 'step' };
}

export interface Connection {
  edge: ArchEdge;
  /** The node at the other end. */
  node: ArchNode;
  direction: 'in' | 'out';
}

/** A node's edges in the dataset's order, each with the node at its other end. */
export function connectionsOf(w: Walkthrough, nodeId: string): Connection[] {
  const byId = new Map(w.nodes.map((n) => [n.id, n]));
  return w.edges
    .filter((e) => e.from === nodeId || e.to === nodeId)
    .map((edge) => ({
      edge,
      node: byId.get(edge.from === nodeId ? edge.to : edge.from)!,
      direction: edge.from === nodeId ? 'out' : 'in',
    }));
}

/** The edges active in a step, with the nodes they join, for the text that accompanies the highlight. */
export function stepConnections(w: Walkthrough, step: ArchStep): { edge: ArchEdge; from: ArchNode; to: ArchNode }[] {
  const nodes = new Map(w.nodes.map((n) => [n.id, n]));
  const edges = new Map(w.edges.map((e) => [e.id, e]));
  return step.edges
    .map((id) => edges.get(id))
    .filter((e): e is ArchEdge => Boolean(e))
    .map((edge) => ({ edge, from: nodes.get(edge.from)!, to: nodes.get(edge.to)! }));
}

/** The labels of a step's active nodes, in the step's order. */
export function stepNodeLabels(w: Walkthrough, step: ArchStep): string[] {
  const nodes = new Map(w.nodes.map((n) => [n.id, n]));
  return step.nodes.map((id) => nodes.get(id)?.label).filter((l): l is string => Boolean(l));
}
