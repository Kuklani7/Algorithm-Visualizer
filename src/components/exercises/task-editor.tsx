"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import {
  ALL_ENTRIES,
  CATEGORIES,
  CATEGORY_IDS,
  entriesIn,
  isAlgorithmId,
} from "@/algorithms/catalog";
import { loadAlgorithm } from "@/algorithms/loaders";
import { INPUT_CLASS, NumberInput } from "@/components/inputs/draft-input";
import { GraphFigure, InputEditor } from "@/components/inputs/input-editor";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { IconButton } from "@/components/ui/icon-button";
import { PROBLEMS } from "@/counterexamples/problems";
import { execute } from "@/engine/execute";
import { taskGraphField, traversalTask } from "@/exercises/defaults";
import {
  EXERCISE_LIMITS,
  GROWTH_OPTIONS,
  PROPERTIES,
  PROPERTY_IDS,
  type Task,
  type TaskOf,
} from "@/exercises/schema";
import { parseValues } from "@/session/values";
import type { AlgorithmId, AlgorithmModule } from "@/types/algorithm";
import type { GraphInput } from "@/types/graph";
import type { Values } from "@/types/input";
import { cx } from "@/utils/format";

interface EditorProps<T extends Task> {
  task: T;
  onChange: (task: T) => void;
}
const SELECT = cx(INPUT_CLASS, "h-9 w-full font-sans font-normal");
const LABEL = "block space-y-1.5 text-sm font-medium";

/** The part of the form that depends on the kind of exercise. */
export function TaskEditor({ task, onChange }: EditorProps<Task>) {
  switch (task.type) {
    case "traversal":
      return (
        <div className="space-y-4">
          <label className={LABEL}>
            <span>Algorithm</span>
            <select
              value={task.algorithm}
              onChange={(e) =>
                onChange(traversalTask(e.target.value as TaskOf<"traversal">["algorithm"]))
              }
              className={SELECT}
            >
              <option value="bfs">Breadth-first search</option>
              <option value="dfs">Depth-first search</option>
              <option value="topological-sort">Topological order</option>
            </select>
          </label>
          <GraphPart
            task={task}
            value={task.graph}
            onChange={(graph) => onChange({ ...task, graph })}
          />
        </div>
      );
    case "path":
    case "spanning-tree":
      return (
        <GraphPart
          task={task}
          value={task.graph}
          onChange={(graph) => onChange({ ...task, graph })}
        />
      );
    case "table":
      return (
        <div className="space-y-4">
          <AlgorithmPart
            task={task}
            ids={entriesIn("dynamic-programming").map((e) => e.id)}
            onChange={onChange}
          />
          <label className={LABEL}>
            <span>Cells to hide</span>
            <select
              value={task.hide}
              onChange={(e) =>
                onChange({ ...task, hide: e.target.value as TaskOf<"table">["hide"] })
              }
              className={SELECT}
            >
              <option value="last-cell">Only the last cell</option>
              <option value="last-row">The last row</option>
              <option value="half">Every second cell</option>
            </select>
          </label>
        </div>
      );
    case "next-operation":
      return <AlgorithmPart task={task} ids={ALL_ENTRIES.map((e) => e.id)} onChange={onChange} />;
    case "find-error":
      return <Statements task={task} onChange={onChange} />;
    case "counterexample":
      return <StrategyPart task={task} onChange={onChange} />;
    case "complexity":
      return (
        <div className="space-y-4">
          <label className={LABEL}>
            <span>Pseudocode</span>
            <textarea
              rows={6}
              value={task.code}
              maxLength={2000}
              spellCheck={false}
              onChange={(e) => onChange({ ...task, code: e.target.value })}
              className={cx(INPUT_CLASS, "h-auto w-full py-2 leading-relaxed")}
            />
          </label>
          <label className={LABEL}>
            <span>Correct answer</span>
            <select
              value={task.correct}
              onChange={(e) =>
                onChange({
                  ...task,
                  correct: GROWTH_OPTIONS.find((g) => g === e.target.value) ?? task.correct,
                })
              }
              className={SELECT}
            >
              {GROWTH_OPTIONS.map((g) => (
                <option key={g}>{g}</option>
              ))}
            </select>
          </label>
          <p className="text-sm leading-relaxed text-muted">
            The app cannot derive a running time from pseudocode. Check your answer before you share
            this.
          </p>
        </div>
      );
    case "construct":
      return <ConstructPart task={task} onChange={onChange} />;
  }
}

function GraphPart({
  task,
  value,
  onChange,
}: {
  task: Task;
  value: unknown;
  onChange: (value: GraphInput) => void;
}) {
  const field = taskGraphField(task);
  const input = value as GraphInput;
  return (
    <div className="space-y-3">
      <GraphFigure
        input={input}
        field={field}
        className="max-h-64 min-h-40 rounded-lg border bg-bg"
      />
      <InputEditor
        fields={{ graph: field }}
        values={{ graph: input }}
        onChange={(patch) => onChange(patch.graph as GraphInput)}
      />
    </div>
  );
}

function AlgorithmPart<T extends TaskOf<"table"> | TaskOf<"next-operation">>({
  task,
  ids,
  onChange,
}: EditorProps<T> & { ids: readonly AlgorithmId[] }) {
  const [loaded, setLoaded] = useState<{ id: AlgorithmId; module: AlgorithmModule } | null>(null);
  const { algorithm } = task;
  useEffect(() => {
    let isCurrent = true;
    loadAlgorithm(algorithm).then(
      (module) => isCurrent && setLoaded({ id: algorithm, module }),
      () => isCurrent && setLoaded(null),
    );
    return () => {
      isCurrent = false;
    };
  }, [algorithm]);
  return (
    <div className="space-y-4">
      <label className={LABEL}>
        <span>Algorithm</span>
        <select
          value={algorithm}
          onChange={(e) => {
            if (isAlgorithmId(e.target.value))
              onChange({
                ...task,
                algorithm: e.target.value,
                values: {},
                ...("step" in task && { step: 1 }),
              });
          }}
          className={SELECT}
        >
          {CATEGORY_IDS.map((c) => {
            const entries = entriesIn(c).filter((e) => ids.includes(e.id) && e.category === c);
            return entries.length === 0 ? null : (
              <optgroup key={c} label={CATEGORIES[c].name}>
                {entries.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name}
                  </option>
                ))}
              </optgroup>
            );
          })}
        </select>
      </label>
      {loaded?.id === algorithm && (
        <AlgorithmValues
          key={algorithm}
          module={loaded.module}
          values={task.values}
          step={"step" in task ? task.step : null}
          onChange={(patch) => onChange({ ...task, ...patch })}
        />
      )}
    </div>
  );
}

function AlgorithmValues({
  module,
  values: raw,
  step,
  onChange,
}: {
  module: AlgorithmModule;
  values: Record<string, unknown>;
  step: number | null;
  onChange: (patch: { values?: Record<string, unknown>; step?: number }) => void;
}) {
  let values: Values;
  try {
    values = parseValues(module.fields, raw);
  } catch {
    values = parseValues(module.fields, {});
  }
  const { history } = execute(module, values);
  const last = Math.max(0, history.length - 2);
  const at = Math.min(step ?? 0, last);
  return (
    <>
      <InputEditor
        fields={module.fields}
        values={values}
        onChange={(patch) => onChange({ values: { ...values, ...patch } })}
      />
      {step !== null && history.length > 1 && (
        <label className={LABEL}>
          <span>
            Shown step: {at + 1} of {history.length}
          </span>
          <input
            type="range"
            min={0}
            max={last}
            value={at}
            onChange={(e) => onChange({ step: Number(e.target.value) })}
            className="block w-full accent-primary"
          />
          <span className="block font-normal text-muted">
            Shows “{history.summaries[at]?.op}”. The answer is “{history.summaries[at + 1]?.op}”.
          </span>
        </label>
      )}
    </>
  );
}

function Statements({ task, onChange }: EditorProps<TaskOf<"find-error">>) {
  const set = (i: number, patch: Partial<TaskOf<"find-error">["statements"][number]>) =>
    onChange({
      ...task,
      statements: task.statements.map((s, j) => (i === j ? { ...s, ...patch } : s)),
    });
  return (
    <fieldset className="space-y-3">
      <legend className="mb-2 text-sm font-medium">Statements</legend>
      {task.statements.map((s, i) => (
        <div key={i} className="flex items-start gap-2">
          <div className="min-w-0 flex-1 space-y-1.5 text-sm">
            <textarea
              rows={2}
              aria-label={`Statement ${i + 1}`}
              value={s.text}
              maxLength={EXERCISE_LIMITS.text}
              onChange={(e) => set(i, { text: e.target.value })}
              className={cx(INPUT_CLASS, "h-auto w-full py-1.5 font-sans")}
            />
            <Checkbox checked={s.isWrong} onChange={(isWrong) => set(i, { isWrong })}>
              This one is wrong
            </Checkbox>
          </div>
          <IconButton
            icon={Trash2}
            label={`Delete statement ${i + 1}`}
            hint="Delete"
            tooltip={{ align: "end" }}
            disabled={task.statements.length <= 2}
            onClick={() =>
              onChange({ ...task, statements: task.statements.filter((_, j) => j !== i) })
            }
          />
        </div>
      ))}
      <Button
        icon={Plus}
        disabled={task.statements.length >= EXERCISE_LIMITS.statements}
        onClick={() =>
          onChange({
            ...task,
            statements: [...task.statements, { text: "New statement", isWrong: false }],
          })
        }
      >
        Add a statement
      </Button>
    </fieldset>
  );
}

function StrategyPart({ task, onChange }: EditorProps<TaskOf<"counterexample">>) {
  const problem = PROBLEMS.find((p) => p.id === task.problem) ?? PROBLEMS[0];
  return (
    <div className="space-y-4">
      <label className={LABEL}>
        <span>Problem</span>
        <select
          value={task.problem}
          onChange={(e) => {
            const next = PROBLEMS.find((p) => p.id === e.target.value);
            if (next)
              onChange({ ...task, problem: next.id, strategy: next.strategies[0]?.id ?? "" });
          }}
          className={SELECT}
        >
          {PROBLEMS.map((p) => (
            <option key={p.id} value={p.id}>
              {p.title}
            </option>
          ))}
        </select>
      </label>
      <label className={LABEL}>
        <span>Strategy to refute</span>
        <select
          value={task.strategy}
          onChange={(e) => onChange({ ...task, strategy: e.target.value })}
          className={SELECT}
        >
          {problem?.strategies.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}

function ConstructPart({ task, onChange }: EditorProps<TaskOf<"construct">>) {
  const count = (key: "vertices" | "edges", label: string, max: number) => (
    <div className="flex items-center gap-3">
      <Checkbox
        checked={task[key] !== null}
        onChange={(isOn) => onChange({ ...task, [key]: isOn ? 5 : null })}
      >
        {label}
      </Checkbox>
      {task[key] !== null && (
        <NumberInput
          aria-label={`${label}, number`}
          value={task[key]}
          min={key === "vertices" ? 1 : 0}
          max={max}
          onCommit={(n) => onChange({ ...task, [key]: n })}
          className="w-16"
        />
      )}
    </div>
  );
  return (
    <div className="space-y-4 text-sm">
      <fieldset className="space-y-2">
        <legend className="mb-2 font-medium">The graph has to fit all of these</legend>
        <Checkbox
          checked={task.directed}
          onChange={(directed) =>
            onChange({
              ...task,
              directed,
              example: {
                ...(task.example as GraphInput),
                graph: { ...(task.example as GraphInput).graph, directed },
              },
            })
          }
        >
          It is directed.
        </Checkbox>
        {count("vertices", "An exact number of vertices", 12)}
        {count("edges", "An exact number of edges", 40)}
        {PROPERTY_IDS.map((p) => (
          <Checkbox
            key={p}
            checked={task.properties.includes(p)}
            onChange={(isOn) =>
              onChange({
                ...task,
                properties: isOn ? [...task.properties, p] : task.properties.filter((x) => x !== p),
              })
            }
          >
            {PROPERTIES[p]}
          </Checkbox>
        ))}
      </fieldset>
      <div className="space-y-2">
        <p className="font-medium">A graph that fits</p>
        <p className="leading-relaxed text-muted">
          It shows that the exercise can be solved, and is the solution that people can reveal.
        </p>
        <GraphPart
          task={task}
          value={task.example}
          onChange={(example) => onChange({ ...task, example, directed: example.graph.directed })}
        />
      </div>
    </div>
  );
}
