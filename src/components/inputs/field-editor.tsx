"use client";

import { useId, useState, type ReactNode } from "react";
import { Dices, Minus, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { fieldProblem } from "@/engine/validate";
import { useDraft } from "@/hooks/use-draft";
import type {
  Field,
  FieldValue,
  IntField,
  IntsField,
  MatrixField,
  RowsField,
  TextField,
  Values,
} from "@/types/input";
import { cx } from "@/utils/format";
import { createRandom, randomInt } from "@/utils/random";
import { ARRAY_SHAPES, generateArray, type ArrayShape } from "@/utils/random-array";
import { INPUT_CLASS, NumberInput } from "./draft-input";
import { GridTools } from "./grid-tools";

interface EditorProps<F extends Field> {
  field: F;
  value: F["default"];
  onChange: (value: F["default"]) => void;
  values: Values;
}

const newSeed = () => Math.floor(Math.random() * 10_000);

function Labeled({
  label,
  help,
  error,
  children,
}: {
  label: string;
  help?: string;
  error?: string | null;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1">
      <div className="text-sm font-medium">{label}</div>
      {children}
      {error ? (
        <p role="alert" className="text-xs font-medium text-(--bad-stroke)">
          {error}
        </p>
      ) : (
        help && <p className="text-xs leading-relaxed text-muted">{help}</p>
      )}
    </div>
  );
}

/** Picks the right editor for a field, so a new algorithm needs no interface code. */
export function FieldEditor({
  field,
  value,
  onChange,
  values,
}: {
  field: Field;
  value: FieldValue;
  onChange: (value: FieldValue) => void;
  values: Values;
}) {
  switch (field.type) {
    case "int":
      return (
        <IntEditor field={field} value={value as number} onChange={onChange} values={values} />
      );
    case "ints":
      return (
        <IntsEditor
          field={field}
          value={value as IntsField["default"]}
          onChange={onChange}
          values={values}
        />
      );
    case "text":
      return (
        <TextEditor field={field} value={value as string} onChange={onChange} values={values} />
      );
    case "select":
      return (
        <Labeled label={field.label} help={field.help}>
          <select
            aria-label={field.label}
            value={value as string}
            onChange={(e) => onChange(e.target.value)}
            className={cx(INPUT_CLASS, "w-full font-sans")}
          >
            {field.options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </Labeled>
      );
    case "toggle":
      return (
        <div className="space-y-1">
          <label className="flex items-center gap-2 text-sm font-medium">
            <input
              type="checkbox"
              checked={value as boolean}
              onChange={(e) => onChange(e.target.checked)}
              className="size-4 accent-primary"
            />
            {field.label}
          </label>
          {field.help && <p className="text-xs text-muted">{field.help}</p>}
        </div>
      );
    case "rows":
      return (
        <RowsEditor
          field={field}
          value={value as RowsField["default"]}
          onChange={onChange}
          values={values}
        />
      );
    case "matrix":
      return (
        <MatrixEditor
          field={field}
          value={value as MatrixField["default"]}
          onChange={onChange}
          values={values}
        />
      );
    case "grid":
      return <GridTools field={field} value={value as typeof field.default} onChange={onChange} />;
    case "graph":
    case "operations":
      return null; // These have panels of their own.
  }
}

function IntEditor({ field, value, onChange, values }: EditorProps<IntField>) {
  const list = field.pickFrom ? (values[field.pickFrom] as readonly number[]) : null;
  const pick = (present: boolean) => {
    const random = createRandom(newSeed());
    if (present && list && list.length > 0)
      onChange(list[randomInt(random, 0, list.length - 1)] ?? value);
    else if (list) {
      const used = new Set(list);
      const from = Math.max(field.min, Math.min(...list) - 3);
      const to = Math.min(field.max, Math.max(...list) + 3);
      for (let i = 0; i < 100; i++) {
        const candidate = randomInt(random, from, to);
        if (!used.has(candidate)) return onChange(candidate);
      }
    }
  };
  return (
    <Labeled label={field.label} help={field.help ?? `${field.min} to ${field.max}`}>
      <div className="flex flex-wrap gap-2">
        <NumberInput
          aria-label={field.label}
          value={value}
          min={field.min}
          max={field.max}
          onCommit={onChange}
          className="w-24"
        />
        {list && (
          <>
            <Button onClick={() => pick(true)} disabled={list.length === 0}>
              Present
            </Button>
            <Button onClick={() => pick(false)} disabled={list.length === 0}>
              Absent
            </Button>
          </>
        )}
      </div>
    </Labeled>
  );
}

function parseInts(text: string): number[] | null {
  const parts = text.split(/[\s,]+/).filter(Boolean);
  const numbers = parts.map(Number);
  return numbers.every(Number.isInteger) ? numbers : null;
}

function IntsEditor({ field, value, onChange }: EditorProps<IntsField>) {
  const { text, setText } = useDraft(value, (v) => v.join(", "));
  const parsed = parseInts(text);
  const error = parsed ? fieldProblem(field, parsed) : "Use whole numbers separated by commas.";
  return (
    <div className="space-y-2">
      <Labeled
        label={field.label}
        error={error}
        help={
          field.help ??
          `${field.minLength} to ${field.maxLength} whole numbers from ${field.min} to ${field.max}, separated by commas`
        }
      >
        <textarea
          aria-label={field.label}
          aria-invalid={error !== null}
          rows={2}
          value={text}
          onChange={(event) => {
            const next = parseInts(event.target.value);
            const isValid = next !== null && fieldProblem(field, next) === null;
            setText(event.target.value, isValid ? next : undefined);
            if (isValid) onChange(next);
          }}
          className={cx(INPUT_CLASS, "h-auto w-full resize-y py-1.5")}
        />
      </Labeled>
      <ArrayGenerator field={field} onChange={onChange} />
    </div>
  );
}

function ArrayGenerator({
  field,
  onChange,
}: {
  field: IntsField;
  onChange: (value: readonly number[]) => void;
}) {
  const id = useId();
  const [shape, setShape] = useState<ArrayShape>(field.sorted ? "sorted" : "random");
  const [size, setSize] = useState(Math.min(10, field.maxLength));
  const [min, setMin] = useState(Math.max(field.min, 1));
  const [max, setMax] = useState(Math.min(field.max, 99));
  const [seed, setSeed] = useState(1);
  const generate = (nextSeed: number) => {
    setSeed(nextSeed);
    onChange(generateArray({ shape, size, min, max, seed: nextSeed }));
  };
  const problem = min > max ? "The minimum is larger than the maximum." : null;
  return (
    <details className="rounded-md border border-line">
      <summary className="px-2.5 py-1.5 text-sm font-medium">Generate an array</summary>
      <div className="grid grid-cols-2 gap-2 px-2.5 pb-2.5 text-xs text-muted">
        {!field.sorted && (
          <label className="col-span-2 space-y-1">
            Shape
            <select
              value={shape}
              onChange={(e) =>
                setShape(ARRAY_SHAPES.find((s) => s.value === e.target.value)?.value ?? "random")
              }
              className={cx(INPUT_CLASS, "w-full font-sans")}
            >
              {ARRAY_SHAPES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
        )}
        <Small
          label="Size"
          value={size}
          min={Math.max(1, field.minLength)}
          max={field.maxLength}
          onChange={setSize}
        />
        <Small label="Seed" value={seed} min={0} max={99_999} onChange={setSeed} />
        <Small label="Minimum" value={min} min={field.min} max={field.max} onChange={setMin} />
        <Small label="Maximum" value={max} min={field.min} max={field.max} onChange={setMax} />
        {problem && (
          <p id={id} role="alert" className="col-span-2 font-medium text-(--bad-stroke)">
            {problem}
          </p>
        )}
        <Button onClick={() => generate(seed)} disabled={problem !== null}>
          Generate
        </Button>
        <Button icon={Dices} onClick={() => generate(newSeed())} disabled={problem !== null}>
          New seed
        </Button>
      </div>
    </details>
  );
}

export function Small({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (n: number) => void;
}) {
  return (
    <label className="space-y-1">
      {label}
      <NumberInput value={value} min={min} max={max} onCommit={onChange} className="w-full" />
    </label>
  );
}

function TextEditor({ field, value, onChange }: EditorProps<TextField>) {
  const { text, setText } = useDraft(value, (v) => v);
  const error = fieldProblem(field, text);
  return (
    <Labeled
      label={field.label}
      error={error}
      help={
        field.help ??
        `Up to ${field.maxLength} characters. Upper and lower case count as different.`
      }
    >
      <input
        aria-label={field.label}
        aria-invalid={error !== null}
        value={text}
        spellCheck={false}
        autoComplete="off"
        onChange={(event) => {
          const next = event.target.value;
          const isValid = fieldProblem(field, next) === null;
          setText(next, isValid ? next : undefined);
          if (isValid) onChange(next);
        }}
        className={cx(INPUT_CLASS, "w-full")}
      />
    </Labeled>
  );
}

function RowsEditor({ field, value, onChange }: EditorProps<RowsField>) {
  const randomize = () => {
    const random = createRandom(newSeed());
    const isInterval = field.columns.some((c) => c.key === "end");
    onChange(
      Array.from({ length: Math.min(field.maxLength, 7) }, () => {
        const row = Object.fromEntries(
          field.columns.map((c) => [c.key, randomInt(random, c.min, Math.min(c.max, c.min + 15))]),
        );
        // Random intervals must end after they start.
        const start = row.start;
        return isInterval && start !== undefined
          ? { ...row, end: start + randomInt(random, 1, 6) }
          : row;
      }),
    );
  };
  return (
    <Labeled label={field.label} help={field.help ?? `Up to ${field.maxLength} rows`}>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="text-muted">
            <tr>
              <th scope="col" className="w-6 font-medium">
                #
              </th>
              {field.columns.map((c) => (
                <th key={c.key} scope="col" className="px-1 pb-1 font-medium">
                  {c.label}
                </th>
              ))}
              <th scope="col">
                <span className="sr-only">Remove</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {value.map((row, i) => (
              <tr key={i}>
                <td className="font-mono text-muted">{i + 1}</td>
                {field.columns.map((c) => (
                  <td key={c.key} className="px-0.5 py-0.5">
                    <NumberInput
                      aria-label={`${c.label} of ${field.rowName.toLowerCase()} ${i + 1}`}
                      value={row[c.key] ?? c.min}
                      min={c.min}
                      max={c.max}
                      onCommit={(n) =>
                        onChange(value.map((r, j) => (j === i ? { ...r, [c.key]: n } : r)))
                      }
                      className="w-full min-w-14"
                    />
                  </td>
                ))}
                <td>
                  <IconButton
                    icon={X}
                    label={`Remove ${field.rowName.toLowerCase()} ${i + 1}`}
                    onClick={() => onChange(value.filter((_, j) => j !== i))}
                    tooltip={{ align: "end" }}
                    className="size-8"
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex gap-2 pt-1">
        <Button
          icon={Plus}
          disabled={value.length >= field.maxLength}
          onClick={() =>
            onChange([
              ...value,
              value.at(-1) ??
                Object.fromEntries(
                  field.columns.map((c) => [c.key, c.key === "end" ? c.min + 1 : c.min]),
                ),
            ])
          }
        >
          Add {field.rowName.toLowerCase()}
        </Button>
        <Button icon={Dices} onClick={randomize}>
          Random
        </Button>
      </div>
    </Labeled>
  );
}

function MatrixEditor({ field, value, onChange }: EditorProps<MatrixField>) {
  const rows = value.length;
  const columns = value[0]?.length ?? 0;
  const resize = (r: number, c: number) =>
    onChange(
      Array.from({ length: r }, (_, i) => Array.from({ length: c }, (_, j) => value[i]?.[j] ?? 1)),
    );
  const randomize = () => {
    const random = createRandom(newSeed());
    onChange(
      value.map((row) =>
        row.map(() => randomInt(random, Math.max(field.min, 1), Math.min(field.max, 9))),
      ),
    );
  };
  return (
    <Labeled
      label={field.label}
      help={
        field.help ??
        `Up to ${field.maxRows} by ${field.maxColumns}, each cost from ${field.min} to ${field.max}`
      }
    >
      <div
        className="grid gap-1 overflow-x-auto"
        style={{ gridTemplateColumns: `repeat(${columns}, minmax(2.6rem, 1fr))` }}
      >
        {value.map((row, r) =>
          row.map((cost, c) => (
            <NumberInput
              key={`${r},${c}`}
              aria-label={`Cost in row ${r}, column ${c}`}
              value={cost}
              min={field.min}
              max={field.max}
              onCommit={(n) =>
                onChange(
                  value.map((line, i) => (i === r ? line.map((x, j) => (j === c ? n : x)) : line)),
                )
              }
              className="w-full px-1 text-center"
            />
          )),
        )}
      </div>
      <SizeControls
        rows={rows}
        columns={columns}
        maxRows={field.maxRows}
        maxColumns={field.maxColumns}
        onResize={resize}
      />
      <Button icon={Dices} onClick={randomize}>
        Random costs
      </Button>
    </Labeled>
  );
}

interface SizeControlsProps {
  rows: number;
  columns: number;
  maxRows: number;
  maxColumns: number;
  onResize: (rows: number, columns: number) => void;
}

export function SizeControls({ rows, columns, maxRows, maxColumns, onResize }: SizeControlsProps) {
  const control = (name: string, count: number, max: number, set: (n: number) => void) => (
    <div className="flex items-center gap-1 text-xs text-muted">
      {name}
      <IconButton
        icon={Minus}
        label={`Remove one of the ${name.toLowerCase()}`}
        disabled={count <= 1}
        onClick={() => set(count - 1)}
        className="size-7"
      />
      <span className="w-5 text-center font-mono text-fg">{count}</span>
      <IconButton
        icon={Plus}
        label={`Add one of the ${name.toLowerCase()}`}
        disabled={count >= max}
        onClick={() => set(count + 1)}
        tooltip={{ align: "end" }}
        className="size-7"
      />
    </div>
  );
  return (
    <div className="flex flex-wrap gap-x-4">
      {control("Rows", rows, maxRows, (n) => onResize(n, columns))}
      {control("Columns", columns, maxColumns, (n) => onResize(rows, n))}
    </div>
  );
}
