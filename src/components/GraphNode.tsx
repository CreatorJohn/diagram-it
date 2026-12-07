import { Handle, Position, type NodeProps } from '@xyflow/react';
import type { AppNode, NodeRole } from '../types/graph';

const ROLE_STYLES: Record<NodeRole, string> = {
  normal: 'bg-white dark:bg-slate-800 border-slate-400 dark:border-slate-500 text-slate-900 dark:text-slate-100',
  source: 'bg-emerald-50 dark:bg-emerald-950/70 border-emerald-500 text-emerald-900 dark:text-emerald-100',
  sink: 'bg-rose-50 dark:bg-rose-950/70 border-rose-500 text-rose-900 dark:text-rose-100',
  left: 'bg-sky-50 dark:bg-sky-950/70 border-sky-500 text-sky-900 dark:text-sky-100',
  right: 'bg-amber-50 dark:bg-amber-950/70 border-amber-500 text-amber-900 dark:text-amber-100',
};

const ROLE_BADGE: Record<NodeRole, string | null> = {
  normal: null,
  source: 'SRC',
  sink: 'SINK',
  left: 'L',
  right: 'R',
};

const handleClassName =
  '!w-2.5 !h-2.5 !bg-slate-400 dark:!bg-slate-500 !border-2 !border-white dark:!border-slate-900 hover:!bg-blue-500 transition-colors';

export function GraphNode({ data, selected }: NodeProps<AppNode>) {
  const role: NodeRole = data.role ?? 'normal';
  const badge = ROLE_BADGE[role];
  const weight = data.weight?.trim();

  return (
    <div
      className={`relative flex min-w-14 min-h-14 px-3 py-2 flex-col items-center justify-center rounded-full border-2 shadow-sm transition-shadow select-none ${
        ROLE_STYLES[role]
      } ${selected ? 'ring-2 ring-blue-500 ring-offset-2 dark:ring-offset-slate-950 shadow-md' : ''}`}
    >
      <Handle id="top" type="source" position={Position.Top} className={handleClassName} />
      <Handle id="right" type="source" position={Position.Right} className={handleClassName} />
      <Handle id="bottom" type="source" position={Position.Bottom} className={handleClassName} />
      <Handle id="left" type="source" position={Position.Left} className={handleClassName} />

      <span className="text-sm font-semibold leading-tight tracking-tight">{data.name || '•'}</span>
      {badge && (
        <span className="mt-0.5 text-[10px] font-bold uppercase tracking-wider opacity-75">
          {badge}
        </span>
      )}

      {weight && (
        <span
          className="pointer-events-none absolute -top-3 left-[calc(100%-4px)] whitespace-nowrap rounded-md border border-violet-300 dark:border-violet-700 bg-violet-50 dark:bg-violet-950/90 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-violet-800 dark:text-violet-200 shadow-xs"
          title="Vertex balance / weight"
        >
          {weight}
        </span>
      )}
    </div>
  );
}
