"use client";

import { useEffect, useState } from "react";
import { Check, Copy } from "lucide-react";
import { IconButton } from "@/components/ui/icon-button";
import { cx } from "@/utils/format";

interface PseudocodeProps {
  code: readonly string[];
  activeLines?: readonly number[];
}

export function Pseudocode({ code, activeLines = [] }: PseudocodeProps) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");

  useEffect(() => {
    if (status === "idle") return;
    const timer = setTimeout(() => setStatus("idle"), 2000);
    return () => clearTimeout(timer);
  }, [status]);

  const copy = () =>
    navigator.clipboard.writeText(code.join("\n")).then(
      () => setStatus("copied"),
      () => setStatus("failed"),
    );
  const label = { idle: "Copy pseudocode", copied: "Copied", failed: "Could not copy" }[status];

  return (
    <section aria-label="Pseudocode">
      <div className="flex h-9 items-center justify-between pr-1 pl-4">
        <h3 className="text-xs font-semibold">Pseudocode</h3>
        <IconButton
          icon={status === "copied" ? Check : Copy}
          label={label}
          onClick={copy}
          tooltip={{ side: "bottom", align: "end" }}
          className="size-8"
        />
      </div>
      <ol className="overflow-x-auto pb-2 font-mono text-[0.76rem] leading-[1.45rem]">
        {code.map((line, i) => {
          const isActive = activeLines.includes(i + 1);
          return (
            <li
              key={i}
              aria-current={isActive ? "step" : undefined}
              className={cx(
                "flex w-max min-w-full border-l-[3px] pr-3 whitespace-pre transition-colors",
                isActive
                  ? "border-highlight bg-highlight/15 text-fg"
                  : "border-transparent text-muted",
              )}
            >
              <span
                aria-hidden="true"
                className="w-8 shrink-0 pr-2.5 text-right opacity-70 select-none"
              >
                {i + 1}
              </span>
              {line}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
