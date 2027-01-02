"use client";

import Link from "next/link";
import { Fragment, useMemo, useState } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";
import { CATEGORIES, CATEGORY_IDS } from "@/algorithms/catalog";
import { INPUT_CLASS } from "@/components/inputs/draft-input";
import { Button } from "@/components/ui/button";
import type { Category } from "@/types/algorithm";
import { cx } from "@/utils/format";

export interface ComplexityRow {
  readonly id: string;
  readonly name: string;
  readonly href: string;
  readonly category: Category;
  readonly best: string;
  readonly average: string;
  readonly worst: string;
  readonly space: string;
  readonly stable: boolean | null;
  readonly inPlace: boolean | null;
  readonly restrictions: readonly string[];
  readonly derivation: string;
}

const COLUMNS = [
  { key: "name", label: "Algorithm" },
  { key: "best", label: "Best" },
  { key: "average", label: "Average" },
  { key: "worst", label: "Worst" },
  { key: "space", label: "Extra space" },
] as const;
type Key = (typeof COLUMNS)[number]["key"];

/**
 * A rough order of growth, so that the table can be sorted by it. Formulas with several
 * variables have no single order. They are placed by their largest product.
 */
export function growthRank(text: string): number {
  const inner = text.replace(/^O\(|\)$/g, "").replace(/\s/g, "");
  if (inner === "1") return 0;
  if (/!/.test(inner)) return 100;
  if (/[ⁿᵐ]/.test(inner) || /2\^/.test(inner)) return 90;
  const degrees = inner.split("+").map((term) => {
    let degree = 0;
    for (const match of term.matchAll(/(log|√|α|[A-Za-z])([²³⁴]?)/g)) {
      const power = { "²": 2, "³": 3, "⁴": 4 }[match[2] ?? ""] ?? 1;
      degree +=
        match[1] === "log" ? 0.1 : match[1] === "√" ? -0.5 : match[1] === "α" ? 0.01 : power;
    }
    // log n counts as 0.1, not as 1.1.
    const logs = [...term.matchAll(/log[₂]?[A-Za-z|]/g)].length;
    return degree - logs;
  });
  return Math.max(...degrees);
}

export function ComplexityTable({ rows }: { rows: readonly ComplexityRow[] }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [property, setProperty] = useState("");
  const [sort, setSort] = useState<{ key: Key; isUp: boolean } | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [selected, setSelected] = useState<readonly string[]>([]);
  const [onlySelected, setOnlySelected] = useState(false);

  const shown = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    const found = rows.filter((r) => {
      const text = `${r.name} ${CATEGORIES[r.category].name} ${r.worst} ${r.space} ${r.restrictions.join(" ")}`;
      return (
        words.every((w) => text.toLowerCase().includes(w)) &&
        (!category || r.category === category) &&
        (property !== "stable" || r.stable === true) &&
        (property !== "in-place" || r.inPlace === true) &&
        (!onlySelected || selected.includes(r.id))
      );
    });
    if (!sort) return found;
    const sign = sort.isUp ? 1 : -1;
    return [...found].sort(
      (a, b) =>
        sign *
        (sort.key === "name"
          ? a.name.localeCompare(b.name)
          : growthRank(a[sort.key]) - growthRank(b[sort.key]) || a.name.localeCompare(b.name)),
    );
  }, [rows, query, category, property, sort, onlySelected, selected]);

  const select = (id: string) =>
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const SELECT = cx(INPUT_CLASS, "h-9 font-sans");
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <input
          type="search"
          aria-label="Search the table"
          placeholder="Search by name, category or bound"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className={cx(INPUT_CLASS, "h-9 min-w-56 flex-1 font-sans")}
        />
        <select
          aria-label="Category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className={SELECT}
        >
          <option value="">All categories</option>
          {CATEGORY_IDS.map((id) => (
            <option key={id} value={id}>
              {CATEGORIES[id].name}
            </option>
          ))}
        </select>
        <select
          aria-label="Property"
          value={property}
          onChange={(e) => setProperty(e.target.value)}
          className={SELECT}
        >
          <option value="">Any property</option>
          <option value="stable">Stable</option>
          <option value="in-place">In place</option>
        </select>
        {selected.length > 0 && (
          <>
            <Button aria-pressed={onlySelected} onClick={() => setOnlySelected(!onlySelected)}>
              {onlySelected ? "Show all rows" : `Compare ${selected.length} selected`}
            </Button>
            <Button
              onClick={() => {
                setSelected([]);
                setOnlySelected(false);
              }}
            >
              Clear selection
            </Button>
          </>
        )}
      </div>
      <p role="status" className="text-sm text-muted">
        {shown.length} of {rows.length} rows
      </p>
      <div
        className="relative max-h-[70vh] overflow-auto rounded-xl border bg-surface"
        tabIndex={0}
        role="region"
        aria-label="Complexity table"
      >
        <table className="w-full min-w-4xl border-separate border-spacing-0 text-left text-sm">
          <thead>
            <tr>
              <th scope="col" className="sticky top-0 z-10 border-b bg-raised px-3 py-2">
                <span className="sr-only">Select</span>
              </th>
              {COLUMNS.map(({ key, label }) => {
                const isSorted = sort?.key === key;
                const Icon = sort?.isUp ? ArrowUp : ArrowDown;
                return (
                  <th
                    key={key}
                    scope="col"
                    aria-sort={isSorted ? (sort.isUp ? "ascending" : "descending") : undefined}
                    className="sticky top-0 z-10 border-b bg-raised px-1 py-1 whitespace-nowrap"
                  >
                    <button
                      type="button"
                      onClick={() => setSort({ key, isUp: isSorted ? !sort.isUp : true })}
                      className="flex items-center gap-1 rounded px-2 py-1 font-semibold hover:bg-surface"
                    >
                      {label}
                      {isSorted && <Icon className="size-3.5" aria-hidden="true" />}
                    </button>
                  </th>
                );
              })}
              {["Stable", "In place", "Needs"].map((h) => (
                <th
                  key={h}
                  scope="col"
                  className="sticky top-0 z-10 border-b bg-raised px-3 py-2 font-semibold whitespace-nowrap"
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((r) => (
              <Fragment key={r.id}>
                <tr className={cx(selected.includes(r.id) && "bg-primary/8")}>
                  <td className="border-t px-3 py-2">
                    <input
                      type="checkbox"
                      aria-label={`Select ${r.name}`}
                      checked={selected.includes(r.id)}
                      onChange={() => select(r.id)}
                      className="size-4 accent-primary"
                    />
                  </td>
                  <th scope="row" className="border-t px-3 py-2 font-medium">
                    <Link
                      href={r.href}
                      className="inline-block py-0.5 text-secondary hover:underline"
                    >
                      {r.name}
                    </Link>
                    <button
                      type="button"
                      aria-expanded={open === r.id}
                      onClick={() => setOpen(open === r.id ? null : r.id)}
                      className="ml-2 min-h-6 rounded px-1 text-xs font-normal text-muted underline decoration-dotted hover:text-fg"
                    >
                      Why<span className="sr-only"> {r.name} has this running time</span>
                    </button>
                  </th>
                  {(["best", "average", "worst", "space"] as const).map((key) => (
                    <td key={key} className="border-t px-3 py-2 font-mono whitespace-nowrap">
                      {r[key]}
                    </td>
                  ))}
                  {[r.stable, r.inPlace].map((value, i) => (
                    <td key={i} className="border-t px-3 py-2">
                      {value === null ? (
                        <span className="text-muted" title="Does not apply">
                          –
                        </span>
                      ) : value ? (
                        "Yes"
                      ) : (
                        "No"
                      )}
                    </td>
                  ))}
                  <td className="min-w-52 border-t px-3 py-2 text-muted">
                    {r.restrictions.join(". ") || "Nothing special"}
                  </td>
                </tr>
                {open === r.id && (
                  <tr>
                    <td />
                    <td colSpan={8} className="bg-raised px-3 py-3 leading-relaxed">
                      <p className="max-w-[90ch]">{r.derivation}</p>
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
        {shown.length === 0 && <p className="p-4 text-sm text-muted">Nothing matches.</p>}
      </div>
    </div>
  );
}
