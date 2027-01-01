"use client";

import { useState } from "react";
import { DraftInput, INPUT_CLASS, NumberInput } from "./draft-input";
import { Button } from "@/components/ui/button";
import { useWorkspaceStore } from "@/store/workspace-store";
import type { Operation, OperationsField, OperationSpec } from "@/types/input";
import { cx } from "@/utils/format";

/** One form per operation of a data structure, and the log they add to. */
export function OperationsPanel({
  field,
  log,
}: {
  field: OperationsField;
  log: readonly Operation[];
}) {
  const clear = useWorkspaceStore((s) => s.setValues);
  const notice = useWorkspaceStore((s) => s.notice);
  return (
    <div className="space-y-3">
      <div className="space-y-2">
        {field.operations.map((spec) => (
          <OperationForm key={spec.id} spec={spec} />
        ))}
      </div>
      {notice && (
        <p role="alert" className="text-xs font-medium text-highlight">
          {notice}
        </p>
      )}
      <details className="rounded-md border border-line">
        <summary className="px-2.5 py-1.5 text-sm font-medium">
          Operation log ({log.length} of {field.maxLength})
        </summary>
        <ol className="max-h-40 list-decimal overflow-y-auto py-1 pr-2 pl-9 font-mono text-xs text-muted">
          {log.map(({ op, args }, i) => (
            <li key={i} className={cx(i === log.length - 1 && "text-fg")}>
              {op} {args.join(" ")}
            </li>
          ))}
        </ol>
        <div className="p-2">
          <Button disabled={log.length === 0} onClick={() => clear({ log: [] })}>
            Start empty
          </Button>
        </div>
      </details>
      {field.help && <p className="text-xs leading-relaxed text-muted">{field.help}</p>}
    </div>
  );
}

function OperationForm({ spec }: { spec: OperationSpec }) {
  const [args, setArgs] = useState(() => spec.args.map((a) => a.initial));
  const run = useWorkspaceStore((s) => s.runOperation);
  const update = (i: number, value: string | number) =>
    setArgs(args.map((a, j) => (j === i ? value : a)));
  return (
    <form
      className="flex flex-wrap items-center gap-1.5"
      onSubmit={(event) => {
        event.preventDefault();
        run({ op: spec.id, args });
      }}
    >
      <Button
        type="submit"
        variant={spec.args.length > 0 ? "primary" : "outline"}
        className="min-w-24"
      >
        {spec.label}
      </Button>
      {spec.args.map((arg, i) => {
        const name = `${arg.label} for ${spec.label.toLowerCase()}`;
        return arg.type === "int" ? (
          <NumberInput
            key={arg.label}
            aria-label={name}
            title={arg.label}
            value={Number(args[i])}
            min={arg.min ?? -99}
            max={arg.max ?? 999}
            onCommit={(n) => update(i, n)}
            className="w-18"
          />
        ) : (
          <DraftInput
            key={arg.label}
            aria-label={name}
            title={arg.label}
            value={String(args[i])}
            maxLength={arg.maxLength}
            spellCheck={false}
            autoComplete="off"
            format={(v) => v}
            parse={(text) => text}
            onCommit={(text) => update(i, text)}
            className={cx(INPUT_CLASS, (arg.maxLength ?? 0) > 10 ? "w-36" : "w-24")}
          />
        );
      })}
    </form>
  );
}
