import type { Tone } from "@/types/view";

export function Legend({ entries }: { entries: readonly (readonly [Tone, string])[] }) {
  return (
    <ul
      aria-label="Legend"
      className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted"
    >
      {entries.map(([tone, label]) => (
        <li key={`${tone}-${label}`} className="flex items-center gap-1.5">
          <span aria-hidden="true" className={`cell tone-${tone} size-3.5 rounded`} />
          {label}
        </li>
      ))}
    </ul>
  );
}
