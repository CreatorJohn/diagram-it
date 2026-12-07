import {
  BaseEdge,
  EdgeLabelRenderer,
  getBezierPath,
  type EdgeProps,
} from '@xyflow/react';
import {
  formatEdgeNumericValue,
  type AppEdge,
  type GraphEdgeData,
} from '../types/graph';

function formatEdgeLabel(data?: GraphEdgeData): string {
  if (!data) return '';
  const { lowerBound, currentCapacity, upperBound, price } = data;

  const hasFlowBounds =
    lowerBound !== undefined ||
    currentCapacity !== undefined ||
    upperBound !== undefined;

  const flowPart = hasFlowBounds
    ? `${formatEdgeNumericValue(lowerBound)}/${formatEdgeNumericValue(currentCapacity)}/${formatEdgeNumericValue(upperBound)}`
    : '';

  if (price !== undefined) {
    const formattedPrice = formatEdgeNumericValue(price);
    return flowPart ? `${flowPart} · $${formattedPrice}` : formattedPrice;
  }

  return flowPart;
}

function getOffsetEdgePath(
  sourceX: number,
  sourceY: number,
  targetX: number,
  targetY: number,
  offset: number,
): [string, number, number] {
  const dx = targetX - sourceX;
  const dy = targetY - sourceY;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const cx = (sourceX + targetX) / 2 + nx * offset;
  const cy = (sourceY + targetY) / 2 + ny * offset;
  const path = `M ${sourceX},${sourceY} Q ${cx},${cy} ${targetX},${targetY}`;
  const labelX = 0.25 * sourceX + 0.5 * cx + 0.25 * targetX;
  const labelY = 0.25 * sourceY + 0.5 * cy + 0.25 * targetY;
  return [path, labelX, labelY];
}

export function LabeledEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  markerEnd,
  style,
  data,
  selected,
}: EdgeProps<AppEdge>) {
  const curveOffset = data?.curveOffset ?? 0;

  const [edgePath, labelX, labelY] =
    curveOffset !== 0
      ? getOffsetEdgePath(sourceX, sourceY, targetX, targetY, curveOffset)
      : getBezierPath({
          sourceX,
          sourceY,
          sourcePosition,
          targetX,
          targetY,
          targetPosition,
        });

  const labelText = formatEdgeLabel(data);
  const isHighlighted = Boolean(data?.highlighted);

  return (
    <>
      <BaseEdge
        id={id}
        path={edgePath}
        markerEnd={markerEnd}
        style={{
          ...style,
          strokeWidth: isHighlighted ? 3.5 : selected ? 2.5 : 1.75,
          stroke: isHighlighted ? '#f59e0b' : selected ? '#2563eb' : '#64748b',
        }}
      />
      {(labelText !== '' || selected) && (
        <EdgeLabelRenderer>
          <div
            style={{
              position: 'absolute',
              transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
              pointerEvents: 'none',
            }}
            className={`nodrag nopan rounded-md px-1.5 py-0.5 text-xs font-mono font-medium shadow-xs border transition-colors ${
              isHighlighted
                ? 'bg-amber-400 text-slate-950 border-amber-600 font-bold'
                : selected
                  ? 'bg-blue-600 text-white border-blue-700'
                  : 'bg-white/95 dark:bg-slate-900/95 text-slate-800 dark:text-slate-100 border-slate-300 dark:border-slate-700'
            }`}
          >
            {labelText !== '' ? labelText : '—'}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}
