import Link from "next/link";
import { getEntry } from "@/algorithms/catalog";
import { GROUPS, PRESETS, getGroup } from "@/compare/groups";
import { CORRECTNESS } from "@/learning/correctness";
import { getExercise } from "@/learning/manual";
import { isPredictable } from "@/learning/predictions";
import type { AlgorithmId } from "@/types/algorithm";

/** Links to the other tools that know this algorithm. Rendered on the server only. */
export function AlgorithmTools({ id }: { id: AlgorithmId }) {
  const preset = PRESETS.find((p) =>
    getGroup(p.group)?.lanes.some((l) => l.entry === id && p.lanes.includes(l.id)),
  );
  const canCompare = GROUPS.some((g) => g.lanes.some((l) => l.entry === id));
  const links = [
    canCompare && {
      href: preset ? `/compare?preset=${preset.id}` : "/compare",
      label: preset ? `Compare: ${preset.name}` : "Compare with others",
    },
    isPredictable(id) && { href: `/practice?algorithm=${id}`, label: "Predict the next step" },
    getExercise(id) && {
      href: `/practice?mode=manual&algorithm=${id}`,
      label: "Run it by hand",
    },
    CORRECTNESS.some((c) => c.id === id) && {
      href: `/correctness?algorithm=${id}`,
      label: "Check its invariant step by step",
    },
  ].filter((l) => l !== false && l !== undefined);
  if (links.length === 0) return null;
  return (
    <nav aria-label={`More with ${getEntry(id).name}`} className="mt-6">
      <ul className="flex flex-wrap gap-2 text-sm">
        {links.map(({ href, label }) => (
          <li key={href}>
            <Link
              href={href}
              className="inline-block rounded-lg border bg-surface px-3 py-1.5 font-medium transition-colors hover:bg-raised"
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
