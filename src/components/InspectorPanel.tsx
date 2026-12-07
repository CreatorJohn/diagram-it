import {
  ROLE_OPTIONS,
  toComparableEdgeNumber,
  type AppEdge,
  type AppNode,
  type GraphMode,
  type NodeRole,
} from '../types/graph';
import { EdgeValueInput } from './EdgeValueInput';

interface InspectorPanelProps {
  mode: GraphMode;
  selectedNode: AppNode | null;
  selectedEdge: AppEdge | null;
  onUpdateNode: (id: string, patch: Partial<AppNode['data']>) => void;
  onDeleteNode: (id: string) => void;
  onUpdateEdge: (id: string, patch: Partial<AppEdge['data']>) => void;
  onReverseEdge: (id: string) => void;
  onDeleteEdge: (id: string) => void;
}

export function InspectorPanel({
  mode,
  selectedNode,
  selectedEdge,
  onUpdateNode,
  onDeleteNode,
  onUpdateEdge,
  onReverseEdge,
  onDeleteEdge,
}: InspectorPanelProps) {
  return (
    <aside
      aria-label="Vertex and edge editor"
      className="w-80 shrink-0 select-none border-l border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/80 p-4 overflow-y-auto flex flex-col gap-4 text-sm"
    >
      {!selectedNode && !selectedEdge && (
        <div className="rounded-lg border border-dashed border-slate-300 dark:border-slate-700 bg-white/60 dark:bg-slate-900/40 p-4 text-xs text-slate-600 dark:text-slate-400 space-y-2">
          <p className="font-semibold text-slate-800 dark:text-slate-200">
            Nothing selected
          </p>
          <p>
            Click any vertex or edge on the canvas to edit its properties, or use{' '}
            <span className="font-medium text-slate-800 dark:text-slate-200">+ Add Vertex</span> /{' '}
            <span className="font-medium text-slate-800 dark:text-slate-200">+ Add Edge</span> in the header.
          </p>
        </div>
      )}

      {selectedNode && (
        <section
          aria-labelledby="selected-node-heading"
          className="rounded-lg border border-blue-200 dark:border-blue-900 bg-white dark:bg-slate-900 p-4 shadow-xs space-y-3.5"
        >
          <div className="flex items-center justify-between">
            <h2 id="selected-node-heading" className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Edit Vertex
            </h2>
            <button
              type="button"
              onClick={() => onDeleteNode(selectedNode.id)}
              className="rounded px-2 py-1 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
            >
              Delete
            </button>
          </div>

          <div className="space-y-1">
            <label htmlFor="edit-node-name" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Name
            </label>
            <input
              id="edit-node-name"
              name="editNodeName"
              type="text"
              value={selectedNode.data.name}
              onChange={(e) => onUpdateNode(selectedNode.id, { name: e.target.value })}
              className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="edit-node-weight" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Balance / Weight <span className="text-slate-400">(optional)</span>
            </label>
            <input
              id="edit-node-weight"
              name="editNodeWeight"
              type="text"
              placeholder="e.g. +5, -3, or 2"
              value={selectedNode.data.weight ?? ''}
              onChange={(e) => onUpdateNode(selectedNode.id, { weight: e.target.value })}
              className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-sm font-mono text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="edit-node-role" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Role
            </label>
            <select
              id="edit-node-role"
              name="editNodeRole"
              value={selectedNode.data.role}
              onChange={(e) => onUpdateNode(selectedNode.id, { role: e.target.value as NodeRole })}
              className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-sm text-slate-900 dark:text-slate-100"
            >
              {ROLE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </section>
      )}

      {selectedEdge && (() => {
        const lower = selectedEdge.data?.lowerBound;
        const current = selectedEdge.data?.currentCapacity;
        const upper = selectedEdge.data?.upperBound;

        const boundsInvalid =
          lower !== undefined &&
          upper !== undefined &&
          toComparableEdgeNumber(lower) > toComparableEdgeNumber(upper);

        const capacityBelowLower =
          current !== undefined &&
          current !== -1 &&
          lower !== undefined &&
          toComparableEdgeNumber(current) < toComparableEdgeNumber(lower);

        const capacityAboveUpper =
          current !== undefined &&
          current !== -1 &&
          upper !== undefined &&
          toComparableEdgeNumber(current) > toComparableEdgeNumber(upper);

        const errors: string[] = [];
        if (boundsInvalid) errors.push('Lower bound must be ≤ upper bound.');
        if (capacityBelowLower) errors.push('Current capacity must be ≥ lower bound (or -1).');
        if (capacityAboveUpper) errors.push('Current capacity must be ≤ upper bound (or -1).');

        return (
        <section
          aria-labelledby="selected-edge-heading"
          className="rounded-lg border border-blue-200 dark:border-blue-900 bg-white dark:bg-slate-900 p-4 shadow-xs space-y-3.5"
        >
          <div className="flex items-center justify-between">
            <h2 id="selected-edge-heading" className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Edit Edge
            </h2>
            <button
              type="button"
              onClick={() => onDeleteEdge(selectedEdge.id)}
              className="rounded px-2 py-1 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
            >
              Delete
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <label htmlFor="edit-edge-lower" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Lower Bound
              </label>
              <EdgeValueInput
                id="edit-edge-lower"
                name="editEdgeLower"
                placeholder="—"
                value={lower}
                invalid={boundsInvalid || capacityBelowLower}
                describedBy={errors.length > 0 ? 'edge-validation-errors' : undefined}
                onChange={(val) => onUpdateEdge(selectedEdge.id, { lowerBound: val })}
              />
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between gap-1">
                <label htmlFor="edit-edge-current" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Capacity
                </label>
                <button
                  type="button"
                  disabled={upper === undefined}
                  onClick={() => onUpdateEdge(selectedEdge.id, { currentCapacity: upper })}
                  title="Set current capacity to upper bound"
                  className="rounded border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-40 cursor-pointer"
                >
                  = Upper
                </button>
              </div>
              <EdgeValueInput
                id="edit-edge-current"
                name="editEdgeCurrent"
                placeholder="—"
                value={current}
                invalid={capacityBelowLower || capacityAboveUpper}
                describedBy={errors.length > 0 ? 'edge-validation-errors' : undefined}
                onChange={(val) => onUpdateEdge(selectedEdge.id, { currentCapacity: val })}
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="edit-edge-upper" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Upper Bound
              </label>
              <EdgeValueInput
                id="edit-edge-upper"
                name="editEdgeUpper"
                placeholder="—"
                value={upper}
                invalid={boundsInvalid || capacityAboveUpper}
                describedBy={errors.length > 0 ? 'edge-validation-errors' : undefined}
                onChange={(val) => onUpdateEdge(selectedEdge.id, { upperBound: val })}
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="edit-edge-price" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Price
              </label>
              <EdgeValueInput
                id="edit-edge-price"
                name="editEdgePrice"
                placeholder="—"
                value={selectedEdge.data?.price}
                onChange={(val) => onUpdateEdge(selectedEdge.id, { price: val })}
              />
            </div>
          </div>

          {errors.length > 0 && (
            <div
              id="edge-validation-errors"
              role="alert"
              className="rounded-md border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/60 px-2.5 py-2 text-xs text-rose-700 dark:text-rose-300 space-y-0.5"
            >
              {errors.map((err) => (
                <p key={err}>{err}</p>
              ))}
            </div>
          )}

          <div className="space-y-1">
            <label htmlFor="edit-edge-curve" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Curve Offset (parallel edges)
            </label>
            <input
              id="edit-edge-curve"
              name="editEdgeCurve"
              type="range"
              min={-80}
              max={80}
              step={10}
              value={selectedEdge.data?.curveOffset ?? 0}
              onChange={(e) => onUpdateEdge(selectedEdge.id, { curveOffset: Number(e.target.value) })}
              className="w-full accent-blue-600"
            />
          </div>

          {mode === 'directed' && (
            <button
              type="button"
              onClick={() => onReverseEdge(selectedEdge.id)}
              className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
            >
              Reverse Direction
            </button>
          )}
        </section>
        );
      })()}

      <div className="mt-auto rounded-lg border border-slate-200 dark:border-slate-800 bg-white/60 dark:bg-slate-900/60 p-3 text-xs text-slate-600 dark:text-slate-400 space-y-1">
        <p className="font-semibold text-slate-700 dark:text-slate-300">Tips</p>
        <ul className="list-disc pl-4 space-y-0.5">
          <li>Shortcuts: <kbd className="rounded border px-1">V</kbd> add vertex, <kbd className="rounded border px-1">E</kbd> add edge, <kbd className="rounded border px-1">H</kbd> highlight path.</li>
          <li>Drag from any dot on a vertex to connect an edge.</li>
          <li>Drag an edge endpoint to reconnect it.</li>
          <li>Press <kbd className="rounded border px-1">Delete</kbd> or <kbd className="rounded border px-1">Backspace</kbd> to remove selected items.</li>
        </ul>
      </div>
    </aside>
  );
}
