"use client";

import type { ComponentProps } from "react";
import { useDraft } from "@/hooks/use-draft";
import { cx } from "@/utils/format";

export const INPUT_CLASS =
  "h-8 rounded-md border border-line bg-bg px-2 font-mono text-sm text-fg aria-invalid:border-(--bad-stroke)";

interface DraftInputProps<T> extends Omit<
  ComponentProps<"input">,
  "value" | "onChange" | "onBlur"
> {
  value: T;
  format: (value: T) => string;
  /** Returns undefined while the text does not stand for a value. */
  parse: (text: string) => T | undefined;
  onCommit: (value: T) => void;
  /** Wait for Enter or leaving the field. By default, valid text applies immediately. */
  commitOnBlur?: boolean;
}

/** A text box that never applies invalid text and never overwrites what is being typed. */
export function DraftInput<T>({
  value,
  format,
  parse,
  onCommit,
  commitOnBlur,
  className,
  ...props
}: DraftInputProps<T>) {
  const { text, setText } = useDraft(value, format);
  const parsed = parse(text);
  const commit = () => {
    if (parsed !== undefined && format(parsed) !== format(value)) onCommit(parsed);
  };
  return (
    <input
      {...props}
      value={text}
      aria-invalid={parsed === undefined}
      onChange={(event) => {
        const next = parse(event.target.value);
        if (commitOnBlur || next === undefined || format(next) === format(value))
          setText(event.target.value);
        else {
          setText(event.target.value, next);
          onCommit(next);
        }
      }}
      onBlur={commitOnBlur ? commit : undefined}
      onKeyDown={(event) => {
        if (commitOnBlur && event.key === "Enter") commit();
      }}
      className={cx(INPUT_CLASS, className)}
    />
  );
}

interface NumberInputProps extends Omit<
  ComponentProps<"input">,
  "value" | "onChange" | "min" | "max"
> {
  value: number;
  min: number;
  max: number;
  onCommit: (value: number) => void;
}

/** Whole numbers within limits. */
export function NumberInput({ min, max, ...props }: NumberInputProps) {
  return (
    <DraftInput
      type="number"
      min={min}
      max={max}
      format={String}
      parse={(text) => {
        const n = Number(text);
        return text.trim() !== "" && Number.isInteger(n) && n >= min && n <= max ? n : undefined;
      }}
      {...props}
    />
  );
}
