import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { bfs } from "@/algorithms/graph/bfs";
import { generateNumbers } from "@/benchmark/datasets";
import * as sorts from "@/benchmark/raw/sorts";
import { createOps } from "@/benchmark/types";
import { getGroup, PRESETS } from "@/compare/groups";
import { groupDefaults, runLane } from "@/compare/run";
import { getProblem, PROBLEMS } from "@/counterexamples/problems";
import { CHALLENGES } from "@/learning/challenges";
import { createPredictions } from "@/learning/predictions";

/** Every number on these previews is computed when the page is built. */
export function ToolPreviews() {
  return (
    <div className="mt-8 grid gap-x-12 gap-y-12 md:grid-cols-2">
      <ComparePreview />
      <BenchmarkPreview />
      <CounterexamplePreview />
      <PracticePreview />
    </div>
  );
}

function Preview({
  title,
  text,
  href,
  action,
  children,
}: {
  title: string;
  text: string;
  href: string;
  action: string;
  children: ReactNode;
}) {
  return (
    <article className="flex min-w-0 flex-col">
      <h3 className="text-xl font-semibold tracking-tight">{title}</h3>
      <p className="mt-1.5 leading-relaxed text-muted">{text}</p>
      <div className="mt-4 flex-1 rounded-xl border bg-surface p-4 text-sm">{children}</div>
      <Link
        href={href}
        className="mt-3 inline-flex w-fit items-center gap-1.5 font-medium text-secondary hover:underline"
      >
        {action}
        <ArrowRight className="size-4" aria-hidden="true" />
      </Link>
    </article>
  );
}

function ComparePreview() {
  const preset = PRESETS.find((p) => p.id === "merge-quick");
  const group = preset && getGroup(preset.group);
  if (!preset || !group) return null;
  const values = { ...groupDefaults(group), ...preset.values };
  const metric = group.metrics.findIndex((m) => m.id === "comparisons");
  const rows = group.lanes.slice(0, 5).map((lane) => {
    const run = runLane(group, lane, values);
    return { name: lane.name, count: run.metrics[metric]?.at(-1) ?? 0 };
  });
  const most = Math.max(...rows.map((r) => r.count));
  return (
    <Preview
      title="Compare"
      text="Run up to four algorithms on the same input and step through them side by side."
      href="/compare"
      action="Compare algorithms"
    >
      <table className="w-full text-left">
        <caption className="pb-2 text-left text-muted">
          Comparisons on {(values.values as readonly number[]).join(", ")}
        </caption>
        <tbody>
          {rows.map(({ name, count }) => (
            <tr key={name}>
              <th scope="row" className="py-1 pr-3 font-normal whitespace-nowrap">
                {name}
              </th>
              <td className="w-full">
                <div
                  aria-hidden="true"
                  className="h-2.5 rounded-sm bg-secondary"
                  style={{ width: `${(count / most) * 100}%` }}
                />
              </td>
              <td className="pl-3 text-right font-mono tabular-nums">{count}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Preview>
  );
}

function BenchmarkPreview() {
  const sizes = [256, 512, 1024];
  const count = (sort: typeof sorts.merge, n: number) => {
    const ops = createOps();
    sort(generateNumbers(n, { distribution: "random", density: 0, seed: 1 }), ops);
    return ops.comparisons;
  };
  return (
    <Preview
      title="Benchmark"
      text="Measure real running times in your browser, count operations, and see how well the theory fits."
      href="/benchmark"
      action="Run a benchmark"
    >
      <div className="overflow-x-auto">
        <table className="w-full text-right tabular-nums">
          <caption className="pb-2 text-left text-muted">
            Counted comparisons on random values
          </caption>
          <thead>
            <tr className="border-b text-muted">
              <th scope="col" className="py-1.5 text-left font-medium">
                Size
              </th>
              {sizes.map((n) => (
                <th key={n} scope="col" className="py-1.5 pl-3 font-medium">
                  {n.toLocaleString("en-US")}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(
              [
                ["Insertion sort", sorts.insertion],
                ["Merge sort", sorts.merge],
              ] as const
            ).map(([name, sort]) => (
              <tr key={name} className="border-b last:border-0">
                <th scope="row" className="py-1.5 text-left font-normal">
                  {name}
                </th>
                {sizes.map((n) => (
                  <td key={n} className="py-1.5 pl-3 font-mono">
                    {count(sort, n).toLocaleString("en-US")}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 leading-relaxed text-muted">
        When the size doubles, the first row grows about four times and the second a little more
        than twice.
      </p>
    </Preview>
  );
}

function CounterexamplePreview() {
  const problem = getProblem("coins");
  const values = problem?.examples[0]?.values;
  const verdict = values && problem.judge("largest", values);
  if (!verdict) return null;
  return (
    <Preview
      title="Counterexamples"
      text={`Some strategies sound right and are wrong. Search for an input that breaks them, in ${PROBLEMS.length} problems.`}
      href="/counterexamples"
      action="Find a counterexample"
    >
      <p className="font-semibold">{problem.question}</p>
      <p className="mt-1 font-mono text-[0.8rem] text-muted">{problem.describe(values)}</p>
      <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
        <dt className="text-muted">Largest first</dt>
        <dd>{verdict.flawed}</dd>
        <dt className="text-muted">Optimal</dt>
        <dd>{verdict.reference}</dd>
      </dl>
      <p className="mt-3 leading-relaxed text-muted">{verdict.decision.text}</p>
    </Preview>
  );
}

function PracticePreview() {
  const { runs, questions } = createPredictions("bfs", bfs, 1);
  const candidates = questions.flatMap((question) => {
    const queue = runs[question.run]?.history
      .at(question.step)
      ?.views.find((v) => v.kind === "sequence" && v.title === "Queue");
    return question.kind === "vertex" && queue?.kind === "sequence" ? [{ question, queue }] : [];
  });
  // With a single vertex in the queue, the question would answer itself.
  const shown = candidates.find((c) => c.queue.items.length > 1) ?? candidates[0];
  if (!shown) return null;
  const { question, queue } = shown;
  return (
    <Preview
      title="Practice"
      text={`Predict the next step, run an algorithm by hand, or solve one of ${CHALLENGES.length} challenges with hints.`}
      href="/practice"
      action="Answer questions like this one"
    >
      <p className="text-muted">Breadth-first search, after step {question.step + 1}</p>
      <p className="mt-1 font-semibold">{question.prompt}</p>
      <p className="mt-3">Queue, front first</p>
      <ul className="mt-1 flex gap-1.5">
        {queue.items.map((item) => (
          <li
            key={item.id}
            className="grid size-8 place-items-center rounded-md border bg-bg font-mono font-medium"
          >
            {item.label}
          </li>
        ))}
      </ul>
      <p className="mt-3 leading-relaxed text-muted">{question.hints[0]}</p>
    </Preview>
  );
}
