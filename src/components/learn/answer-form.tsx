"use client";

import { useId, useState } from "react";
import { INPUT_CLASS } from "@/components/inputs/draft-input";
import { Button } from "@/components/ui/button";
import type { Option } from "@/learning/question";
import { cx } from "@/utils/format";

interface AnswerFormProps {
  /** Shown as buttons that answer at once. Without options, the answer is typed. */
  options?: readonly Option[] | null;
  isNumber?: boolean;
  format?: string;
  /** Answers that turned out to be wrong. */
  rejected?: readonly string[];
  onAnswer: (answer: string) => void;
}

/** Give it a new `key` for every question, so that typed text does not stay. */
export function AnswerForm({
  options,
  isNumber,
  format,
  rejected = [],
  onAnswer,
}: AnswerFormProps) {
  const [text, setText] = useState("");
  const help = useId();
  if (options)
    return (
      <div role="group" aria-label="Answers" className="flex flex-wrap gap-2">
        {options.map((o) => (
          <Button
            key={o.value}
            disabled={rejected.includes(o.value)}
            onClick={() => onAnswer(o.value)}
            className={cx("min-h-9 text-left", rejected.includes(o.value) && "line-through")}
          >
            {o.label}
          </Button>
        ))}
      </div>
    );
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (text.trim() !== "") onAnswer(text);
      }}
      className="space-y-1.5"
    >
      <div className="flex flex-wrap gap-2">
        <input
          aria-label="Your answer"
          aria-describedby={format && help}
          value={text}
          onChange={(e) => setText(e.target.value)}
          inputMode={isNumber ? "numeric" : "text"}
          autoComplete="off"
          spellCheck={false}
          maxLength={200}
          className={cx(INPUT_CLASS, "h-9", isNumber ? "w-28" : "min-w-0 flex-1 basis-56")}
        />
        <Button type="submit" variant="primary" className="min-h-9 px-4">
          Check answer
        </Button>
      </div>
      {format && (
        <p id={help} className="text-xs text-muted">
          {format}
        </p>
      )}
    </form>
  );
}
