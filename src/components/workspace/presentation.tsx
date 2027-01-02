"use client";

import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import {
  CirclePause,
  Contrast,
  Eraser,
  Highlighter,
  MousePointer2,
  PenLine,
  Play,
  QrCode as QrIcon,
  RotateCcw,
  Type,
  X,
} from "lucide-react";
import type { CatalogEntry } from "@/algorithms/catalog";
import { PlaybackBar } from "@/components/controls/playback-bar";
import { QrCode } from "@/components/share/qr-code";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { IconButton } from "@/components/ui/icon-button";
import { Pseudocode } from "@/components/visualization/pseudocode";
import { sessionLink } from "@/session/codec";
import { currentSession } from "@/store/playground-session";
import { useWorkspaceStore } from "@/store/workspace-store";
import { cx } from "@/utils/format";
import { Stage } from "./stage";
import { StatePanel } from "./state-panel";

const TOOLS = {
  point: { label: "Use the visualization", icon: MousePointer2 },
  highlight: { label: "Highlight an element", icon: Highlighter },
  draw: { label: "Draw", icon: PenLine },
  write: { label: "Write", icon: Type },
} as const;
type Tool = keyof typeof TOOLS;
type Mark =
  | {
      readonly kind: "box";
      readonly x: number;
      readonly y: number;
      readonly w: number;
      readonly h: number;
    }
  | { readonly kind: "line"; readonly points: readonly (readonly [number, number])[] }
  | { readonly kind: "text"; readonly x: number; readonly y: number; readonly text: string };

/** Vertices, edges, array and table cells, bars and tree nodes. */
const ELEMENTS = "[data-vertex], [data-edge], .cell, .tree-node, [data-cell]";

/** The workspace for a lecture: large, without editors, and with a layer to draw on. */
export function Presentation({ entry, onClose }: { entry: CatalogEntry; onClose: () => void }) {
  const algorithm = useWorkspaceStore((s) => s.module);
  const step = useWorkspaceStore((s) => s.step);
  const index = useWorkspaceStore((s) => s.playback.index);
  const pausePoints = useWorkspaceStore((s) => s.pausePoints);
  const { restart, pause, seek, togglePausePoint, clearPausePoints } = useWorkspaceStore.getState();
  const [shown, setShown] = useState({
    explanation: true,
    pseudocode: false,
    variables: false,
    complexity: false,
  });
  const [isContrast, setContrast] = useState(false);
  const [tool, setTool] = useState<Tool>("point");
  const [marks, setMarks] = useState<readonly Mark[]>([]);
  const [link, setLink] = useState<string | null>(null);
  // The first Escape is taken by the browser, if it is in fullscreen. The next one arrives here.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !(e.target instanceof HTMLInputElement && e.target.type === "text"))
        onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  const isPauseStep = pausePoints.includes(index);

  const toggle = (key: keyof typeof shown, label: string) => (
    <Button
      aria-pressed={shown[key]}
      onClick={() => setShown({ ...shown, [key]: !shown[key] })}
      className={cx("min-h-9", shown[key] && "border-primary bg-primary/10")}
    >
      {label}
    </Button>
  );
  return (
    <div
      data-presentation
      data-contrast={isContrast ? "high" : undefined}
      className="flex min-h-0 flex-1 flex-col bg-bg text-fg"
    >
      <header className="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-b bg-surface px-4 py-2">
        <h2 className="mr-auto text-2xl font-semibold tracking-tight">{entry.name}</h2>
        <div role="group" aria-label="Show" className="flex flex-wrap gap-1.5">
          {toggle("explanation", "Explanation")}
          {toggle("pseudocode", "Pseudocode")}
          {toggle("variables", "State")}
          {toggle("complexity", "Complexity")}
        </div>
        <div role="group" aria-label="Annotate" className="flex">
          {(Object.keys(TOOLS) as Tool[]).map((t) => (
            <IconButton
              key={t}
              icon={TOOLS[t].icon}
              label={TOOLS[t].label}
              aria-pressed={tool === t}
              active={tool === t}
              onClick={() => setTool(t)}
              tooltip={{ side: "bottom" }}
            />
          ))}
          <IconButton
            icon={Eraser}
            label="Clear annotations"
            disabled={marks.length === 0}
            onClick={() => setMarks([])}
            tooltip={{ side: "bottom" }}
          />
        </div>
        <div className="flex">
          <IconButton
            icon={Contrast}
            label="High contrast"
            aria-pressed={isContrast}
            active={isContrast}
            onClick={() => setContrast(!isContrast)}
            tooltip={{ side: "bottom", align: "end" }}
          />
          <IconButton
            icon={QrIcon}
            label="Show a QR code of this state"
            onClick={() => {
              const session = currentSession();
              if (session) void sessionLink(session, window.location.origin).then(setLink);
            }}
            tooltip={{ side: "bottom", align: "end" }}
          />
          <IconButton
            icon={RotateCcw}
            label="Reset the demonstration"
            onClick={() => {
              setMarks([]);
              pause();
              seek(0);
            }}
            tooltip={{ side: "bottom", align: "end" }}
          />
          <IconButton
            icon={X}
            label="Leave presentation"
            onClick={onClose}
            tooltip={{ side: "bottom", align: "end" }}
          />
        </div>
      </header>
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <AnnotationLayer tool={tool} marks={marks} onChange={setMarks}>
          <Stage />
        </AnnotationLayer>
        {shown.pseudocode && algorithm && (
          <aside
            aria-label="Pseudocode"
            className="shrink-0 overflow-auto border-t bg-surface p-3 text-lg lg:w-112 lg:border-t-0 lg:border-l"
          >
            <Pseudocode code={algorithm.pseudocode} activeLines={step?.lines} />
          </aside>
        )}
      </div>
      {shown.complexity && (
        <dl className="flex flex-wrap gap-x-10 gap-y-1 border-t bg-surface px-5 py-2.5 text-xl">
          <div className="flex gap-2.5">
            <dt className="text-muted">Time</dt>
            <dd className="font-mono font-medium">{entry.time}</dd>
          </div>
          <div className="flex gap-2.5">
            <dt className="text-muted">Space</dt>
            <dd className="font-mono font-medium">{entry.space}</dd>
          </div>
        </dl>
      )}
      {shown.variables && (
        <div className="max-h-[30vh] overflow-y-auto border-t bg-surface">
          <StatePanel />
        </div>
      )}
      <section aria-label="Execution" className="border-t bg-surface">
        {shown.explanation && (
          <p aria-live="polite" className="min-h-20 px-5 py-3 text-2xl leading-snug">
            <span className="font-semibold text-highlight">{step?.op ?? "Nothing to run"}. </span>
            {step?.text}
            {step?.result && <strong className="ml-2">Result: {step.result}</strong>}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-x-3 border-t pr-3">
          <div className="min-w-0 flex-1 basis-80">
            <PlaybackBar />
          </div>
          <div className="flex gap-1.5 py-1.5">
            <Button
              icon={isPauseStep ? Play : CirclePause}
              aria-pressed={isPauseStep}
              disabled={!step}
              onClick={() => togglePausePoint(index)}
            >
              {isPauseStep ? "Do not pause here" : "Pause at this step"}
            </Button>
            {pausePoints.length > 0 && (
              <>
                <Button onClick={restart}>Play to step {(pausePoints[0] ?? 0) + 1}</Button>
                <Button onClick={clearPausePoints}>
                  Remove{" "}
                  {pausePoints.length === 1 ? "the pause" : `all ${pausePoints.length} pauses`}
                </Button>
              </>
            )}
          </div>
        </div>
      </section>
      {link && (
        <Dialog title="Open this state on another device" onClose={() => setLink(null)}>
          <div className="flex flex-col items-center gap-3 text-sm">
            <QrCode text={link} size={420} />
            <p className="leading-relaxed text-muted">
              The code contains the input and the current step. Your notes are not part of it.
            </p>
          </div>
        </Dialog>
      )}
    </div>
  );
}

/** A transparent layer above the visualization. What is drawn on it is never stored. */
function AnnotationLayer({
  tool,
  marks,
  onChange,
  children,
}: {
  tool: Tool;
  marks: readonly Mark[];
  onChange: (marks: readonly Mark[]) => void;
  children: ReactNode;
}) {
  const ref = useRef<SVGSVGElement>(null);
  const [draft, setDraft] = useState<readonly (readonly [number, number])[]>([]);
  const [writing, setWriting] = useState<readonly [number, number] | null>(null);
  const positionOf = (e: PointerEvent): readonly [number, number] => {
    const box = ref.current?.getBoundingClientRect();
    return [e.clientX - (box?.left ?? 0), e.clientY - (box?.top ?? 0)];
  };
  const highlight = (e: PointerEvent) => {
    const frame = ref.current?.getBoundingClientRect();
    const element = document
      .elementsFromPoint(e.clientX, e.clientY)
      .map((x) => x.closest(ELEMENTS))
      .find((x) => x !== null);
    if (!frame || !element) return;
    const r = element.getBoundingClientRect();
    const mark = { x: r.x - frame.x - 5, y: r.y - frame.y - 5, w: r.width + 10, h: r.height + 10 };
    const at = marks.findIndex(
      (m) => m.kind === "box" && Math.hypot(m.x - mark.x, m.y - mark.y) < 4,
    );
    // Choosing a highlighted element again removes the highlight.
    onChange(at === -1 ? [...marks, { kind: "box", ...mark }] : marks.filter((_, i) => i !== at));
  };
  const line = (points: readonly (readonly [number, number])[]) =>
    points.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`).join("");

  return (
    <div className="relative min-h-0 min-w-0 flex-1 max-lg:min-h-80">
      {children}
      <svg
        ref={ref}
        role="img"
        aria-label={`${marks.length} annotations`}
        className={cx(
          "absolute inset-0 z-20 size-full touch-none",
          tool === "point" ? "pointer-events-none" : "cursor-crosshair",
        )}
        onPointerDown={(e) => {
          if (tool === "highlight") highlight(e);
          else if (tool === "write") {
            e.preventDefault();
            setWriting(positionOf(e));
          } else if (tool === "draw") {
            e.currentTarget.setPointerCapture(e.pointerId);
            setDraft([positionOf(e)]);
          }
        }}
        onPointerMove={(e) => {
          if (draft.length > 0) setDraft([...draft, positionOf(e)]);
        }}
        onPointerUp={() => {
          if (draft.length > 1) onChange([...marks, { kind: "line", points: draft }]);
          setDraft([]);
        }}
      >
        {marks.map((mark, i) =>
          mark.kind === "box" ? (
            <rect
              key={i}
              x={mark.x}
              y={mark.y}
              width={mark.w}
              height={mark.h}
              rx={12}
              className="fill-highlight/15 stroke-highlight"
              strokeWidth={4}
            />
          ) : mark.kind === "line" ? (
            <path
              key={i}
              d={line(mark.points)}
              fill="none"
              strokeWidth={4}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="stroke-highlight"
            />
          ) : (
            <text
              key={i}
              x={mark.x}
              y={mark.y}
              className="graph-halo fill-highlight text-[22px] font-semibold"
            >
              {mark.text}
            </text>
          ),
        )}
        {draft.length > 1 && (
          <path
            d={line(draft)}
            fill="none"
            strokeWidth={4}
            strokeLinecap="round"
            className="stroke-highlight"
          />
        )}
      </svg>
      {writing && (
        <form
          className="absolute z-30"
          style={{ left: writing[0], top: writing[1] - 20 }}
          onSubmit={(e) => {
            e.preventDefault();
            const text = String(new FormData(e.currentTarget).get("text") ?? "").trim();
            if (text) onChange([...marks, { kind: "text", x: writing[0], y: writing[1], text }]);
            setWriting(null);
          }}
        >
          <input
            name="text"
            autoFocus
            maxLength={80}
            aria-label="Text to write here"
            onBlur={(e) => e.currentTarget.form?.requestSubmit()}
            className="w-56 rounded-md border-2 border-highlight bg-surface px-2 py-1 text-lg"
          />
        </form>
      )}
    </div>
  );
}
