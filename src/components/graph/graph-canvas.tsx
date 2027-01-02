"use client";

import {
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type SVGProps,
} from "react";
import { Maximize, ZoomIn, ZoomOut } from "lucide-react";
import { IconButton } from "@/components/ui/icon-button";
import { GraphScene } from "@/components/visualization/graph-scene";
import { useGraphViewport } from "@/hooks/use-graph-viewport";
import { useWorkspaceStore } from "@/store/workspace-store";
import type { Edge, GraphInput, Point, Selection, Vertex } from "@/types/graph";
import type { GraphField } from "@/types/input";
import type { GraphView } from "@/types/view";
import { findFreePosition } from "@/utils/graph";
import { ModeInstruction } from "./mode-instruction";
import { ModeToolbar } from "./mode-toolbar";

const DRAG_THRESHOLD_PX = 4;
const KEYBOARD_MOVE = 12;
const ARROWS: Record<string, Point> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
};

interface Drag {
  readonly id: string;
  readonly clientX: number;
  readonly clientY: number;
  /** From the pointer to the vertex center, so the vertex does not jump when grabbed. */
  readonly offset: Point;
  moved: boolean;
}

interface GraphCanvasProps {
  input: GraphInput;
  field: GraphField;
  view: GraphView | null;
}

export function GraphCanvas({ input, field, view }: GraphCanvasProps) {
  const mode = useWorkspaceStore((s) => s.mode);
  const edgeSource = useWorkspaceStore((s) => s.edgeSource);
  const selection = useWorkspaceStore((s) => s.selection);
  const layoutVersion = useWorkspaceStore((s) => s.layoutVersion);
  const store = useWorkspaceStore.getState();
  const { graph } = input;

  const svgRef = useRef<SVGSVGElement>(null);
  const dragRef = useRef<Drag | null>(null);
  const [pointer, setPointer] = useState<Point | null>(null);
  const viewport = useGraphViewport(svgRef, graph.vertices, layoutVersion);
  const { transform, toGraphPoint } = viewport;

  const activate = (target: Selection) => {
    if (mode === "delete") store.remove(target);
    else if (mode === "select") store.select(target);
    else if (target.kind === "vertex" && mode === "add-edge") {
      setPointer(null);
      store.pickEdgeEndpoint(target.id);
    } else if (target.kind === "vertex" && mode === "set-start")
      store.setEndpoint("source", target.id);
    else if (target.kind === "vertex" && mode === "set-target")
      store.setEndpoint("target", target.id);
  };

  const onItemKeyDown = (event: KeyboardEvent, target: Selection) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      event.stopPropagation();
      activate(target);
    } else if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      store.remove(target);
      svgRef.current?.focus();
    }
  };

  const vertexProps = (vertex: Vertex): SVGProps<SVGGElement> => {
    const target: Selection = { kind: "vertex", id: vertex.id };
    return {
      role: "button",
      tabIndex: 0,
      className: mode === "select" ? "cursor-grab active:cursor-grabbing" : "cursor-pointer",
      onPointerDown: (event: PointerEvent<SVGGElement>) => {
        if (mode !== "select" || event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        const at = toGraphPoint(event.clientX, event.clientY);
        dragRef.current = {
          id: vertex.id,
          clientX: event.clientX,
          clientY: event.clientY,
          offset: { x: vertex.x - at.x, y: vertex.y - at.y },
          moved: false,
        };
      },
      onPointerMove: (event: PointerEvent<SVGGElement>) => {
        const drag = dragRef.current;
        if (drag?.id !== vertex.id || !event.currentTarget.hasPointerCapture(event.pointerId))
          return;
        const distance = Math.hypot(event.clientX - drag.clientX, event.clientY - drag.clientY);
        if (!drag.moved && distance < DRAG_THRESHOLD_PX) return;
        const at = toGraphPoint(event.clientX, event.clientY);
        const position = { x: at.x + drag.offset.x, y: at.y + drag.offset.y };
        store.moveVertex(vertex.id, position, !drag.moved);
        drag.moved = true;
      },
      onClick: () => {
        const wasDragged = dragRef.current?.moved;
        dragRef.current = null;
        if (!wasDragged) activate(target);
      },
      onKeyDown: (event: KeyboardEvent) => {
        const direction = ARROWS[event.key];
        if (direction && mode === "select") {
          event.preventDefault();
          const x = vertex.x + direction.x * KEYBOARD_MOVE;
          const y = vertex.y + direction.y * KEYBOARD_MOVE;
          store.moveVertex(vertex.id, { x, y }, !event.repeat);
        } else onItemKeyDown(event, target);
      },
    };
  };

  const edgeProps = (edge: Edge): SVGProps<SVGGElement> => {
    if (mode !== "select" && mode !== "delete") return {};
    const target: Selection = { kind: "edge", id: edge.id };
    return {
      role: "button",
      tabIndex: 0,
      className: "cursor-pointer",
      onClick: () => activate(target),
      onDoubleClick: () => {
        if (mode === "select" && field.weighted) document.getElementById("edge-weight")?.focus();
      },
      onKeyDown: (event: KeyboardEvent) => onItemKeyDown(event, target),
    };
  };

  const onBackgroundClick = (event: MouseEvent) => {
    if ((event.target as Element).closest("[data-vertex]")) return;
    if (mode === "add-vertex") store.addVertex(toGraphPoint(event.clientX, event.clientY));
    else if ((event.target as Element).closest("[data-edge]")) return;
    else if (selection) store.select(null);
    else if (edgeSource) store.cancelEdge();
  };

  const onCanvasKeyDown = (event: KeyboardEvent<SVGSVGElement>) => {
    if (event.target !== event.currentTarget || event.key !== "Enter" || mode !== "add-vertex") {
      return;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    const center = toGraphPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
    store.addVertex(findFreePosition(graph, center));
  };

  const edgeStart = graph.vertices.find((v) => v.id === edgeSource);

  return (
    <div className="relative h-full min-h-0 overflow-hidden bg-bg bg-grid">
      <svg
        ref={svgRef}
        tabIndex={0}
        role="group"
        aria-label={`Graph canvas with ${graph.vertices.length} vertices and ${graph.edges.length} edges. In Add vertex mode, press Enter to add a vertex.`}
        className={`size-full touch-none -outline-offset-2 ${mode === "add-vertex" ? "cursor-crosshair" : ""}`}
        onClick={onBackgroundClick}
        onKeyDown={onCanvasKeyDown}
        onPointerMove={(event) => {
          if (edgeSource) setPointer(toGraphPoint(event.clientX, event.clientY));
        }}
      >
        {transform && (
          <g transform={transform.toString()}>
            {edgeStart && pointer && (
              <line
                x1={edgeStart.x}
                y1={edgeStart.y}
                x2={pointer.x}
                y2={pointer.y}
                stroke="var(--compare-stroke)"
                strokeWidth={2.5}
                strokeDasharray="6 5"
                pointerEvents="none"
              />
            )}
            <GraphScene
              input={input}
              view={view}
              showWeights={field.weighted}
              showSource={field.needsSource}
              showTarget={field.needsTarget}
              selection={edgeSource ? { kind: "vertex", id: edgeSource } : selection}
              vertexProps={vertexProps}
              edgeProps={edgeProps}
            />
          </g>
        )}
      </svg>

      {graph.vertices.length === 0 && (
        <p className="pointer-events-none absolute inset-0 flex items-center justify-center px-20 text-center text-sm text-muted">
          This graph is empty. Choose Add vertex and click the canvas, or reset to the example.
        </p>
      )}

      <ModeInstruction input={input} field={field} />
      <ModeToolbar field={field} />
      <div
        role="group"
        aria-label="Zoom"
        className="canvas-tool absolute right-3 bottom-3 flex flex-col gap-0.5 rounded-xl border bg-surface/95 p-0.5 shadow-sm"
      >
        <IconButton
          icon={ZoomIn}
          label="Zoom in"
          onClick={viewport.zoomIn}
          tooltip={{ align: "end" }}
        />
        <IconButton
          icon={ZoomOut}
          label="Zoom out"
          onClick={viewport.zoomOut}
          tooltip={{ align: "end" }}
        />
        <IconButton
          icon={Maximize}
          label="Fit graph to screen"
          onClick={viewport.fit}
          tooltip={{ align: "end" }}
        />
      </div>
    </div>
  );
}
