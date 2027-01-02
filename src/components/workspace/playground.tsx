"use client";

import { useState } from "react";
import { CATEGORIES, CATEGORY_IDS, entriesIn, isAlgorithmId } from "@/algorithms/catalog";
import { INPUT_CLASS } from "@/components/inputs/draft-input";
import { MobileMenu, NavLinks } from "@/components/layout/nav-links";
import { GitHubLink } from "@/components/ui/github-link";
import { Logo } from "@/components/ui/logo";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { useWorkspaceStore } from "@/store/workspace-store";
import type { AlgorithmId } from "@/types/algorithm";
import { cx } from "@/utils/format";
import { Workspace } from "./workspace";

/** `requested` comes from the URL. Without it, the previously used algorithm is kept. */
export function Playground({ requested }: { requested: AlgorithmId | null }) {
  const [algorithmId, setAlgorithmId] = useState(
    () => requested ?? useWorkspaceStore.getState().algorithmId ?? "bfs",
  );
  const open = (id: AlgorithmId) => {
    setAlgorithmId(id);
    // Keeps the address shareable and correct after a reload, without a navigation.
    window.history.replaceState(null, "", `/playground?algorithm=${id}`);
  };
  return (
    <div className="flex min-h-dvh flex-col lg:h-dvh">
      <header className="relative z-30 flex flex-wrap items-center gap-x-2 gap-y-2 border-b bg-surface px-3 py-2 sm:gap-x-4">
        <Logo compact />
        <NavLinks />
        <label className="order-last flex w-full items-center gap-2 text-sm font-medium md:order-none md:ml-auto md:w-auto">
          Algorithm
          <select
            value={algorithmId}
            onChange={(event) => {
              if (isAlgorithmId(event.target.value)) open(event.target.value);
            }}
            className={cx(INPUT_CLASS, "h-9 min-w-0 flex-1 font-sans md:w-64")}
          >
            {CATEGORY_IDS.map((category) => (
              <optgroup key={category} label={CATEGORIES[category].name}>
                {entriesIn(category)
                  .filter((entry) => entry.category === category)
                  .map((entry) => (
                    <option key={entry.id} value={entry.id}>
                      {entry.name}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
        </label>
        <div className="ml-auto flex items-center md:ml-0">
          <GitHubLink />
          <ThemeToggle />
          <MobileMenu />
        </div>
      </header>
      <main className="flex min-h-0 flex-1 flex-col">
        <h1 className="sr-only">Algorithm playground</h1>
        <Workspace algorithmId={algorithmId} onOpen={open} showLink className="min-h-0 flex-1" />
      </main>
    </div>
  );
}
