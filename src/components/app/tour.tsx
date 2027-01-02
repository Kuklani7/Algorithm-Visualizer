"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";

const STEPS = [
  {
    target: "header select",
    title: "Choose an algorithm",
    text: "Every algorithm and data structure is in this list. Ctrl+K searches for them by name.",
  },
  {
    target: '[aria-label="Input"]',
    title: "Change the input",
    text: "Type your own values, draw a graph or ask for random data. The algorithm runs again at once.",
  },
  {
    target: '[aria-label="Execution"]',
    title: "Play, or go step by step",
    text: "Use the buttons, the timeline or the arrow keys. Going back is always possible.",
  },
  {
    target: 'aside[aria-label="Algorithm"]',
    title: "Follow the reasoning",
    text: "This panel explains the current step and marks the line of pseudocode that is running.",
  },
  {
    target: '[aria-label="Workspace tools"]',
    title: "Keep it, or pass it on",
    text: "Save the workspace in this browser, share it as a link, export a picture, take notes or present it in class.",
  },
] as const;

interface Box {
  readonly top: number;
  readonly left: number;
  readonly width: number;
  readonly height: number;
}

/** A short guided tour of the playground. The page stays usable, and Escape ends it. */
export function Tour({ onClose }: { onClose: () => void }) {
  const [at, setAt] = useState(0);
  const [box, setBox] = useState<Box | null>(null);
  const card = useRef<HTMLDivElement>(null);
  const step = STEPS[at] ?? STEPS[0];

  useEffect(() => {
    const target = document.querySelector(step.target);
    target?.scrollIntoView({ block: "nearest" });
    const measure = () => {
      const r = target?.getBoundingClientRect();
      setBox(
        r && r.width > 0
          ? { top: r.top - 4, left: r.left - 4, width: r.width + 8, height: r.height + 8 }
          : null,
      );
    };
    measure();
    card.current?.focus();
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => {
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
  }, [step]);

  return (
    <div className="print:hidden">
      {box && (
        <div
          aria-hidden="true"
          style={box}
          className="pointer-events-none fixed z-50 rounded-lg border-3 border-highlight shadow-[0_0_0_200vmax_rgb(0_0_0/0.45)]"
        />
      )}
      <div
        ref={card}
        role="dialog"
        aria-label="Tour"
        tabIndex={-1}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === "Escape") onClose();
        }}
        className="fixed inset-x-4 top-1/3 z-50 mx-auto max-w-sm rounded-xl border bg-surface p-5 shadow-2xl outline-none"
      >
        <p className="text-sm text-muted">
          {at + 1} of {STEPS.length}
        </p>
        <h2 className="mt-0.5 text-lg font-semibold">{step.title}</h2>
        <p className="mt-1.5 text-sm leading-relaxed">{step.text}</p>
        <div className="mt-4 flex items-center gap-2">
          {at < STEPS.length - 1 && (
            <Button variant="ghost" onClick={onClose}>
              Skip
            </Button>
          )}
          <span className="flex-1" />
          {at > 0 && <Button onClick={() => setAt(at - 1)}>Previous</Button>}
          <Button
            variant="primary"
            onClick={() => (at === STEPS.length - 1 ? onClose() : setAt(at + 1))}
          >
            {at === STEPS.length - 1 ? "Finish" : "Next"}
          </Button>
        </div>
      </div>
    </div>
  );
}
