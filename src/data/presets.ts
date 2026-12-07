import { MarkerType } from '@xyflow/react';
import type { AppEdge, AppNode, GraphMode, GraphWorkspace } from '../types/graph';

export function getEdgeMarker(mode: GraphMode) {
  return mode === 'directed'
    ? { type: MarkerType.ArrowClosed, width: 18, height: 18 }
    : undefined;
}

export function applyModeToEdges(edges: AppEdge[], mode: GraphMode): AppEdge[] {
  const markerEnd = getEdgeMarker(mode);
  return edges.map((edge) => ({
    ...edge,
    markerEnd,
  }));
}

export function createEmptyWorkspace(id: string, name: string, mode: GraphMode = 'directed'): GraphWorkspace {
  return {
    id,
    name,
    mode,
    nodes: [],
    edges: [],
  };
}

export function createFordFulkersonPreset(id: string, name = 'Flow Network (Ford-Fulkerson)'): GraphWorkspace {
  const mode: GraphMode = 'directed';
  const markerEnd = getEdgeMarker(mode);

  const nodes: AppNode[] = [
    { id: 's', type: 'graphNode', position: { x: 60, y: 180 }, data: { name: 's', role: 'source' } },
    { id: 'a', type: 'graphNode', position: { x: 260, y: 70 }, data: { name: 'A', role: 'normal' } },
    { id: 'b', type: 'graphNode', position: { x: 260, y: 290 }, data: { name: 'B', role: 'normal' } },
    { id: 'c', type: 'graphNode', position: { x: 480, y: 70 }, data: { name: 'C', role: 'normal' } },
    { id: 'd', type: 'graphNode', position: { x: 480, y: 290 }, data: { name: 'D', role: 'normal' } },
    { id: 't', type: 'graphNode', position: { x: 680, y: 180 }, data: { name: 't', role: 'sink' } },
  ];

  const edges: AppEdge[] = [
    { id: 'e-s-a', source: 's', target: 'a', sourceHandle: 'right', targetHandle: 'left', type: 'labeledEdge', markerEnd, data: { lowerBound: 0, currentCapacity: 0, upperBound: 10 } },
    { id: 'e-s-b', source: 's', target: 'b', sourceHandle: 'right', targetHandle: 'left', type: 'labeledEdge', markerEnd, data: { lowerBound: 0, currentCapacity: 0, upperBound: 10 } },
    { id: 'e-a-b', source: 'a', target: 'b', sourceHandle: 'bottom', targetHandle: 'top', type: 'labeledEdge', markerEnd, data: { lowerBound: 0, currentCapacity: 0, upperBound: 2 } },
    { id: 'e-a-c', source: 'a', target: 'c', sourceHandle: 'right', targetHandle: 'left', type: 'labeledEdge', markerEnd, data: { lowerBound: 0, currentCapacity: 0, upperBound: 4 } },
    { id: 'e-a-d', source: 'a', target: 'd', sourceHandle: 'right', targetHandle: 'left', type: 'labeledEdge', markerEnd, data: { lowerBound: 0, currentCapacity: 0, upperBound: 8 } },
    { id: 'e-b-d', source: 'b', target: 'd', sourceHandle: 'right', targetHandle: 'left', type: 'labeledEdge', markerEnd, data: { lowerBound: 0, currentCapacity: 0, upperBound: 9 } },
    { id: 'e-d-c', source: 'd', target: 'c', sourceHandle: 'top', targetHandle: 'bottom', type: 'labeledEdge', markerEnd, data: { lowerBound: 0, currentCapacity: 0, upperBound: 6 } },
    { id: 'e-c-t', source: 'c', target: 't', sourceHandle: 'right', targetHandle: 'left', type: 'labeledEdge', markerEnd, data: { lowerBound: 0, currentCapacity: 0, upperBound: 10 } },
    { id: 'e-d-t', source: 'd', target: 't', sourceHandle: 'right', targetHandle: 'left', type: 'labeledEdge', markerEnd, data: { lowerBound: 0, currentCapacity: 0, upperBound: 10 } },
  ];

  return { id, name, mode, nodes, edges };
}

export function createHungarianPreset(id: string, name = 'Bipartite Matching (Hungarian)'): GraphWorkspace {
  const mode: GraphMode = 'undirected';

  const nodes: AppNode[] = [
    { id: 'w1', type: 'graphNode', position: { x: 120, y: 60 }, data: { name: 'W1', weight: '1', role: 'left' } },
    { id: 'w2', type: 'graphNode', position: { x: 120, y: 190 }, data: { name: 'W2', weight: '0', role: 'left' } },
    { id: 'w3', type: 'graphNode', position: { x: 120, y: 320 }, data: { name: 'W3', weight: '2', role: 'left' } },
    { id: 't1', type: 'graphNode', position: { x: 480, y: 60 }, data: { name: 'T1', weight: '0', role: 'right' } },
    { id: 't2', type: 'graphNode', position: { x: 480, y: 190 }, data: { name: 'T2', weight: '0', role: 'right' } },
    { id: 't3', type: 'graphNode', position: { x: 480, y: 320 }, data: { name: 'T3', weight: '0', role: 'right' } },
  ];

  const edges: AppEdge[] = [
    { id: 'e-w1-t1', source: 'w1', target: 't1', sourceHandle: 'right', targetHandle: 'left', type: 'labeledEdge', data: { price: 4 } },
    { id: 'e-w1-t2', source: 'w1', target: 't2', sourceHandle: 'right', targetHandle: 'left', type: 'labeledEdge', data: { price: 1 } },
    { id: 'e-w1-t3', source: 'w1', target: 't3', sourceHandle: 'right', targetHandle: 'left', type: 'labeledEdge', data: { price: 3 } },
    { id: 'e-w2-t1', source: 'w2', target: 't1', sourceHandle: 'right', targetHandle: 'left', type: 'labeledEdge', data: { price: 2 } },
    { id: 'e-w2-t2', source: 'w2', target: 't2', sourceHandle: 'right', targetHandle: 'left', type: 'labeledEdge', data: { price: 0 } },
    { id: 'e-w2-t3', source: 'w2', target: 't3', sourceHandle: 'right', targetHandle: 'left', type: 'labeledEdge', data: { price: 5 } },
    { id: 'e-w3-t1', source: 'w3', target: 't1', sourceHandle: 'right', targetHandle: 'left', type: 'labeledEdge', data: { price: 3 } },
    { id: 'e-w3-t2', source: 'w3', target: 't2', sourceHandle: 'right', targetHandle: 'left', type: 'labeledEdge', data: { price: 2 } },
    { id: 'e-w3-t3', source: 'w3', target: 't3', sourceHandle: 'right', targetHandle: 'left', type: 'labeledEdge', data: { price: 2 } },
  ];

  return { id, name, mode, nodes, edges };
}
