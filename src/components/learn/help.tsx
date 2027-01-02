"use client";

import { CircleCheck, CircleX, Eye, Lightbulb } from "lucide-react";
import { Button } from "@/components/ui/button";
import { HINT_LEVELS, type Hints } from "@/learning/question";
import { cx } from "@/utils/format";

/** Three hints, one at a time, and the solution as a separate choice. */
export function HelpBar({
  hints,
  shown,
  onHint,
  revealLabel,
  onReveal,
}: {
  hints: Hints;
  shown: number;
  onHint: () => void;
  revealLabel: string;
  onReveal: () => void;
}) {
  return (
    <div className="space-y-2">
      {shown > 0 && (
        <ol aria-label="Hints" className="space-y-1.5 text-sm leading-relaxed">
          {hints.slice(0, shown).map((hint, i) => (
            <li key={HINT_LEVELS[i]}>
              <span className="font-semibold">{HINT_LEVELS[i]}: </span>
              {hint}
            </li>
          ))}
        </ol>
      )}
      <div className="flex flex-wrap gap-2">
        {shown < hints.length && (
          <Button icon={Lightbulb} onClick={onHint}>
            {shown === 0 ? "Hint" : "Next hint"} ({shown + 1} of {hints.length})
          </Button>
        )}
        <Button icon={Eye} onClick={onReveal}>
          {revealLabel}
        </Button>
      </div>
    </div>
  );
}

export function Feedback({ isCorrect, children }: { isCorrect: boolean; children: string }) {
  const Icon = isCorrect ? CircleCheck : CircleX;
  return (
    <p
      role="status"
      data-feedback={isCorrect ? "correct" : "wrong"}
      className={cx(
        "flex items-start gap-2 rounded-md border px-3 py-2 text-sm leading-relaxed",
        isCorrect ? "border-primary/50 bg-primary/10" : "border-(--bad-stroke)",
      )}
    >
      <Icon
        className={cx("mt-1 size-4 shrink-0", isCorrect ? "text-primary" : "text-(--bad-stroke)")}
        aria-hidden="true"
      />
      <span>
        <span className="font-semibold">{isCorrect ? "Correct. " : "Not yet. "}</span>
        {children}
      </span>
    </p>
  );
}
