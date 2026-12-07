import { useEffect, useRef, useState } from 'react';
import { getEdgeMarker } from '../data/presets';
import {
  parseEdgeNumericValue,
  type AppEdge,
  type AppNode,
  type EdgeNumericValue,
  type GraphMode,
  type GraphWorkspace,
  type NodeRole,
} from '../types/graph';

interface ImportGraphDialogProps {
  open: boolean;
  defaultMode: GraphMode;
  onClose: () => void;
  onImport: (workspace: GraphWorkspace) => void;
  onImportBoard: (workspaces: GraphWorkspace[], activeId?: string) => void;
}

const SAMPLE_INPUT = `s A 10
s B 10
A B 2
A C 4
A D 8
B D 9
D C 6
C t 10
D t 10`;

function inferRole(name: string): NodeRole {
  const lower = name.toLowerCase();
  if (lower === 's' || lower === 'src' || lower === 'source') return 'source';
  if (lower === 't' || lower === 'sink') return 'sink';
  return 'normal';
}

function parseTokenNumber(token: string): { valid: boolean; value?: EdgeNumericValue } {
  if (token === '-') return { valid: true, value: undefined };
  return parseEdgeNumericValue(token);
}

function parseEdgeNumbers(
  tokens: string[],
  mode: GraphMode,
): AppEdge['data'] | null {
  if (tokens.length === 0) return {};

  // Support "flow/cap" or "lower/flow/upper" notation in a single token (with "-" for omitted values)
  if (tokens.length === 1 && tokens[0].includes('/')) {
    const slashParts = tokens[0].split('/').map(parseTokenNumber);
    if (slashParts.some((p) => !p.valid)) return null;
    if (slashParts.length === 2) {
      return {
        currentCapacity: slashParts[0].value,
        upperBound: slashParts[1].value,
      };
    }
    if (slashParts.length === 3) {
      return {
        lowerBound: slashParts[0].value,
        currentCapacity: slashParts[1].value,
        upperBound: slashParts[2].value,
      };
    }
    return null;
  }

  const parsed = tokens.map(parseTokenNumber);
  if (parsed.some((p) => !p.valid)) return null;

  if (parsed.length === 1) {
    const val = parsed[0].value;
    return mode === 'directed'
      ? { currentCapacity: 0, upperBound: val }
      : { price: val };
  }
  if (parsed.length === 2) {
    return { currentCapacity: parsed[0].value, upperBound: parsed[1].value };
  }
  if (parsed.length === 3) {
    return {
      lowerBound: parsed[0].value,
      currentCapacity: parsed[1].value,
      upperBound: parsed[2].value,
    };
  }
  if (parsed.length >= 4) {
    return {
      lowerBound: parsed[0].value,
      currentCapacity: parsed[1].value,
      upperBound: parsed[2].value,
      price: parsed[3].value,
    };
  }
  return {};
}

function layoutNodes(nodeNames: string[], edges: { source: string; target: string }[]): Map<string, { x: number; y: number }> {
  const adj = new Map<string, string[]>();
  for (const name of nodeNames) adj.set(name, []);
  for (const e of edges) {
    adj.get(e.source)?.push(e.target);
  }

  const start =
    nodeNames.find((n) => inferRole(n) === 'source') ?? nodeNames[0];
  const layer = new Map<string, number>();
  if (start) {
    const queue = [start];
    layer.set(start, 0);
    while (queue.length > 0) {
      const curr = queue.shift()!;
      const currLayer = layer.get(curr)!;
      for (const next of adj.get(curr) ?? []) {
        if (!layer.has(next)) {
          layer.set(next, currLayer + 1);
          queue.push(next);
        }
      }
    }
  }

  let maxLayer = 0;
  for (const l of layer.values()) maxLayer = Math.max(maxLayer, l);
  for (const name of nodeNames) {
    if (!layer.has(name)) {
      maxLayer += 1;
      layer.set(name, maxLayer);
    }
  }

  const buckets = new Map<number, string[]>();
  for (const name of nodeNames) {
    const l = layer.get(name) ?? 0;
    const list = buckets.get(l) ?? [];
    list.push(name);
    buckets.set(l, list);
  }

  const positions = new Map<string, { x: number; y: number }>();
  for (const [l, names] of buckets.entries()) {
    names.forEach((name, idx) => {
      positions.set(name, {
        x: 80 + l * 200,
        y: 80 + idx * 130,
      });
    });
  }
  return positions;
}

function parseGraphInput(
  raw: string,
  mode: GraphMode,
): { workspace?: GraphWorkspace; error?: string } {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l !== '' && !l.startsWith('#') && !l.startsWith('//'));

  if (lines.length === 0) {
    return { error: 'Please enter at least one vertex or edge.' };
  }

  const nodeNames: string[] = [];
  const nodeSet = new Set<string>();
  const rawEdges: { source: string; target: string; data: AppEdge['data'] }[] = [];

  const ensureNode = (name: string) => {
    if (!nodeSet.has(name)) {
      nodeSet.add(name);
      nodeNames.push(name);
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const cleaned = lines[i].replace(/\s*(->|--)\s*/g, ' ');
    const parts = cleaned.split(/\s+/);

    if (parts.length === 1) {
      ensureNode(parts[0]);
      continue;
    }

    const [source, target, ...rest] = parts;
    const edgeData = parseEdgeNumbers(rest, mode);
    if (edgeData === null) {
      return {
        error: `Line ${i + 1} has invalid numeric edge values: "${lines[i]}"`,
      };
    }

    ensureNode(source);
    ensureNode(target);
    rawEdges.push({ source, target, data: edgeData });
  }

  const positions = layoutNodes(nodeNames, rawEdges);
  const idPrefix = crypto.randomUUID().slice(0, 6);

  const nodes: AppNode[] = nodeNames.map((name) => ({
    id: `${idPrefix}-n-${name}`,
    type: 'graphNode',
    position: positions.get(name) ?? { x: 100, y: 100 },
    data: {
      name,
      role: inferRole(name),
    },
  }));

  const markerEnd = getEdgeMarker(mode);
  const pairSeen = new Set<string>();
  const edges: AppEdge[] = rawEdges.map((e, idx) => {
    const hasOpposite = pairSeen.has(`${e.target}->${e.source}`);
    pairSeen.add(`${e.source}->${e.target}`);
    return {
      id: `${idPrefix}-e-${idx}`,
      source: `${idPrefix}-n-${e.source}`,
      target: `${idPrefix}-n-${e.target}`,
      sourceHandle: 'right',
      targetHandle: 'left',
      type: 'labeledEdge',
      markerEnd,
      data: {
        ...e.data,
        curveOffset: hasOpposite ? 28 : 0,
      },
    };
  });

  return {
    workspace: {
      id: `ws-${idPrefix}`,
      name: 'Imported Graph',
      mode,
      nodes,
      edges,
    },
  };
}

function tryParseBoardJson(raw: string): { workspaces: GraphWorkspace[]; activeId?: string } | null {
  const trimmed = raw.trim();
  if (!trimmed.startsWith('{')) return null;
  try {
    const parsed = JSON.parse(trimmed) as {
      workspaces?: unknown;
      activeId?: unknown;
    };
    if (!Array.isArray(parsed.workspaces) || parsed.workspaces.length === 0) {
      return null;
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
    if (!valid) return null;
    return {
      workspaces: parsed.workspaces,
      activeId: typeof parsed.activeId === 'string' ? parsed.activeId : undefined,
    };
  } catch {
    return null;
  }
}

export function ImportGraphDialog({
  open,
  defaultMode,
  onClose,
  onImport,
  onImportBoard,
}: ImportGraphDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [text, setText] = useState(SAMPLE_INPUT);
  const [mode, setMode] = useState<GraphMode>(defaultMode);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      setMode(defaultMode);
      setError(null);
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open, defaultMode]);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const board = tryParseBoardJson(text);
    if (board) {
      onImportBoard(board.workspaces, board.activeId);
      onClose();
      return;
    }
    const result = parseGraphInput(text, mode);
    if (result.error || !result.workspace) {
      setError(result.error ?? 'Could not parse input.');
      return;
    }
    onImport(result.workspace);
    onClose();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const content = await file.text();
    setText(content);
    setError(null);
    e.target.value = '';
  };

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      aria-labelledby="import-dialog-title"
      className="m-auto w-full max-w-lg rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-0 text-slate-900 dark:text-slate-100 shadow-xl backdrop:bg-slate-950/50 backdrop:backdrop-blur-[2px]"
    >
      <form onSubmit={handleSubmit} className="p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 id="import-dialog-title" className="text-base font-semibold">
            Import Flow / Graph from Input
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-md px-2 py-1 text-sm text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            ×
          </button>
        </div>

        <fieldset className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 p-0.5 text-xs">
          <legend className="sr-only">Imported graph directionality</legend>
          <label
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-medium transition-all cursor-pointer ${
              mode === 'directed'
                ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-300 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <input
              type="radio"
              name="importMode"
              value="directed"
              checked={mode === 'directed'}
              onChange={() => setMode('directed')}
              className="sr-only"
            />
            → Directed
          </label>
          <label
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-medium transition-all cursor-pointer ${
              mode === 'undirected'
                ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-300 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <input
              type="radio"
              name="importMode"
              value="undirected"
              checked={mode === 'undirected'}
              onChange={() => setMode('undirected')}
              className="sr-only"
            />
            — Undirected
          </label>
        </fieldset>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="import-graph-text" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Edge list or exported board JSON
            </label>
            <label className="cursor-pointer rounded border border-slate-300 dark:border-slate-700 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800">
              Load File
              <input
                type="file"
                accept=".json,.txt"
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>
          </div>
          <textarea
            id="import-graph-text"
            name="importGraphText"
            rows={8}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              if (error) setError(null);
            }}
            aria-describedby="import-format-help"
            className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-xs font-mono text-slate-900 dark:text-slate-100"
          />
          <p id="import-format-help" className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
            Formats: <code>u v cap</code>, <code>u v flow/cap</code>, <code>u v flow cap</code>,{' '}
            <code>u v low flow up</code>, or <code>u v low flow up price</code> (arrows like{' '}
            <code>u -&gt; v</code> also supported).
          </p>
        </div>

        {error && (
          <p role="alert" className="rounded-md bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="rounded-md bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
          >
            Import Graph
          </button>
        </div>
      </form>
    </dialog>
  );
}
