"use client";

import { useRef, useState } from "react";
import { Dices, Download, Eraser, Upload, WandSparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { GRAPH_TEMPLATES } from "@/data/graph-templates";
import { useWorkspaceStore } from "@/store/workspace-store";
import type { Graph, GraphInput } from "@/types/graph";
import type { GraphField } from "@/types/input";
import { cx } from "@/utils/format";
import {
  buildAdjacencyList,
  findEdge,
  labelsOf,
  MAX_VERTICES,
  MAX_WEIGHT,
  sortedVertices,
} from "@/utils/graph";
import { describeGraph } from "@/utils/graph-info";
import { exportGraph, importGraph } from "@/utils/graph-json";
import {
  createRandomGraph,
  graphOptionsProblem,
  type RandomGraphOptions,
} from "@/utils/random-graph";
import { INPUT_CLASS } from "./draft-input";
import { Small } from "./field-editor";

export function GraphPanel({ input, field }: { input: GraphInput; field: GraphField }) {
  const { graph } = input;
  const { setDirected, replaceGraph, arrange, clearGraph } = useWorkspaceStore.getState();
  return (
    <div className="space-y-3">
      <SegmentedControl
        label="Edge direction"
        value={graph.directed ? "directed" : "undirected"}
        options={[
          { value: "undirected", label: "Undirected" },
          { value: "directed", label: "Directed" },
        ]}
        onChange={(value) => setDirected(value === "directed")}
      />
      <label className="block space-y-1 text-sm font-medium">
        Example graphs
        <select
          value=""
          onChange={(event) => {
            const template = GRAPH_TEMPLATES.find((t) => t.name === event.target.value);
            if (template) replaceGraph(template.input);
          }}
          className={cx(INPUT_CLASS, "w-full font-sans font-normal")}
        >
          <option value="" disabled>
            Load an example…
          </option>
          {GRAPH_TEMPLATES.map((t) => (
            <option key={t.name}>{t.name}</option>
          ))}
        </select>
      </label>
      <div className="flex flex-wrap gap-2">
        <Button
          icon={WandSparkles}
          disabled={graph.vertices.length < 2}
          onClick={arrange}
          title="Arrange the vertices automatically"
        >
          Arrange
        </Button>
        <Button
          icon={Eraser}
          disabled={graph.vertices.length === 0}
          onClick={clearGraph}
          title="Remove every vertex and edge"
        >
          Clear
        </Button>
      </div>
      <Panel title="Random graph">
        <RandomGraphForm directed={graph.directed} weighted={field.weighted} />
      </Panel>
      <Panel title="Graph information">
        <GraphFacts graph={graph} />
      </Panel>
      <Panel title="Representations">
        <Representations graph={graph} />
      </Panel>
      <Panel title="Import and export">
        <Transfer input={input} />
      </Panel>
    </div>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  const [isOpen, setOpen] = useState(false);
  return (
    <details
      open={isOpen}
      onToggle={(event) => setOpen(event.currentTarget.open)}
      className="rounded-md border border-line"
    >
      <summary className="px-2.5 py-1.5 text-sm font-medium">{title}</summary>
      {isOpen && <div className="px-2.5 pb-2.5">{children}</div>}
    </details>
  );
}

function RandomGraphForm({ directed, weighted }: { directed: boolean; weighted: boolean }) {
  const [options, setOptions] = useState<RandomGraphOptions>({
    vertices: 8,
    edges: 11,
    minWeight: 1,
    maxWeight: 9,
    seed: 1,
    directed,
    connected: true,
    acyclic: false,
  });
  const [allowNegative, setAllowNegative] = useState(false);
  const replaceGraph = useWorkspaceStore((s) => s.replaceGraph);
  const update = (patch: Partial<RandomGraphOptions>) => setOptions({ ...options, ...patch });
  const problem = graphOptionsProblem(options);
  const most =
    (options.vertices * (options.vertices - 1)) / (options.directed && !options.acyclic ? 1 : 2);
  const generate = (seed: number) => {
    update({ seed });
    replaceGraph({ graph: createRandomGraph({ ...options, seed }), source: "A", target: null });
  };
  const toggle = (label: string, checked: boolean, onChange: (checked: boolean) => void) => (
    <label className="flex items-center gap-2 text-fg">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="size-4 accent-primary"
      />
      {label}
    </label>
  );
  return (
    <div className="grid grid-cols-2 gap-2 text-xs text-muted">
      <Small
        label="Vertices"
        value={options.vertices}
        min={1}
        max={MAX_VERTICES}
        onChange={(vertices) => update({ vertices })}
      />
      <Small
        label="Edges"
        value={options.edges}
        min={0}
        max={MAX_VERTICES * (MAX_VERTICES - 1)}
        onChange={(edges) => update({ edges })}
      />
      <label className="col-span-2 space-y-1">
        Density: {most === 0 ? 0 : Math.round((options.edges / most) * 100)}% of {most} possible
        edges
        <input
          type="range"
          min={0}
          max={100}
          value={most === 0 ? 0 : Math.min(100, Math.round((options.edges / most) * 100))}
          onChange={(e) => update({ edges: Math.round((e.target.valueAsNumber / 100) * most) })}
          className="w-full accent-primary"
        />
      </label>
      {weighted && (
        <>
          <Small
            label="Minimum weight"
            value={options.minWeight}
            min={allowNegative ? -MAX_WEIGHT : 0}
            max={MAX_WEIGHT}
            onChange={(minWeight) => update({ minWeight })}
          />
          <Small
            label="Maximum weight"
            value={options.maxWeight}
            min={allowNegative ? -MAX_WEIGHT : 0}
            max={MAX_WEIGHT}
            onChange={(maxWeight) => update({ maxWeight })}
          />
        </>
      )}
      <Small
        label="Seed"
        value={options.seed}
        min={0}
        max={99_999}
        onChange={(seed) => update({ seed })}
      />
      <div className="col-span-2 grid gap-1.5">
        {toggle("Directed", options.directed, (value) =>
          update({ directed: value, acyclic: value && options.acyclic }),
        )}
        {toggle("Acyclic (DAG)", options.acyclic, (value) =>
          update({ acyclic: value, directed: value || options.directed }),
        )}
        {toggle("Connected", options.connected, (connected) => update({ connected }))}
        {weighted &&
          toggle("Allow negative weights", allowNegative, (value) => {
            setAllowNegative(value);
            update({
              minWeight: value ? -5 : Math.max(0, options.minWeight),
              maxWeight: Math.max(0, options.maxWeight),
            });
          })}
      </div>
      {problem && (
        <p role="alert" className="col-span-2 font-medium text-(--bad-stroke)">
          {problem}
        </p>
      )}
      <Button disabled={problem !== null} onClick={() => generate(options.seed)}>
        Generate
      </Button>
      <Button
        icon={Dices}
        disabled={problem !== null}
        onClick={() => generate(Math.floor(Math.random() * 10_000))}
      >
        New seed
      </Button>
    </div>
  );
}

function GraphFacts({ graph }: { graph: Graph }) {
  const info = describeGraph(graph);
  const yesNo = (value: boolean) => (value ? "Yes" : "No");
  const facts: [string, string][] = [
    ["Vertices", String(info.vertices)],
    ["Edges", String(info.edges)],
    ["Density", `${Math.round(info.density * 100)}%`],
    ["Direction", graph.directed ? "Directed" : "Undirected"],
    ["Weights", info.hasWeights ? "Weighted" : "All weights are 1"],
    ["Negative edges", yesNo(info.hasNegativeEdge)],
    [
      graph.directed ? "Weakly connected" : "Connected",
      info.components <= 1 ? "Yes" : `No, ${info.components} components`,
    ],
    ...(info.stronglyConnected === null
      ? []
      : [["Strongly connected", yesNo(info.stronglyConnected)] satisfies [string, string]]),
    ["Contains a cycle", yesNo(info.hasCycle)],
  ];
  return (
    <dl className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-1 text-xs">
      {facts.map(([name, value]) => (
        <div key={name} className="contents">
          <dt className="text-muted">{name}</dt>
          <dd className="text-right font-medium">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

const FORMS = [
  { value: "list", label: "List" },
  { value: "matrix", label: "Matrix" },
  { value: "edges", label: "Edges" },
] as const;

/** Generated from the graph on every render, so they can never disagree with the drawing. */
function Representations({ graph }: { graph: Graph }) {
  const [form, setForm] = useState<(typeof FORMS)[number]["value"]>("list");
  const labels = labelsOf(graph);
  const vertices = sortedVertices(graph);
  const adjacency = buildAdjacencyList(graph);
  return (
    <div className="space-y-2">
      <SegmentedControl label="Representation" value={form} options={FORMS} onChange={setForm} />
      <div
        className="max-h-56 overflow-auto font-mono text-xs leading-relaxed"
        tabIndex={0}
        role="region"
        aria-label="Graph representation"
      >
        {form === "list" && (
          <ul>
            {vertices.map((v) => (
              <li key={v.id}>
                <span className="font-semibold">{v.label}</span>
                <span className="text-muted"> → </span>
                {adjacency
                  .get(v.id)
                  ?.map((n) => `${labels.get(n.vertex)} (${n.weight})`)
                  .join(", ") || "∅"}
              </li>
            ))}
          </ul>
        )}
        {form === "edges" && (
          <ul>
            {graph.edges.map((e) => (
              <li key={e.id}>
                ({labels.get(e.source)}, {labels.get(e.target)}, {e.weight})
              </li>
            ))}
          </ul>
        )}
        {form === "matrix" && (
          <table className="text-center tabular-nums">
            <thead>
              <tr>
                <th>
                  <span className="sr-only">From</span>
                </th>
                {vertices.map((v) => (
                  <th key={v.id} scope="col" className="min-w-7 px-1">
                    {v.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {vertices.map((row) => (
                <tr key={row.id}>
                  <th scope="row" className="px-1">
                    {row.label}
                  </th>
                  {vertices.map((column) => {
                    const edge = findEdge(graph, row.id, column.id);
                    return edge ? (
                      <td key={column.id} className="bg-raised px-1 font-medium">
                        {edge.weight}
                      </td>
                    ) : (
                      <td key={column.id} className="px-1 text-muted" title="No edge">
                        ·
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <p className="text-xs text-muted">
        {form === "matrix"
          ? "A dot means that there is no edge, which is different from weight 0."
          : "Weights are in parentheses or in the last position."}
      </p>
    </div>
  );
}

function Transfer({ input }: { input: GraphInput }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<{ text: string; isError: boolean } | null>(null);
  const replaceGraph = useWorkspaceStore((s) => s.replaceGraph);
  const download = () => {
    const url = URL.createObjectURL(new Blob([exportGraph(input)], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "algoscope-graph.json";
    link.click();
    URL.revokeObjectURL(url);
  };
  const upload = async (file: File | undefined) => {
    if (!file) return;
    try {
      replaceGraph(importGraph(await file.text()));
      setMessage({ text: `Imported ${file.name}.`, isError: false });
    } catch (error) {
      setMessage({
        text: error instanceof Error ? error.message : "The file could not be read.",
        isError: true,
      });
    }
  };
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <Button icon={Download} onClick={download}>
          Export JSON
        </Button>
        <Button icon={Upload} onClick={() => fileRef.current?.click()}>
          Import JSON
        </Button>
        <input
          ref={fileRef}
          type="file"
          accept=".json,application/json"
          aria-label="Graph file"
          className="hidden"
          onChange={(event) => {
            void upload(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
      </div>
      {message && (
        <p
          role="status"
          className={cx(
            "text-xs",
            message.isError ? "font-medium text-(--bad-stroke)" : "text-muted",
          )}
        >
          {message.text}
        </p>
      )}
    </div>
  );
}
