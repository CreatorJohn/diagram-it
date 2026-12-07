import type { Edge, Node } from '@xyflow/react';

export type GraphMode = 'directed' | 'undirected';

export type NodeRole = 'normal' | 'source' | 'sink' | 'left' | 'right';

export interface GraphNodeData extends Record<string, unknown> {
  /** Vertex name displayed inside the node (e.g. s, t, A, W1) */
  name: string;
  /** Optional balance or dual weight displayed next to the vertex */
  weight?: string;
  role: NodeRole;
}

export type EdgeNumericValue = number | 'inf' | '-inf';

export interface GraphEdgeData extends Record<string, unknown> {
  lowerBound?: EdgeNumericValue;
  currentCapacity?: EdgeNumericValue;
  upperBound?: EdgeNumericValue;
  price?: EdgeNumericValue;
  /** Optional offset when an opposite edge exists (helpful for residual graphs) */
  curveOffset?: number;
  /** Whether this edge is highlighted as part of a path */
  highlighted?: boolean;
}

export type AppNode = Node<GraphNodeData, 'graphNode'>;
export type AppEdge = Edge<GraphEdgeData, 'labeledEdge'>;

export interface GraphWorkspace {
  id: string;
  name: string;
  mode: GraphMode;
  highlightMode?: boolean;
  nodes: AppNode[];
  edges: AppEdge[];
}

export const ROLE_OPTIONS: { value: NodeRole; label: string }[] = [
  { value: 'normal', label: 'Normal' },
  { value: 'source', label: 'Source (s)' },
  { value: 'sink', label: 'Sink (t)' },
  { value: 'left', label: 'Bipartite Left' },
  { value: 'right', label: 'Bipartite Right' },
];

export function parseEdgeNumericValue(raw: string): {
  valid: boolean;
  value?: EdgeNumericValue;
} {
  const trimmed = raw.trim();
  if (trimmed === '') return { valid: true, value: undefined };

  const lower = trimmed.toLowerCase();
  if (lower === '\\infty' || lower === '∞' || lower === 'inf' || lower === 'infinity' || lower === '+\\infty' || lower === '+∞' || lower === '+inf' || lower === '+infinity') {
    return { valid: true, value: 'inf' };
  }
  if (lower === '-\\infty' || lower === '-∞' || lower === '-inf' || lower === '-infinity') {
    return { valid: true, value: '-inf' };
  }

  const n = Number(trimmed);
  return Number.isFinite(n) ? { valid: true, value: n } : { valid: false };
}

export function formatEdgeNumericValue(val?: EdgeNumericValue): string {
  if (val === undefined) return '-';
  if (val === 'inf') return '∞';
  if (val === '-inf') return '-∞';
  return String(val);
}

export function edgeNumericValueToInput(val?: EdgeNumericValue): string {
  if (val === undefined) return '';
  if (val === 'inf') return '∞';
  if (val === '-inf') return '-∞';
  return String(val);
}

export function toComparableEdgeNumber(val: EdgeNumericValue): number {
  if (val === 'inf') return Infinity;
  if (val === '-inf') return -Infinity;
  return val;
}

export function negateEdgeValue(val?: EdgeNumericValue): EdgeNumericValue | undefined {
  if (val === undefined) return undefined;
  if (val === 'inf') return '-inf';
  if (val === '-inf') return 'inf';
  return val === 0 ? 0 : -val;
}

export function subtractEdgeValues(
  a?: EdgeNumericValue,
  b?: EdgeNumericValue,
): EdgeNumericValue | undefined {
  if (a === undefined) return undefined;
  if (b === undefined) return a;
  if (typeof a === 'number' && typeof b === 'number') {
    return a - b;
  }
  const diff = toComparableEdgeNumber(a) - toComparableEdgeNumber(b);
  if (diff === Infinity) return 'inf';
  if (diff === -Infinity) return '-inf';
  return Number.isFinite(diff) ? diff : undefined;
}

export function reverseDirectedEdge(edge: AppEdge): AppEdge {
  const nextPrice = negateEdgeValue(edge.data?.price);
  const nextCapacity = subtractEdgeValues(
    edge.data?.currentCapacity,
    edge.data?.lowerBound,
  );
  return {
    ...edge,
    source: edge.target,
    target: edge.source,
    sourceHandle: edge.targetHandle,
    targetHandle: edge.sourceHandle,
    data: {
      ...edge.data,
      price: nextPrice,
      currentCapacity: nextCapacity,
    },
  };
}
