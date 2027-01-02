"use client";

import { useState } from "react";
import { Dices, LayoutGrid } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GraphScene } from "@/components/visualization/graph-scene";
import { GridView } from "@/components/visualization/grid-view";
import { useDraft } from "@/hooks/use-draft";
import type { GraphInput } from "@/types/graph";
import type {
  Field,
  Fields,
  FieldValue,
  GraphField,
  GridField,
  GridInput,
  Operation,
  OperationsField,
  Values,
} from "@/types/input";
import { cx } from "@/utils/format";
import { firstVertexId, setDirected, sortedVertices } from "@/utils/graph";
import { autoLayout } from "@/utils/graph-layout";
import { graphToText, operationsToText, textToGraph, textToOperations } from "@/utils/input-text";
import { createRandomGraph } from "@/utils/random-graph";
import { INPUT_CLASS, NumberInput } from "./draft-input";
import { FieldEditor } from "./field-editor";
import { editGrid, GridTools, useGridTool } from "./grid-tools";
import { fitBox } from "@/components/visualization/geometry";

/** Editors for a set of fields that are not tied to the playground. */
export function InputEditor({
  fields,
  values,
  onChange,
}: {
  fields: Fields;
  values: Values;
  onChange: (patch: Values) => void;
}) {
  return (
    <div className="space-y-4">
      {Object.entries(fields).map(([key, field]) => (
        <AnyField
          key={key}
          field={field}
          value={values[key] ?? field.default}
          values={values}
          onChange={(value) => onChange({ [key]: value })}
        />
      ))}
    </div>
  );
}

interface AnyFieldProps {
  field: Field;
  value: FieldValue;
  values: Values;
  onChange: (value: FieldValue) => void;
}

function AnyField({ field, value, values, onChange }: AnyFieldProps) {
  switch (field.type) {
    case "graph":
      return <GraphTextEditor field={field} value={value as GraphInput} onChange={onChange} />;
    case "operations":
      return (
        <OperationsTextEditor
          field={field}
          value={value as readonly Operation[]}
          onChange={onChange}
        />
      );
    case "grid":
      return <GridEditor field={field} value={value as GridInput} onChange={onChange} />;
    default:
      return <FieldEditor field={field} value={value} values={values} onChange={onChange} />;
  }
}

function GridEditor({
  field,
  value,
  onChange,
}: {
  field: GridField;
  value: GridInput;
  onChange: (value: GridInput) => void;
}) {
  const tool = useGridTool((s) => s.tool);
  const active = field.endpoints ? tool : "wall";
  return (
    <div className="space-y-2">
      <GridTools field={field} value={value} onChange={onChange} />
      <GridView
        view={{
          kind: "grid",
          title: `${field.label}, editable`,
          cells: value.walls.map((row) => row.map(() => ({ tone: "idle" }))),
        }}
        marks={value}
        editLabel={
          active === "wall" ? "Toggle wall" : active === "start" ? "Move start" : "Move target"
        }
        onEdit={(r, c) => onChange(editGrid(value, active, r, c))}
      />
    </div>
  );
}

const AREA = cx(INPUT_CLASS, "h-auto w-full py-1.5 leading-relaxed");

function GraphTextEditor({
  field,
  value,
  onChange,
}: {
  field: GraphField;
  value: GraphInput;
  onChange: (value: GraphInput) => void;
}) {
  const { text, setText } = useDraft(value, (v) => graphToText(v.graph, field.weighted));
  const [seed, setSeed] = useState(1);
  const [size, setSize] = useState(6);
  const options = { ...field, directed: value.graph.directed };
  const parsed = textToGraph(text, options, value.graph);
  const vertices = sortedVertices(value.graph);

  const withEnds = (graph: GraphInput["graph"]): GraphInput => {
    const exists = (id: string | null) => graph.vertices.some((v) => v.id === id);
    return {
      graph,
      source: exists(value.source) ? value.source : firstVertexId(graph),
      target: exists(value.target)
        ? value.target
        : field.needsTarget
          ? (sortedVertices(graph).at(-1)?.id ?? null)
          : null,
    };
  };
  const randomize = () =>
    onChange(
      withEnds(
        createRandomGraph({
          vertices: size,
          edges: Math.min(Math.round(size * 1.6), (size * (size - 1)) / 2),
          minWeight: 1,
          maxWeight: field.weighted ? 9 : 1,
          seed,
          directed: value.graph.directed,
          connected: true,
          acyclic: false,
        }),
      ),
    );
  const end = (kind: "source" | "target", label: string) => (
    <label className="flex items-center gap-2 text-sm">
      {label}
      <select
        value={value[kind] ?? ""}
        onChange={(e) => onChange({ ...value, [kind]: e.target.value })}
        className={cx(INPUT_CLASS, "font-sans")}
      >
        {vertices.map((v) => (
          <option key={v.id} value={v.id}>
            {v.label}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <div className="space-y-2">
      <label className="block space-y-1">
        <span className="text-sm font-medium">{field.label}, one edge per line</span>
        <textarea
          rows={6}
          value={text}
          spellCheck={false}
          aria-invalid={!parsed.ok}
          onChange={(e) => {
            const next = textToGraph(e.target.value, options, value.graph);
            if (!next.ok) return setText(e.target.value);
            const input = withEnds(next.value);
            setText(e.target.value, input);
            onChange(input);
          }}
          className={AREA}
        />
      </label>
      {parsed.ok ? (
        <p className="text-xs leading-relaxed text-muted">
          {field.weighted ? "For example A B 4, where 4 is the weight." : "For example A B."} A name
          alone adds a vertex without edges.
        </p>
      ) : (
        <p role="alert" className="text-xs font-medium text-(--bad-stroke)">
          {parsed.message} The last valid graph is still in use.
        </p>
      )}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={value.graph.directed}
            onChange={(e) =>
              onChange({ ...value, graph: setDirected(value.graph, e.target.checked) })
            }
            className="size-4 accent-primary"
          />
          Directed
        </label>
        {field.needsSource && end("source", "Start")}
        {field.needsTarget && end("target", "Target")}
      </div>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <label className="flex items-center gap-1.5">
          Vertices
          <NumberInput
            value={size}
            min={2}
            max={Math.min(field.maxVertices, 10)}
            onCommit={setSize}
            className="w-14"
          />
        </label>
        <label className="flex items-center gap-1.5">
          Seed
          <NumberInput value={seed} min={0} max={99999} onCommit={setSeed} className="w-18" />
        </label>
        <Button icon={Dices} onClick={randomize}>
          Random graph
        </Button>
        <Button
          icon={LayoutGrid}
          onClick={() => onChange({ ...value, graph: autoLayout(value.graph) })}
        >
          Arrange
        </Button>
      </div>
    </div>
  );
}

/** A graph drawn as large as its box allows. */
export function GraphFigure({
  input,
  view = null,
  field,
  className,
  onVertex,
}: {
  input: GraphInput;
  view?: Parameters<typeof GraphScene>[0]["view"];
  field: Pick<GraphField, "weighted" | "needsSource" | "needsTarget">;
  className?: string;
  /** A shortcut for the mouse. Offer the same choice as a control next to the graph. */
  onVertex?: (id: string) => void;
}) {
  const { vertices, edges } = input.graph;
  const names = vertices.map((v) => v.label).join(", ");
  return (
    <svg
      viewBox={fitBox(vertices)}
      role="img"
      aria-label={`Graph with ${vertices.length} vertices (${names}) and ${edges.length} edges`}
      className={cx("block h-full w-full", className)}
    >
      <GraphScene
        input={input}
        view={view}
        showWeights={field.weighted}
        showSource={field.needsSource}
        showTarget={field.needsTarget}
        {...(onVertex && {
          vertexProps: (v) => ({ onClick: () => onVertex(v.id), className: "cursor-pointer" }),
        })}
      />
    </svg>
  );
}

function OperationsTextEditor({
  field,
  value,
  onChange,
}: {
  field: OperationsField;
  value: readonly Operation[];
  onChange: (value: readonly Operation[]) => void;
}) {
  const { text, setText } = useDraft(value, operationsToText);
  const parse = (t: string) => {
    const result = textToOperations(t, field.operations);
    return result.ok && result.value.length > field.maxLength
      ? ({ ok: false, message: `Use at most ${field.maxLength} operations.` } as const)
      : result;
  };
  const parsed = parse(text);
  return (
    <div className="space-y-1">
      <label className="block space-y-1">
        <span className="text-sm font-medium">{field.label}, one per line</span>
        <textarea
          rows={8}
          value={text}
          spellCheck={false}
          aria-invalid={!parsed.ok}
          onChange={(e) => {
            const next = parse(e.target.value);
            setText(e.target.value, next.ok ? next.value : undefined);
            if (next.ok) onChange(next.value);
          }}
          className={AREA}
        />
      </label>
      <p
        role={parsed.ok ? undefined : "alert"}
        className={cx("text-xs", parsed.ok ? "text-muted" : "font-medium text-(--bad-stroke)")}
      >
        {parsed.ok
          ? field.operations
              .map((o) => [o.id, ...o.args.map((a) => a.label.toLowerCase())].join(" "))
              .join(", ")
          : parsed.message}
      </p>
    </div>
  );
}
