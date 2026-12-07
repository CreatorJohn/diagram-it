import {
  addEdge,
  reconnectEdge,
  type Connection,
  type EdgeMouseHandler,
  type OnEdgesChange,
  type OnNodesChange,
} from '@xyflow/react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AddElementDialog, type AddDialogKind } from './components/AddElementDialog';
import { ExamplesMenu } from './components/ExamplesMenu';
import { GraphCanvas } from './components/GraphCanvas';
import { ImportGraphDialog } from './components/ImportGraphDialog';
import { InspectorPanel } from './components/InspectorPanel';
import {
  createWorkspaceFromExample,
  type ExampleGraph,
} from './data/examples';
import {
  applyModeToEdges,
  createEmptyWorkspace,
  createFordFulkersonPreset,
  getEdgeMarker,
} from './data/presets';
import {
  reverseDirectedEdge,
  type AppEdge,
  type AppNode,
  type GraphEdgeData,
  type GraphMode,
  type GraphWorkspace,
  type NodeRole,
} from './types/graph';

const STORAGE_KEY = 'diagram-it:boards:v1';

function makeId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}

function loadSavedBoard(): { workspaces: GraphWorkspace[]; activeId: string } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { workspaces: [createFordFulkersonPreset('ws-1')], activeId: 'ws-1' };
    }
    const parsed = JSON.parse(raw) as {
      workspaces?: unknown;
      activeId?: unknown;
    };
    if (!Array.isArray(parsed.workspaces) || parsed.workspaces.length === 0) {
      return { workspaces: [createFordFulkersonPreset('ws-1')], activeId: 'ws-1' };
    }
    const valid = parsed.workspaces.every(
      (w): w is GraphWorkspace =>
        typeof w === 'object' &&
        w !== null &&
        typeof (w as GraphWorkspace).id === 'string' &&
        typeof (w as GraphWorkspace).name === 'string' &&
        ((w as GraphWorkspace).mode === 'directed' || (w as GraphWorkspace).mode === 'undirected') &&
        Array.isArray((w as GraphWorkspace).nodes) &&
        Array.isArray((w as GraphWorkspace).edges),
    );
    if (!valid) {
      return { workspaces: [createFordFulkersonPreset('ws-1')], activeId: 'ws-1' };
    }
    const workspaces = parsed.workspaces;
    const activeId =
      typeof parsed.activeId === 'string' && workspaces.some((w) => w.id === parsed.activeId)
        ? parsed.activeId
        : workspaces[0].id;
    return { workspaces, activeId };
  } catch {
    return { workspaces: [createFordFulkersonPreset('ws-1')], activeId: 'ws-1' };
  }
}

export function App() {
  const [initialBoard] = useState(loadSavedBoard);
  const [workspaces, setWorkspaces] = useState<GraphWorkspace[]>(initialBoard.workspaces);
  const [activeId, setActiveId] = useState<string>(initialBoard.activeId);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          version: 1,
          activeId,
          workspaces,
        }),
      );
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }, [workspaces, activeId]);
  const [addDialogKind, setAddDialogKind] = useState<AddDialogKind>(null);
  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const getCenterRef = useRef<() => { x: number; y: number }>(() => ({ x: 200, y: 200 }));

  const handleRegisterCenterGetter = useCallback((getter: () => { x: number; y: number }) => {
    getCenterRef.current = getter;
  }, []);

  const activeWorkspace = useMemo(
    () => workspaces.find((w) => w.id === activeId) ?? workspaces[0],
    [workspaces, activeId],
  );

  const updateActiveWorkspace = useCallback(
    (updater: (ws: GraphWorkspace) => GraphWorkspace) => {
      setWorkspaces((prev) =>
        prev.map((ws) => (ws.id === activeWorkspace.id ? updater(ws) : ws)),
      );
    },
    [activeWorkspace.id],
  );

  const handleNodesChange: OnNodesChange<AppNode> = useCallback(
    (changes) => {
      updateActiveWorkspace((ws) => ({
        ...ws,
        nodes: changes.applyTo(ws.nodes),
      }));
    },
    [updateActiveWorkspace],
  );

  const handleEdgesChange: OnEdgesChange<AppEdge> = useCallback(
    (changes) => {
      updateActiveWorkspace((ws) => ({
        ...ws,
        edges: changes.applyTo(ws.edges),
      }));
    },
    [updateActiveWorkspace],
  );

  const handleConnect = useCallback(
    (connection: Connection) => {
      updateActiveWorkspace((ws) => {
        const hasOpposite = ws.edges.some(
          (e) => e.source === connection.target && e.target === connection.source,
        );
        const newEdge: AppEdge = {
          id: makeId('edge'),
          source: connection.source,
          target: connection.target,
          sourceHandle: connection.sourceHandle,
          targetHandle: connection.targetHandle,
          type: 'labeledEdge',
          markerEnd: getEdgeMarker(ws.mode),
          data:
            ws.mode === 'directed'
              ? { currentCapacity: 0, upperBound: 1, curveOffset: hasOpposite ? 28 : 0 }
              : { price: 1, curveOffset: hasOpposite ? 28 : 0 },
        };
        return {
          ...ws,
          edges: addEdge(newEdge, ws.edges),
        };
      });
    },
    [updateActiveWorkspace],
  );

  const handleReconnect = useCallback(
    (oldEdge: AppEdge, newConnection: Connection) => {
      updateActiveWorkspace((ws) => ({
        ...ws,
        edges: reconnectEdge(oldEdge, newConnection, ws.edges),
      }));
    },
    [updateActiveWorkspace],
  );

  const handleModeChange = (mode: GraphMode) => {
    updateActiveWorkspace((ws) => ({
      ...ws,
      mode,
      edges: applyModeToEdges(ws.edges, mode),
    }));
  };

  const handleCloneGraph = () => {
    const selectedNodes = activeWorkspace.nodes.filter((n) => n.selected);
    if (selectedNodes.length === 0) return;

    const minY = Math.min(...selectedNodes.map((n) => n.position.y));
    const maxY = Math.max(...selectedNodes.map((n) => n.position.y));
    const offsetY = Math.max(160, maxY - minY + 140);

    const nodeIdMap = new Map<string, string>();
    const clonedNodes: AppNode[] = selectedNodes.map((n) => {
      const newId = makeId('node');
      nodeIdMap.set(n.id, newId);
      return {
        ...structuredClone(n),
        id: newId,
        position: { x: n.position.x, y: n.position.y + offsetY },
        selected: true,
      };
    });

    const clonedEdges: AppEdge[] = activeWorkspace.edges.flatMap((e) => {
      const source = nodeIdMap.get(e.source);
      const target = nodeIdMap.get(e.target);
      if (!source || !target) return [];
      return [
        {
          ...structuredClone(e),
          id: makeId('edge'),
          source,
          target,
          selected: false,
        },
      ];
    });

    updateActiveWorkspace((ws) => ({
      ...ws,
      nodes: [...ws.nodes.map((n) => ({ ...n, selected: false })), ...clonedNodes],
      edges: [...ws.edges.map((e) => ({ ...e, selected: false })), ...clonedEdges],
    }));
  };

  const handleNewBlank = () => {
    const id = makeId('ws');
    const blank = createEmptyWorkspace(id, `Graph ${workspaces.length + 1}`, activeWorkspace.mode);
    setWorkspaces((prev) => [...prev, blank]);
    setActiveId(id);
  };

  const handleOpenExample = (example: ExampleGraph) => {
    const id = makeId('ws');
    const ws = createWorkspaceFromExample(example, id);
    setWorkspaces((prev) => [...prev, ws]);
    setActiveId(id);
  };

  const handleCloseWorkspace = (id: string) => {
    if (workspaces.length <= 1) return;
    setWorkspaces((prev) => {
      const next = prev.filter((w) => w.id !== id);
      if (activeId === id) {
        setActiveId(next[0].id);
      }
      return next;
    });
  };

  const handleAddVertex = (name: string, weight: string | undefined, role: NodeRole) => {
    const position = getCenterRef.current();
    const newNode: AppNode = {
      id: makeId('node'),
      type: 'graphNode',
      position,
      data: { name, weight, role },
    };
    updateActiveWorkspace((ws) => ({
      ...ws,
      nodes: [...ws.nodes, newNode],
    }));
  };

  const handleUpdateNode = (id: string, patch: Partial<AppNode['data']>) => {
    updateActiveWorkspace((ws) => ({
      ...ws,
      nodes: ws.nodes.map((n) =>
        n.id === id ? { ...n, data: { ...n.data, ...patch } } : n,
      ),
    }));
  };

  const handleDeleteNode = (id: string) => {
    updateActiveWorkspace((ws) => ({
      ...ws,
      nodes: ws.nodes.filter((n) => n.id !== id),
      edges: ws.edges.filter((e) => e.source !== id && e.target !== id),
    }));
  };

  const handleAddEdge = (
    source: string,
    target: string,
    data: Omit<GraphEdgeData, 'curveOffset'>,
  ) => {
    updateActiveWorkspace((ws) => {
      const hasOpposite = ws.edges.some(
        (e) => e.source === target && e.target === source,
      );
      const newEdge: AppEdge = {
        id: makeId('edge'),
        source,
        target,
        sourceHandle: 'right',
        targetHandle: 'left',
        type: 'labeledEdge',
        markerEnd: getEdgeMarker(ws.mode),
        data: {
          ...data,
          curveOffset: hasOpposite ? 28 : 0,
        },
      };
      return {
        ...ws,
        edges: [...ws.edges, newEdge],
      };
    });
  };

  const handleUpdateEdge = (id: string, patch: Partial<AppEdge['data']>) => {
    updateActiveWorkspace((ws) => ({
      ...ws,
      edges: ws.edges.map((e) =>
        e.id === id
          ? {
              ...e,
              data: {
                ...e.data,
                ...patch,
              },
            }
          : e,
      ),
    }));
  };

  const handleReverseEdge = (id: string) => {
    updateActiveWorkspace((ws) => ({
      ...ws,
      edges: ws.edges.map((e) => (e.id === id ? reverseDirectedEdge(e) : e)),
    }));
  };

  const handleReverseSelectedEdges = () => {
    if (activeWorkspace.mode !== 'directed') return;
    const selectedEdgeIds = new Set(
      activeWorkspace.edges.filter((e) => e.selected).map((e) => e.id),
    );
    const selectedNodeIds = new Set(
      activeWorkspace.nodes.filter((n) => n.selected).map((n) => n.id),
    );

    const shouldSwapEdge = (e: AppEdge) => {
      if (selectedEdgeIds.size > 0) return selectedEdgeIds.has(e.id);
      if (selectedNodeIds.size > 0) {
        return selectedNodeIds.has(e.source) && selectedNodeIds.has(e.target);
      }
      return false;
    };

    updateActiveWorkspace((ws) => ({
      ...ws,
      edges: ws.edges.map((e) => (shouldSwapEdge(e) ? reverseDirectedEdge(e) : e)),
    }));
  };

  const handleDeleteEdge = (id: string) => {
    updateActiveWorkspace((ws) => ({
      ...ws,
      edges: ws.edges.filter((e) => e.id !== id),
    }));
  };

  const handleToggleHighlightMode = useCallback(() => {
    updateActiveWorkspace((ws) => {
      const nextMode = !ws.highlightMode;
      return {
        ...ws,
        highlightMode: nextMode,
        edges: nextMode
          ? ws.edges
          : ws.edges.map((e) => ({
              ...e,
              data: { ...e.data, highlighted: false },
            })),
      };
    });
  }, [updateActiveWorkspace]);

  const handleImportWorkspace = useCallback((workspace: GraphWorkspace) => {
    setWorkspaces((prev) => [...prev, workspace]);
    setActiveId(workspace.id);
  }, []);

  const handleImportBoard = useCallback((importedWorkspaces: GraphWorkspace[], importedActiveId?: string) => {
    setWorkspaces(importedWorkspaces);
    const nextActive =
      importedActiveId && importedWorkspaces.some((w) => w.id === importedActiveId)
        ? importedActiveId
        : importedWorkspaces[0].id;
    setActiveId(nextActive);
  }, []);

  const handleExportBoard = () => {
    const payload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      activeId: activeWorkspace.id,
      workspaces: workspaces.map((ws) => ({
        ...ws,
        nodes: ws.nodes.map((n) => ({ ...n, selected: false })),
        edges: ws.edges.map((e) => ({ ...e, selected: false })),
      })),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `diagram-it-board-${new Date().toISOString().slice(0, 10)}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (addDialogKind !== null || importDialogOpen) return;

      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      const key = e.key.toLowerCase();
      if (key === 'v') {
        e.preventDefault();
        setAddDialogKind('vertex');
      } else if (key === 'e') {
        if (activeWorkspace.nodes.length > 0) {
          e.preventDefault();
          setAddDialogKind('edge');
        }
      } else if (key === 'h') {
        e.preventDefault();
        handleToggleHighlightMode();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [addDialogKind, importDialogOpen, activeWorkspace.nodes.length, handleToggleHighlightMode]);

  const handleEdgeClick: EdgeMouseHandler<AppEdge> = useCallback(
    (_event, edge) => {
      if (!activeWorkspace.highlightMode) return;
      updateActiveWorkspace((ws) => ({
        ...ws,
        edges: ws.edges.map((e) =>
          e.id === edge.id
            ? {
                ...e,
                data: {
                  ...e.data,
                  highlighted: !e.data?.highlighted,
                },
              }
            : e,
        ),
      }));
    },
    [activeWorkspace.highlightMode, updateActiveWorkspace],
  );

  const selectedNodeCount = useMemo(
    () => activeWorkspace.nodes.filter((n) => n.selected).length,
    [activeWorkspace.nodes],
  );

  const hasSwappableSelection = useMemo(() => {
    if (activeWorkspace.edges.some((e) => e.selected)) return true;
    if (selectedNodeCount < 2) return false;
    const selectedNodeIds = new Set(
      activeWorkspace.nodes.filter((n) => n.selected).map((n) => n.id),
    );
    return activeWorkspace.edges.some(
      (e) => selectedNodeIds.has(e.source) && selectedNodeIds.has(e.target),
    );
  }, [activeWorkspace.edges, activeWorkspace.nodes, selectedNodeCount]);

  const selectedNode = useMemo(
    () => (selectedNodeCount === 1 ? activeWorkspace.nodes.find((n) => n.selected) ?? null : null),
    [activeWorkspace.nodes, selectedNodeCount],
  );

  const selectedEdge = useMemo(
    () => (!selectedNode ? activeWorkspace.edges.find((e) => e.selected) ?? null : null),
    [activeWorkspace.edges, selectedNode],
  );

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Top Toolbar */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-4">
          <h1 className="text-base font-bold tracking-tight">Diagram-It</h1>

          {/* Refined Directed / Undirected Segmented Selector */}
          <fieldset className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 p-0.5 text-xs">
            <legend className="sr-only">Graph directionality</legend>
            <label
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-medium transition-all cursor-pointer has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-blue-600 ${
                activeWorkspace.mode === 'directed'
                  ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-300 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <input
                type="radio"
                name="graphMode"
                value="directed"
                checked={activeWorkspace.mode === 'directed'}
                onChange={() => handleModeChange('directed')}
                className="sr-only"
              />
              <span aria-hidden="true">→</span>
              Directed
            </label>
            <label
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-medium transition-all cursor-pointer has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-blue-600 ${
                activeWorkspace.mode === 'undirected'
                  ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-300 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <input
                type="radio"
                name="graphMode"
                value="undirected"
                checked={activeWorkspace.mode === 'undirected'}
                onChange={() => handleModeChange('undirected')}
                className="sr-only"
              />
              <span aria-hidden="true">—</span>
              Undirected
            </label>
          </fieldset>

          {/* Popup Triggers for Adding Elements */}
          <div className="flex items-center gap-1.5 text-xs">
            <button
              type="button"
              onClick={() => setAddDialogKind('vertex')}
              className="rounded-md bg-emerald-600 px-2.5 py-1.5 font-semibold text-white hover:bg-emerald-700 cursor-pointer"
            >
              + Add Vertex <kbd className="ml-1 rounded bg-emerald-700/80 px-1 text-[10px]">V</kbd>
            </button>
            <button
              type="button"
              onClick={() => setAddDialogKind('edge')}
              disabled={activeWorkspace.nodes.length === 0}
              className="rounded-md bg-slate-800 dark:bg-slate-700 px-2.5 py-1.5 font-semibold text-white hover:bg-slate-700 dark:hover:bg-slate-600 disabled:opacity-50 cursor-pointer"
            >
              + Add Edge <kbd className="ml-1 rounded bg-slate-900/60 px-1 text-[10px]">E</kbd>
            </button>
            <button
              type="button"
              aria-pressed={Boolean(activeWorkspace.highlightMode)}
              onClick={handleToggleHighlightMode}
              className={`rounded-md px-2.5 py-1.5 font-semibold transition-colors cursor-pointer border ${
                activeWorkspace.highlightMode
                  ? 'bg-amber-400 text-slate-950 border-amber-500 hover:bg-amber-300'
                  : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
              }`}
            >
              {activeWorkspace.highlightMode ? 'Highlight Path: ON (Reset)' : 'Highlight Path'}{' '}
              <kbd className="ml-1 rounded border border-current/25 px-1 text-[10px]">H</kbd>
            </button>
            {activeWorkspace.mode === 'directed' && (
              <button
                type="button"
                onClick={handleReverseSelectedEdges}
                disabled={!hasSwappableSelection}
                title="Swap direction of selected edges (or edges between selected vertices)"
                className="rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-50 cursor-pointer"
              >
                ⇄ Swap Directions
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => setImportDialogOpen(true)}
            className="rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 font-medium hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
          >
            Import
          </button>
          <button
            type="button"
            onClick={handleExportBoard}
            className="rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 font-medium hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
          >
            Export Board
          </button>
          <button
            type="button"
            onClick={handleCloneGraph}
            disabled={selectedNodeCount === 0}
            title="Clone selected vertices and their connecting edges (Shift+drag to box-select)"
            className="rounded-md bg-blue-600 px-3 py-1.5 font-semibold text-white hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
          >
            {selectedNodeCount > 0 ? `Clone (${selectedNodeCount})` : 'Clone Selection'}
          </button>
          <button
            type="button"
            onClick={handleNewBlank}
            className="rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 font-medium hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
          >
            + Blank
          </button>
          <ExamplesMenu onSelectExample={handleOpenExample} />
        </div>
      </header>

      {/* Graph Tabs */}
      <nav
        aria-label="Graph workspaces"
        className="flex items-center gap-1 overflow-x-auto border-b border-slate-200 dark:border-slate-800 bg-slate-100/80 dark:bg-slate-900/50 px-3 py-1.5 text-xs"
      >
        {workspaces.map((ws) => {
          const isActive = ws.id === activeWorkspace.id;
          return (
            <div
              key={ws.id}
              className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1 transition-colors ${
                isActive
                  ? 'border-blue-500 bg-white dark:bg-slate-800 font-semibold text-blue-700 dark:text-blue-300 shadow-2xs'
                  : 'border-transparent text-slate-600 dark:text-slate-400 hover:bg-white/60 dark:hover:bg-slate-800/60'
              }`}
            >
              <button
                type="button"
                onClick={() => setActiveId(ws.id)}
                className="cursor-pointer truncate max-w-52"
                aria-current={isActive ? 'page' : undefined}
              >
                {ws.name}
              </button>
              {workspaces.length > 1 && (
                <button
                  type="button"
                  onClick={() => handleCloseWorkspace(ws.id)}
                  aria-label={`Close ${ws.name}`}
                  className="rounded px-1 text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                >
                  ×
                </button>
              )}
            </div>
          );
        })}
      </nav>

      {/* Main Canvas + Editor Sidebar */}
      <main className="flex flex-1 min-h-0 overflow-hidden">
        <div className="flex-1 min-w-0 h-full">
          <GraphCanvas
            workspaceId={activeWorkspace.id}
            mode={activeWorkspace.mode}
            nodes={activeWorkspace.nodes}
            edges={activeWorkspace.edges}
            onNodesChange={handleNodesChange}
            onEdgesChange={handleEdgesChange}
            onConnect={handleConnect}
            onReconnect={handleReconnect}
            onEdgeClick={handleEdgeClick}
            onRegisterCenterGetter={handleRegisterCenterGetter}
          />
        </div>

        <InspectorPanel
          mode={activeWorkspace.mode}
          selectedNode={selectedNode}
          selectedEdge={selectedEdge}
          onUpdateNode={handleUpdateNode}
          onDeleteNode={handleDeleteNode}
          onUpdateEdge={handleUpdateEdge}
          onReverseEdge={handleReverseEdge}
          onDeleteEdge={handleDeleteEdge}
        />
      </main>

      <AddElementDialog
        kind={addDialogKind}
        nodes={activeWorkspace.nodes}
        onClose={() => setAddDialogKind(null)}
        onAddVertex={handleAddVertex}
        onAddEdge={handleAddEdge}
      />

      <ImportGraphDialog
        open={importDialogOpen}
        defaultMode={activeWorkspace.mode}
        onClose={() => setImportDialogOpen(false)}
        onImport={handleImportWorkspace}
        onImportBoard={handleImportBoard}
      />
    </div>
  );
}

export default App;
