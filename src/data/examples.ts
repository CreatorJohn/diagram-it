import type { AppEdge, AppNode, GraphMode, GraphWorkspace } from '../types/graph';
import { applyModeToEdges } from './presets';

interface RawExampleJson {
  name?: string;
  mode?: GraphMode;
  nodes?: AppNode[];
  edges?: AppEdge[];
}

export interface ExampleGraph {
  key: string;
  name: string;
  mode: GraphMode;
  nodes: AppNode[];
  edges: AppEdge[];
}

const rawModules = import.meta.glob<RawExampleJson>('../../examples/*.json', {
  eager: true,
  import: 'default',
});

export const EXAMPLE_GRAPHS: ExampleGraph[] = Object.entries(rawModules)
  .map(([path, raw]) => {
    const fileName = path.split('/').pop()?.replace(/\.json$/i, '') ?? 'Example';
    const mode: GraphMode = raw.mode === 'undirected' ? 'undirected' : 'directed';
    const nodes = Array.isArray(raw.nodes) ? raw.nodes : [];
    const edges = applyModeToEdges(Array.isArray(raw.edges) ? raw.edges : [], mode);
    return {
      key: path,
      name: raw.name?.trim() || fileName,
      mode,
      nodes,
      edges,
    };
  })
  .sort((a, b) => a.name.localeCompare(b.name));

export function createWorkspaceFromExample(
  example: ExampleGraph,
  id: string,
): GraphWorkspace {
  return {
    id,
    name: example.name,
    mode: example.mode,
    nodes: structuredClone(example.nodes),
    edges: structuredClone(example.edges),
  };
}
