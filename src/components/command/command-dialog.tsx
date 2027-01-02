"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useState, type KeyboardEvent } from "react";
import { Dialog } from "@/components/ui/dialog";
import { toggleTheme } from "@/components/ui/theme-toggle";
import { searchItems, type SearchItem } from "@/data/search-index-client";
import { useRecents } from "@/hooks/use-stored-ids";
import { SESSION_PATHS } from "@/session/paths";
import { workspaces } from "@/storage/workspaces";
import { cx } from "@/utils/format";

interface Command extends SearchItem {
  readonly run?: () => void;
}
const ACTIONS: readonly Command[] = [
  {
    kind: "Action",
    label: "Create a graph",
    detail: "Open the playground with a graph algorithm",
    href: "/playground?algorithm=bfs",
    terms: "new draw",
  },
  {
    kind: "Action",
    label: "Start a comparison",
    detail: "Run algorithms side by side",
    href: "/compare",
  },
  {
    kind: "Action",
    label: "Run a benchmark",
    detail: "Measure running times in this browser",
    href: "/benchmark",
  },
  {
    kind: "Action",
    label: "Build an exercise",
    detail: "For your own class or study group",
    href: "/instructor",
  },
  {
    kind: "Action",
    label: "Switch between light and dark",
    detail: "Changes the theme",
    href: "",
    terms: "toggle theme",
    run: toggleTheme,
  },
];
const LIMIT = 40;
let cached: readonly SearchItem[] | null = null;

export function CommandDialog({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [index, setIndex] = useState(cached);
  const [hasFailed, setFailed] = useState(false);
  const saved = workspaces.useStore((s) => s.items);
  const recents = useRecents();
  const id = useId();

  useEffect(() => {
    void workspaces.load();
    if (cached) return;
    fetch("/search-index.json")
      .then((r) => (r.ok ? (r.json() as Promise<SearchItem[]>) : Promise.reject(new Error())))
      .then((items) => {
        cached = items;
        setIndex(items);
      })
      .catch(() => setFailed(true));
  }, []);

  const results = useMemo((): readonly Command[] => {
    const own = saved.map((w) => ({
      kind: "Saved workspace",
      label: w.name,
      detail: w.tags.join(", "),
      href: `${SESSION_PATHS[w.session.kind]}?workspace=${w.id}`,
    }));
    const items = index ?? [];
    if (query.trim() === "")
      return [
        ...recents.flatMap((r) => items.find((i) => i.href.endsWith(`/${r}`)) ?? []).slice(0, 4),
        ...ACTIONS,
        ...own.slice(0, 5),
      ];
    return searchItems<Command>([...items, ...own, ...ACTIONS], query).slice(0, LIMIT);
  }, [query, index, saved, recents]);
  const at = Math.min(active, results.length - 1);

  const choose = (command: Command | undefined) => {
    if (!command) return;
    onClose();
    if (command.run) command.run();
    else router.push(command.href);
  };
  const onKeyDown = (e: KeyboardEvent) => {
    const moves: Record<string, number> = {
      ArrowDown: (at + 1) % Math.max(1, results.length),
      ArrowUp: (at - 1 + results.length) % Math.max(1, results.length),
      Home: 0,
      End: results.length - 1,
    };
    const next = moves[e.key];
    if (next !== undefined) {
      e.preventDefault();
      setActive(next);
      document.getElementById(`${id}-${next}`)?.scrollIntoView({ block: "nearest" });
    } else if (e.key === "Enter") {
      e.preventDefault();
      choose(results[at]);
    }
  };
  return (
    <Dialog title="Search and commands" onClose={onClose}>
      <input
        role="combobox"
        aria-label="Search algorithms, pages and commands"
        aria-expanded="true"
        aria-controls={`${id}-list`}
        aria-activedescendant={at >= 0 ? `${id}-${at}` : undefined}
        aria-autocomplete="list"
        data-autofocus
        autoComplete="off"
        spellCheck={false}
        value={query}
        placeholder="Try MST, LCS or settings"
        onChange={(e) => {
          setQuery(e.target.value);
          setActive(0);
        }}
        onKeyDown={onKeyDown}
        className="h-11 w-full rounded-lg border bg-bg px-3.5"
      />
      <p role="status" className="sr-only">
        {results.length} results
      </p>
      <ul
        id={`${id}-list`}
        role="listbox"
        aria-label="Results"
        className="relative mt-3 max-h-[50vh] overflow-y-auto"
      >
        {results.map((r, i) => (
          <li
            key={`${r.kind}-${r.label}-${r.href}`}
            id={`${id}-${i}`}
            role="option"
            aria-selected={i === at}
            onPointerMove={() => i !== at && setActive(i)}
            onClick={() => choose(r)}
            className={cx(
              "flex cursor-pointer items-baseline gap-3 rounded-lg px-3 py-2",
              i === at && "bg-raised",
            )}
          >
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium">{r.label}</span>
              {r.detail && <span className="block truncate text-sm text-muted">{r.detail}</span>}
            </span>
            <span className="shrink-0 text-xs text-muted">{r.kind}</span>
          </li>
        ))}
      </ul>
      {results.length === 0 && (
        <p className="px-3 py-4 text-sm text-muted">
          {index || hasFailed ? "Nothing matches." : "Loading"}
        </p>
      )}
      {hasFailed && (
        <p role="alert" className="px-3 pt-2 text-sm text-muted">
          The list of algorithms could not be loaded. Check your connection and open this again.
        </p>
      )}
    </Dialog>
  );
}
