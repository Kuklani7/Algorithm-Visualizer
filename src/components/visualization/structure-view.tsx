"use client";

import { AnimatePresence, motion } from "motion/react";
import type { AuxiliaryStructure } from "@/types/execution";

/** Animated queue or stack. The end that is removed next is outlined. */
export function StructureView({ structure }: { structure: AuxiliaryStructure }) {
  const { items, kind } = structure;
  const nextIndex = kind === "queue" ? 0 : items.length - 1;

  if (items.length === 0) return <p className="text-sm text-muted">Empty</p>;
  return (
    <ol
      aria-label={`${structure.name}, ${kind === "queue" ? "front first" : "bottom first"}`}
      className="flex flex-wrap gap-1.5"
    >
      <AnimatePresence initial={false} mode="popLayout">
        {items.map((item, i) => (
          <motion.li
            key={item.id}
            layout
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.18 }}
            className={`rounded-md border bg-raised px-2 py-0.5 font-mono text-[0.8rem] font-medium ${
              i === nextIndex ? "border-secondary" : "border-line"
            }`}
          >
            {item.label}
          </motion.li>
        ))}
      </AnimatePresence>
    </ol>
  );
}
