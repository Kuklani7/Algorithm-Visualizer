import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { select } from "d3-selection";
import {
  zoom,
  zoomIdentity,
  type D3ZoomEvent,
  type ZoomBehavior,
  type ZoomTransform,
} from "d3-zoom";
import type { Point, Vertex } from "@/types/graph";

/** Space kept free for the controls that float over the canvas. */
const PADDING = { top: 84, right: 40, bottom: 100, left: 84 };
const MAX_FIT_SCALE = 1.4;
const SCALE_EXTENT: [number, number] = [0.3, 3];
const ZOOM_STEP = 1.25;

function fitTransform(vertices: readonly Vertex[], width: number, height: number): ZoomTransform {
  if (vertices.length === 0) return zoomIdentity;
  const xs = vertices.map((v) => v.x);
  const ys = vertices.map((v) => v.y);
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  const spanX = Math.max(...xs) - minX;
  const spanY = Math.max(...ys) - minY;
  const innerWidth = Math.max(width - PADDING.left - PADDING.right, 80);
  const innerHeight = Math.max(height - PADDING.top - PADDING.bottom, 80);
  const scale = Math.max(
    SCALE_EXTENT[0],
    Math.min(MAX_FIT_SCALE, innerWidth / Math.max(spanX, 1), innerHeight / Math.max(spanY, 1)),
  );
  return zoomIdentity
    .translate(PADDING.left + innerWidth / 2, PADDING.top + innerHeight / 2)
    .scale(scale)
    .translate(-(minX + spanX / 2), -(minY + spanY / 2));
}

/** Zoom, pan and fit for the canvas. D3 handles the gestures; React renders the transform. */
export function useGraphViewport(
  svgRef: RefObject<SVGSVGElement | null>,
  vertices: readonly Vertex[],
  layoutVersion: number,
) {
  // null until the canvas has been measured, which keeps the first paint from jumping.
  const [transform, setTransform] = useState<ZoomTransform | null>(null);
  const behaviorRef = useRef<ZoomBehavior<SVGSVGElement, unknown> | null>(null);
  const verticesRef = useRef(vertices);
  const isAdjustedRef = useRef(false);

  useEffect(() => {
    verticesRef.current = vertices;
  }, [vertices]);

  const fit = useCallback(() => {
    const svg = svgRef.current;
    const behavior = behaviorRef.current;
    if (!svg || !behavior) return;
    const { width, height } = svg.getBoundingClientRect();
    if (width === 0 || height === 0) return;
    isAdjustedRef.current = false;
    behavior.transform(select(svg), fitTransform(verticesRef.current, width, height));
  }, [svgRef]);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const behavior = zoom<SVGSVGElement, unknown>()
      .scaleExtent(SCALE_EXTENT)
      .filter((event: Event) => {
        if (event.type === "wheel") return true;
        const isPrimary = !(event instanceof MouseEvent) || event.button === 0;
        return isPrimary && !(event.target as Element).closest("[data-vertex]");
      })
      .on("zoom", (event: D3ZoomEvent<SVGSVGElement, unknown>) => {
        if (event.sourceEvent) isAdjustedRef.current = true;
        setTransform(event.transform);
      });
    behaviorRef.current = behavior;
    select(svg).call(behavior).on("dblclick.zoom", null);

    // Refit when panels open or close, unless the user has chosen their own view.
    const observer = new ResizeObserver(() => {
      if (!isAdjustedRef.current) fit();
    });
    observer.observe(svg);
    return () => {
      observer.disconnect();
      select(svg).on(".zoom", null);
    };
  }, [svgRef, fit]);

  useEffect(() => fit(), [fit, layoutVersion]);

  const zoomBy = useCallback(
    (factor: number) => {
      const svg = svgRef.current;
      if (!svg) return;
      isAdjustedRef.current = true;
      behaviorRef.current?.scaleBy(select(svg), factor);
    },
    [svgRef],
  );
  const zoomIn = useCallback(() => zoomBy(ZOOM_STEP), [zoomBy]);
  const zoomOut = useCallback(() => zoomBy(1 / ZOOM_STEP), [zoomBy]);

  const toGraphPoint = useCallback(
    (clientX: number, clientY: number): Point => {
      const rect = svgRef.current?.getBoundingClientRect();
      const [x, y] = (transform ?? zoomIdentity).invert([
        clientX - (rect?.left ?? 0),
        clientY - (rect?.top ?? 0),
      ]);
      return { x, y };
    },
    [svgRef, transform],
  );

  return { transform, fit, zoomIn, zoomOut, toGraphPoint };
}
