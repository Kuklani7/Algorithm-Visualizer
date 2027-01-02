"use client";

import { useState } from "react";
import { Search, Square } from "lucide-react";
import { INPUT_CLASS, NumberInput } from "@/components/inputs/draft-input";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import {
  METHODS,
  NOT_FOUND,
  SEARCH_LIMITS,
  type Method,
  type SearchOptions,
  type StopReason,
} from "@/counterexamples/search";
import type { CounterexampleProblem, FlawedStrategy } from "@/counterexamples/types";
import type { useCounterexampleSearch } from "@/hooks/use-counterexample-search";
import type { Values } from "@/types/input";
import { cx } from "@/utils/format";

const METHOD_IDS = Object.keys(METHODS) as Method[];

const REASONS: Readonly<Record<StopReason, string>> = {
  found: "",
  attempts: "All attempts were used.",
  time: "The time limit was reached.",
  exhausted: "There are no further inputs of this kind.",
  cancelled: "The search was cancelled.",
};

interface SearchPanelProps {
  problem: CounterexampleProblem;
  strategy: FlawedStrategy;
  search: ReturnType<typeof useCounterexampleSearch>;
  shown: Values;
  onShow: (values: Values) => void;
}

export function SearchPanel({ problem, strategy, search, shown, onShow }: SearchPanelProps) {
  const [options, setOptions] = useState<SearchOptions>({
    method: "random",
    seed: 1,
    maxAttempts: 20_000,
    maxSize: problem.size.max,
    seconds: 10,
    wanted: 3,
  });
  const set = (patch: Partial<SearchOptions>) => setOptions((o) => ({ ...o, ...patch }));
  const { status, progress, reason } = search;
  const isSearching = status === "searching";
  const start = (o: SearchOptions) => search.start(problem.id, strategy.id, o);
  const canRepeat = status === "done" && options.method === "random";
  const describedShown = problem.describe(shown);

  const number = (
    label: string,
    key: "seed" | "maxAttempts" | "maxSize" | "seconds" | "wanted",
    min: number,
    max: number,
  ) => (
    <label className="flex items-center justify-between gap-3">
      {label}
      <NumberInput
        value={options[key]}
        min={min}
        max={max}
        disabled={isSearching}
        onCommit={(value) => set({ [key]: value })}
        className="w-24"
      />
    </label>
  );

  return (
    <Panel title="Search for an input">
      <div className="space-y-3 text-sm">
        <label className="block space-y-1 font-medium">
          <span>Method</span>
          <select
            value={options.method}
            disabled={isSearching}
            onChange={(e) => {
              const method = METHOD_IDS.find((m) => m === e.target.value);
              if (method) set({ method });
            }}
            className={cx(INPUT_CLASS, "h-9 w-full font-sans")}
          >
            {METHOD_IDS.map((m) => (
              <option key={m} value={m}>
                {METHODS[m].label}
              </option>
            ))}
          </select>
        </label>
        <p className="text-xs leading-relaxed text-muted">{METHODS[options.method].help}</p>
        {options.method === "random" && number("Seed", "seed", 0, 999_999)}
        {options.method !== "examples" && (
          <>
            {number(problem.size.label, "maxSize", 3, problem.size.max)}
            {number(
              "Most attempts",
              "maxAttempts",
              SEARCH_LIMITS.attempts.min,
              SEARCH_LIMITS.attempts.max,
            )}
            {number("Seconds", "seconds", SEARCH_LIMITS.seconds.min, SEARCH_LIMITS.seconds.max)}
            {number("Stop after finding", "wanted", 1, SEARCH_LIMITS.wanted.max)}
          </>
        )}
        {isSearching ? (
          <Button icon={Square} className="w-full" onClick={search.cancel}>
            Cancel search
          </Button>
        ) : (
          <Button
            icon={Search}
            variant="primary"
            className="w-full"
            onClick={() => {
              // Another click looks for other inputs, so the seed moves on.
              const next = canRepeat
                ? { ...options, seed: (options.seed + 1) % 1_000_000 }
                : options;
              setOptions(next);
              start(next);
            }}
          >
            {canRepeat ? "Generate another" : "Find a counterexample"}
          </Button>
        )}
        {status !== "idle" && (
          <div aria-live="polite" data-search={status} className="space-y-2 leading-relaxed">
            <p className="text-muted tabular-nums">
              {progress.tested.toLocaleString("en-US")} tested,{" "}
              {progress.valid.toLocaleString("en-US")} of them valid, {progress.found.length} failed
            </p>
            {search.problem ? (
              <p role="alert" className="font-medium text-(--bad-stroke)">
                {search.problem}
              </p>
            ) : (
              status === "done" &&
              progress.found.length === 0 && (
                <>
                  <p className="font-medium">
                    {reason === "cancelled" ? REASONS.cancelled : NOT_FOUND}
                  </p>
                  {reason !== "cancelled" && (
                    <p className="text-muted">
                      {reason && REASONS[reason]} This is not a proof that the strategy is correct.
                    </p>
                  )}
                </>
              )
            )}
            {progress.found.length > 0 && !isSearching && (
              <ul aria-label="Counterexamples found" className="space-y-1.5">
                {progress.found.map((values) => {
                  const text = problem.describe(values);
                  return (
                    <li key={text}>
                      <button
                        type="button"
                        aria-pressed={text === describedShown}
                        onClick={() => onShow(values)}
                        className="w-full rounded-md border px-2.5 py-1.5 text-left font-mono text-xs leading-relaxed break-words hover:bg-raised aria-pressed:border-primary aria-pressed:bg-primary/10"
                      >
                        {text}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}
      </div>
    </Panel>
  );
}
