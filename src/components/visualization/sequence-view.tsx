"use client";

import { AnimatePresence, motion } from "motion/react";
import type { SequenceView as SequenceViewData } from "@/types/view";

/** A queue, stack, order or any other list whose items come and go. */
export function SequenceView({ view }: { view: SequenceViewData }) {
  if (view.items.length === 0) return <p className="text-sm text-muted">Empty</p>;
  return (
    <ol
      aria-label={view.hint ? `${view.title}, ${view.hint}` : view.title}
      className="flex flex-wrap gap-1.5"
    >
      <AnimatePresence initial={false} mode="popLayout">
        {view.items.map((item) => (
          <motion.li
            key={item.id}
            layout
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.18 }}
            className={`cell tone-${item.tone ?? "idle"} rounded-md px-2 py-0.5 font-mono text-[0.8rem] font-medium`}
          >
            {item.label}
          </motion.li>
        ))}
      </AnimatePresence>
    </ol>
  );
}
