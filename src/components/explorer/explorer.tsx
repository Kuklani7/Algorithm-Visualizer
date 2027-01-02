"use client";

import { Suspense, useDeferredValue, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Search } from "lucide-react";
import {
  ALL_ENTRIES,
  CATEGORIES,
  CATEGORY_IDS,
  type CatalogEntry,
  DIFFICULTIES,
  entriesIn,
  getEntry,
  isAlgorithmId,
  shortNameOf,
} from "@/algorithms/catalog";
import { INPUT_CLASS } from "@/components/inputs/draft-input";
import { Button } from "@/components/ui/button";
import { useFavorites, useRecents } from "@/hooks/use-stored-ids";
import type { Category, Difficulty } from "@/types/algorithm";
import { cx } from "@/utils/format";
import { FavoriteButton } from "./favorite-button";

function matches(entry: CatalogEntry, query: string): boolean {
  const text = [
    entry.name,
    entry.shortName,
    entry.subcategory,
    entry.description,
    CATEGORIES[entry.category].name,
  ]
    .join(" ")
    .toLowerCase();
  return query
    .toLowerCase()
    .split(/\s+/)
    .every((word) => text.includes(word));
}

export function Explorer({ initialCategory = null }: { initialCategory?: Category | null }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState(initialCategory);
  const [difficulty, setDifficulty] = useState<Difficulty | null>(null);
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const favorites = useFavorites();
  const recents = useRecents();
  const search = useDeferredValue(query.trim());

  const chooseCategory = (next: Category | null) => {
    setCategory(next);
    // The address stays shareable, without a navigation that would lose the other filters.
    window.history.replaceState(null, "", next ? `/algorithms/${next}` : "/algorithms");
  };
  const isMatch = (entry: CatalogEntry) =>
    (!difficulty || entry.difficulty === difficulty) &&
    (!onlyFavorites || favorites.includes(entry.id)) &&
    (search === "" || matches(entry, search));
  const groups = CATEGORY_IDS.filter((id) => !category || id === category)
    .map((id) => ({
      id,
      // Shared entries appear once in the full list, and in every matching category when filtered.
      entries: (category ? entriesIn(id) : ALL_ENTRIES.filter((e) => e.category === id)).filter(
        isMatch,
      ),
    }))
    .filter((group) => group.entries.length > 0);
  const count = groups.reduce((sum, group) => sum + group.entries.length, 0);

  const structures = entriesIn("data-structures").length;

  return (
    <>
      <Suspense>
        <FavoritesFromAddress onFound={setOnlyFavorites} />
      </Suspense>
      <header className="py-10">
        <h1 className="text-4xl font-semibold tracking-tight">
          {category ? CATEGORIES[category].name : "Algorithms"}
        </h1>
        <p className="mt-3 max-w-[62ch] text-lg leading-relaxed text-muted">
          {category
            ? CATEGORIES[category].description
            : `${ALL_ENTRIES.length - structures} algorithms and ${structures} data structures. Each one has a visualization you can run on your own input, an explanation, and reference code.`}
        </p>
      </header>
      <div className="space-y-4 border-y py-5">
        <div className="flex flex-wrap gap-3">
          <label className="relative min-w-60 flex-1">
            <span className="sr-only">Search algorithms</span>
            <Search
              className="pointer-events-none absolute top-3 left-3 size-4 text-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by name or topic"
              className={cx(INPUT_CLASS, "h-10 w-full bg-surface pl-9 font-sans")}
            />
          </label>
          <label>
            <span className="sr-only">Difficulty</span>
            <select
              value={difficulty ?? ""}
              onChange={(event) =>
                setDifficulty(DIFFICULTIES.find((d) => d === event.target.value) ?? null)
              }
              className={cx(INPUT_CLASS, "h-10 bg-surface font-sans")}
            >
              <option value="">Any difficulty</option>
              {DIFFICULTIES.map((d) => (
                <option key={d}>{d}</option>
              ))}
            </select>
          </label>
          <label className="flex h-10 items-center gap-2 text-sm font-medium">
            <input
              type="checkbox"
              checked={onlyFavorites}
              onChange={(event) => setOnlyFavorites(event.target.checked)}
              className="size-4 accent-primary"
            />
            Favorites only ({favorites.length})
          </label>
        </div>
        <div role="group" aria-label="Category" className="flex flex-wrap gap-2">
          {[null, ...CATEGORY_IDS].map((id) => (
            <button
              key={id ?? "all"}
              type="button"
              aria-pressed={category === id}
              onClick={() => chooseCategory(id)}
              className={cx(
                "rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors",
                category === id
                  ? "border-primary bg-primary text-on-primary"
                  : "border-line bg-surface text-muted hover:text-fg",
              )}
            >
              {id ? CATEGORIES[id].name : "All"}{" "}
              <span className="font-normal">{id ? entriesIn(id).length : ALL_ENTRIES.length}</span>
            </button>
          ))}
        </div>
        {recents.length > 0 && (
          <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
            <span className="text-muted">Recently visited</span>
            {recents.map((id) => (
              <Link
                key={id}
                href={getEntry(id).href}
                className="rounded font-medium text-secondary hover:underline"
              >
                {shortNameOf(getEntry(id))}
              </Link>
            ))}
          </p>
        )}
      </div>

      <p role="status" className="pt-6 text-sm text-muted">
        {count} {count === 1 ? "result" : "results"}
      </p>
      {count === 0 && (
        <div className="py-10">
          <p className="text-muted">Nothing matches these filters.</p>
          <Button
            className="mt-3"
            onClick={() => {
              setQuery("");
              setDifficulty(null);
              setOnlyFavorites(false);
              chooseCategory(null);
            }}
          >
            Clear all filters
          </Button>
        </div>
      )}
      {groups.map(({ id, entries }) => (
        <section key={id} aria-labelledby={id} className="py-7">
          {/* With one category chosen, the page heading already says this. */}
          <h2 id={id} className={category ? "sr-only" : "text-2xl font-semibold tracking-tight"}>
            {CATEGORIES[id].name}
          </h2>
          {!category && <p className="mt-1 text-muted">{CATEGORIES[id].description}</p>}
          <ul className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {entries.map((entry) => (
              <EntryCard key={entry.id} entry={entry} />
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}

/** `?show=favorites` in the address. On its own, so that the page itself stays static. */
function FavoritesFromAddress({ onFound }: { onFound: (only: boolean) => void }) {
  const isWanted = useSearchParams().get("show") === "favorites";
  useEffect(() => {
    if (isWanted) onFound(true);
  }, [isWanted, onFound]);
  return null;
}

function EntryCard({ entry }: { entry: CatalogEntry }) {
  return (
    <li className="relative flex flex-col rounded-xl border bg-surface p-4 transition-colors hover:border-muted/70">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="font-semibold">
            {/* The link covers the card; the other controls sit above it. */}
            <Link href={entry.href} className="rounded after:absolute after:inset-0">
              {entry.name}
            </Link>
          </h3>
          <p className="text-xs text-muted">
            {entry.subcategory} · {entry.difficulty}
          </p>
        </div>
        <div className="relative z-10 -mt-1 -mr-1.5">
          <FavoriteButton id={entry.id} name={entry.name} />
        </div>
      </div>
      <p className="mt-2 text-sm leading-relaxed text-muted">{entry.description}</p>
      <dl className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs">
        <div className="flex gap-1.5">
          <dt className="text-muted">Time</dt>
          <dd className="font-mono">{entry.time}</dd>
        </div>
        <div className="flex gap-1.5">
          <dt className="text-muted">Space</dt>
          <dd className="font-mono">{entry.space}</dd>
        </div>
      </dl>
      <p className="relative z-10 mt-auto flex flex-wrap items-center gap-x-3 pt-2 text-xs">
        <span className="text-muted">Related</span>
        {entry.related
          .filter(isAlgorithmId)
          .slice(0, 3)
          .map((id) => (
            <Link
              key={id}
              href={getEntry(id).href}
              className="rounded py-1 text-secondary hover:underline"
            >
              {shortNameOf(getEntry(id))}
            </Link>
          ))}
      </p>
    </li>
  );
}
