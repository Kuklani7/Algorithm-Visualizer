"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { CATEGORIES, CATEGORY_IDS, entriesIn, getEntry, isAlgorithmId } from "@/algorithms/catalog";
import { INPUT_CLASS } from "@/components/inputs/draft-input";
import { HeaderTools, NavLinks } from "@/components/layout/nav-links";
import { SharedSessionNotice } from "@/components/share/session-actions";
import { TOUR_KEY } from "@/components/app/tour-key";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/ui/logo";
import { useSharedSession } from "@/hooks/use-shared-session";
import { readRecovery, type Recovery } from "@/storage/workspaces";
import { attachFile, forgetRecovery } from "@/store/file-store";
import { openSession } from "@/store/playground-session";
import { useWorkspaceStore } from "@/store/workspace-store";
import type { AlgorithmId } from "@/types/algorithm";
import { cx, formatDate } from "@/utils/format";
import { Workspace } from "./workspace";

const Tour = dynamic(() => import("@/components/app/tour").then((m) => m.Tour), { ssr: false });

/** `requested` comes from the URL. Without it, the previously used algorithm is kept. */
export function Playground({
  requested,
  isUnknown = false,
}: {
  requested: AlgorithmId | null;
  /** The address names an algorithm that does not exist. */
  isUnknown?: boolean;
}) {
  const [showsUnknown, setShowsUnknown] = useState(isUnknown);
  const [algorithmId, setAlgorithmId] = useState(
    () => requested ?? useWorkspaceStore.getState().algorithmId ?? "bfs",
  );
  const [isPresenting, setPresenting] = useState(false);
  const shared = useSharedSession("playground", async ({ session, file }) => {
    await openSession(session);
    attachFile(file);
    setAlgorithmId(session.algorithm);
    setPresenting(session.present === true);
  });
  const [recovery, setRecovery] = useRecovery(requested === null);

  const [tour, setTour] = useTour();

  const open = (id: AlgorithmId) => {
    setAlgorithmId(id);
    setShowsUnknown(false);
    shared.dismiss();
    // Keeps the address shareable and correct after a reload, without a navigation.
    window.history.replaceState(null, "", `/playground?algorithm=${id}`);
  };
  return (
    <div className="flex min-h-dvh flex-col lg:h-dvh">
      <header className="relative z-30 flex flex-wrap items-center gap-x-2 gap-y-2 border-b bg-surface px-3 py-2 sm:gap-x-4">
        <Logo compact />
        <NavLinks />
        <label className="order-last flex w-full items-center gap-2 text-sm font-medium md:order-none md:ml-auto md:w-auto">
          <span className="md:max-2xl:sr-only">Algorithm</span>
          <select
            value={algorithmId}
            onChange={(event) => {
              if (isAlgorithmId(event.target.value)) open(event.target.value);
            }}
            className={cx(INPUT_CLASS, "h-9 min-w-0 flex-1 font-sans md:w-44 xl:w-60")}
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
        <HeaderTools className="ml-auto md:ml-0" />
      </header>
      <main id="content" tabIndex={-1} className="flex min-h-0 flex-1 flex-col outline-none">
        <h1 className="sr-only">Algorithm playground</h1>
        <SharedSessionNotice
          problem={shared.problem}
          opened={shared.opened}
          onReset={() => void shared.reapply()}
          onDismiss={shared.dismiss}
          className="border-x-0 border-t-0"
        />
        {showsUnknown && (
          <p role="alert" className="border-b bg-raised px-4 py-2 text-sm">
            There is no algorithm with the name in this link. Choose one from the list, or{" "}
            <Link href="/algorithms" className="font-semibold text-secondary hover:underline">
              see all of them
            </Link>
            .
          </p>
        )}
        {recovery && !shared.opened && (
          <div
            role="status"
            className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b bg-raised px-4 py-1.5 text-sm"
          >
            <p className="min-w-0 flex-1">
              Your last session was {getEntry(recovery.session.algorithm).name}, step{" "}
              {recovery.session.step + 1}, on {formatDate(recovery.at)}.
            </p>
            <Button
              variant="primary"
              onClick={() => {
                setRecovery(null);
                void openSession(recovery.session).then(() =>
                  setAlgorithmId(recovery.session.algorithm),
                );
              }}
            >
              Continue it
            </Button>
            <Button
              onClick={() => {
                setRecovery(null);
                void forgetRecovery();
              }}
            >
              Discard
            </Button>
          </div>
        )}
        {tour === "offered" && !recovery && !shared.opened && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b bg-raised px-4 py-1.5 text-sm">
            <p className="min-w-0 flex-1">Is this your first time here? The tour has five steps.</p>
            <Button variant="primary" onClick={() => setTour("running")}>
              Take the tour
            </Button>
            <Button onClick={() => setTour("done")}>No, thanks</Button>
          </div>
        )}
        {tour === "running" && <Tour onClose={() => setTour("done")} />}
        <Workspace
          key={String(isPresenting)}
          algorithmId={algorithmId}
          onOpen={open}
          showLink
          startPresenting={isPresenting}
          className="min-h-0 flex-1"
        />
      </main>
    </div>
  );
}

/** The tour is offered once. Later it starts from the settings page. */
function useTour() {
  const [tour, setTour] = useState<"unknown" | "offered" | "running" | "done">("unknown");
  useEffect(() => {
    const isWanted = new URLSearchParams(window.location.search).get("tour") === "start";
    let isDone = true;
    try {
      isDone = localStorage.getItem(TOUR_KEY) !== null;
    } catch {
      // Without storage it would be offered at every visit.
    }
    // The address and the storage can only be read in the browser.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTour(isWanted ? "running" : isDone ? "done" : "offered");
  }, []);
  const change = (next: "running" | "done") => {
    setTour(next);
    if (next !== "done") return;
    try {
      localStorage.setItem(TOUR_KEY, "done");
    } catch {
      // See above.
    }
  };
  return [tour, change] as const;
}

type PlaygroundRecovery = Recovery & {
  readonly session: Extract<Recovery["session"], { kind: "playground" }>;
};

/** What was open when the page was last closed. Only offered when nothing is open yet. */
function useRecovery(isWanted: boolean) {
  const [recovery, setRecovery] = useState<PlaygroundRecovery | null>(null);
  useEffect(() => {
    const isFresh = useWorkspaceStore.getState().algorithmId === null;
    const { hash, search } = window.location;
    if (!isWanted || !isFresh || hash || search.includes("workspace=")) return;
    let isCurrent = true;
    readRecovery().then(
      (found) => {
        if (isCurrent && found?.session.kind === "playground")
          setRecovery(found as PlaygroundRecovery);
      },
      () => undefined,
    );
    return () => {
      isCurrent = false;
    };
  }, [isWanted]);
  return [recovery, setRecovery] as const;
}
