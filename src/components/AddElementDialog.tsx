import { useEffect, useRef, useState } from 'react';
import {
  parseEdgeNumericValue,
  ROLE_OPTIONS,
  type AppNode,
  type GraphEdgeData,
  type NodeRole,
} from '../types/graph';

export type AddDialogKind = 'vertex' | 'edge' | null;

interface AddElementDialogProps {
  kind: AddDialogKind;
  nodes: AppNode[];
  onClose: () => void;
  onAddVertex: (name: string, weight: string | undefined, role: NodeRole) => void;
  onAddEdge: (source: string, target: string, data: Omit<GraphEdgeData, 'curveOffset'>) => void;
}

export function AddElementDialog({
  kind,
  nodes,
  onClose,
  onAddVertex,
  onAddEdge,
}: AddElementDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  // Vertex form state
  const [vertexName, setVertexName] = useState('');
  const [vertexWeight, setVertexWeight] = useState('');
  const [vertexRole, setVertexRole] = useState<NodeRole>('normal');

  // Edge form state
  const [edgeSource, setEdgeSource] = useState('');
  const [edgeTarget, setEdgeTarget] = useState('');
  const [lowerBound, setLowerBound] = useState('');
  const [currentCapacity, setCurrentCapacity] = useState('');
  const [upperBound, setUpperBound] = useState('');
  const [price, setPrice] = useState('');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (kind !== null && !dialog.open) {
      dialog.showModal();
    } else if (kind === null && dialog.open) {
      dialog.close();
    }
  }, [kind]);

  const effectiveSource =
    nodes.some((n) => n.id === edgeSource) ? edgeSource : (nodes[0]?.id ?? '');
  const effectiveTarget =
    nodes.some((n) => n.id === edgeTarget)
      ? edgeTarget
      : (nodes[1]?.id ?? nodes[0]?.id ?? '');

  const handleVertexSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const name = vertexName.trim() || `V${nodes.length + 1}`;
    const weight = vertexWeight.trim() || undefined;
    onAddVertex(name, weight, vertexRole);
    setVertexName('');
    setVertexWeight('');
    setVertexRole('normal');
    onClose();
  };

  const handleEdgeSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!effectiveSource || !effectiveTarget) return;
    onAddEdge(effectiveSource, effectiveTarget, {
      lowerBound: parseEdgeNumericValue(lowerBound).value,
      currentCapacity: parseEdgeNumericValue(currentCapacity).value,
      upperBound: parseEdgeNumericValue(upperBound).value,
      price: parseEdgeNumericValue(price).value,
    });
    setLowerBound('');
    setCurrentCapacity('');
    setUpperBound('');
    setPrice('');
    onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      aria-labelledby="add-dialog-title"
      className="m-auto w-full max-w-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-0 text-slate-900 dark:text-slate-100 shadow-xl backdrop:bg-slate-950/50 backdrop:backdrop-blur-[2px]"
    >
      {kind === 'vertex' && (
        <form onSubmit={handleVertexSubmit} className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 id="add-dialog-title" className="text-base font-semibold">
              Add Vertex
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

          <div className="space-y-1">
            <label htmlFor="modal-vertex-name" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Vertex Name
            </label>
            <input
              id="modal-vertex-name"
              name="vertexName"
              type="text"
              placeholder={`V${nodes.length + 1}`}
              value={vertexName}
              onChange={(e) => setVertexName(e.target.value)}
              autoFocus
              className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-sm"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="modal-vertex-weight" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Balance / Weight <span className="text-slate-400">(optional)</span>
            </label>
            <input
              id="modal-vertex-weight"
              name="vertexWeight"
              type="text"
              placeholder="e.g. +5, -3, or 2"
              value={vertexWeight}
              onChange={(e) => setVertexWeight(e.target.value)}
              className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-sm font-mono"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="modal-vertex-role" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Role
            </label>
            <select
              id="modal-vertex-role"
              name="vertexRole"
              value={vertexRole}
              onChange={(e) => setVertexRole(e.target.value as NodeRole)}
              className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-sm"
            >
              {ROLE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex justify-end gap-2 pt-2">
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
              Add Vertex
            </button>
          </div>
        </form>
      )}

      {kind === 'edge' && (
        <form onSubmit={handleEdgeSubmit} className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 id="add-dialog-title" className="text-base font-semibold">
              Add Edge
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

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="modal-edge-source" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                From
              </label>
              <select
                id="modal-edge-source"
                name="edgeSource"
                value={effectiveSource}
                onChange={(e) => setEdgeSource(e.target.value)}
                disabled={nodes.length === 0}
                className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-sm"
              >
                {nodes.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.data.name || n.id}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="modal-edge-target" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                To
              </label>
              <select
                id="modal-edge-target"
                name="edgeTarget"
                value={effectiveTarget}
                onChange={(e) => setEdgeTarget(e.target.value)}
                disabled={nodes.length === 0}
                className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-sm"
              >
                {nodes.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.data.name || n.id}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="modal-edge-lower" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Lower Bound
              </label>
              <input
                id="modal-edge-lower"
                name="lowerBound"
                type="text"
                inputMode="decimal"
                placeholder="e.g. 0 or \infty"
                value={lowerBound}
                onChange={(e) => setLowerBound(e.target.value)}
                className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-sm font-mono"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="modal-edge-current" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Current Capacity
              </label>
              <input
                id="modal-edge-current"
                name="currentCapacity"
                type="text"
                inputMode="decimal"
                placeholder="e.g. 0 or \infty"
                value={currentCapacity}
                onChange={(e) => setCurrentCapacity(e.target.value)}
                className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-sm font-mono"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="modal-edge-upper" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Upper Bound
              </label>
              <input
                id="modal-edge-upper"
                name="upperBound"
                type="text"
                inputMode="decimal"
                placeholder="e.g. 10 or \infty"
                value={upperBound}
                onChange={(e) => setUpperBound(e.target.value)}
                className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-sm font-mono"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="modal-edge-price" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Price
              </label>
              <input
                id="modal-edge-price"
                name="price"
                type="text"
                inputMode="decimal"
                placeholder="e.g. 5 or \infty"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-sm font-mono"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={nodes.length === 0}
              className="rounded-md bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
            >
              Add Edge
            </button>
          </div>
        </form>
      )}
    </dialog>
  );
}
