import { useEffect, useRef } from 'react';
import {
  Background,
  BackgroundVariant,
  ConnectionMode,
  Controls,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  type EdgeMouseHandler,
  type OnConnect,
  type OnEdgesChange,
  type OnNodesChange,
  type OnReconnect,
  type ReactFlowInstance,
} from '@xyflow/react';
import type { AppEdge, AppNode, GraphMode } from '../types/graph';
import { GraphNode } from './GraphNode';
import { LabeledEdge } from './LabeledEdge';

const nodeTypes = {
  graphNode: GraphNode,
};

const edgeTypes = {
  labeledEdge: LabeledEdge,
};

interface GraphCanvasProps {
  workspaceId: string;
  mode: GraphMode;
  nodes: AppNode[];
  edges: AppEdge[];
  onNodesChange: OnNodesChange<AppNode>;
  onEdgesChange: OnEdgesChange<AppEdge>;
  onConnect: OnConnect;
  onReconnect: OnReconnect<AppEdge>;
  onEdgeClick?: EdgeMouseHandler<AppEdge>;
  onRegisterCenterGetter?: (getter: () => { x: number; y: number }) => void;
}

export function GraphCanvas({
  workspaceId,
  mode,
  nodes,
  edges,
  onNodesChange,
  onEdgesChange,
  onConnect,
  onReconnect,
  onEdgeClick,
  onRegisterCenterGetter,
}: GraphCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const rfInstanceRef = useRef<ReactFlowInstance<AppNode, AppEdge> | null>(null);

  useEffect(() => {
    onRegisterCenterGetter?.(() => {
      const el = containerRef.current;
      const rf = rfInstanceRef.current;
      if (!el || !rf) return { x: 200, y: 200 };
      const rect = el.getBoundingClientRect();
      const pos = rf.screenToFlowPosition({
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
      });
      return { x: pos.x - 28, y: pos.y - 28 };
    });
  }, [onRegisterCenterGetter, workspaceId]);

  useEffect(() => {
    const clearDragging = () => {
      document.body.classList.remove('is-canvas-dragging');
    };
    window.addEventListener('pointerup', clearDragging);
    window.addEventListener('pointercancel', clearDragging);
    window.addEventListener('blur', clearDragging);
    return () => {
      clearDragging();
      window.removeEventListener('pointerup', clearDragging);
      window.removeEventListener('pointercancel', clearDragging);
      window.removeEventListener('blur', clearDragging);
    };
  }, []);

  return (
    <ReactFlowProvider key={workspaceId}>
      <div
        ref={containerRef}
        className="h-full w-full bg-slate-50 dark:bg-slate-950"
        onPointerDown={() => {
          document.body.classList.add('is-canvas-dragging');
        }}
      >
        <ReactFlow<AppNode, AppEdge>
          onInit={(instance) => {
            rfInstanceRef.current = instance;
          }}
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          connectionMode={ConnectionMode.Loose}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          onReconnect={onReconnect}
          onEdgeClick={onEdgeClick}
          edgesReconnectable
          deleteKeyCode={['Backspace', 'Delete']}
          fitView
          fitViewOptions={{ padding: 0.2 }}
          proOptions={{ hideAttribution: true }}
          aria-label={`Interactive ${mode} graph canvas`}
        >
          <Background variant={BackgroundVariant.Dots} gap={20} size={1.2} />
          <Controls />
          <MiniMap
            pannable
            zoomable
            className="!bg-white/90 dark:!bg-slate-900/90 !border !border-slate-200 dark:!border-slate-800"
          />
        </ReactFlow>
      </div>
    </ReactFlowProvider>
  );
}
