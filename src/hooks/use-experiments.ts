import { useCallback, useEffect, useState } from "react";
import { MAX_NAME_LENGTH, parseExperiment, type Experiment } from "@/benchmark/experiment";
import * as database from "@/storage/database";

/** Saved experiments, newest first. They never leave this browser. */
export function useExperiments() {
  const [experiments, setExperiments] = useState<readonly Experiment[]>([]);
  const [unreadable, setUnreadable] = useState(0);
  const [isPersistent, setPersistent] = useState(true);
  const [problem, setProblem] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const stored = await database.readAll("experiments");
    const readable = stored.flatMap((value) => parseExperiment(value) ?? []);
    setExperiments(readable.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
    setUnreadable(stored.length - readable.length);
    setPersistent(await database.isPersistent());
  }, []);
  /** Runs a change, shows what went wrong if anything did, and reads the list again. */
  const change = useCallback(
    async (action: () => Promise<void>): Promise<boolean> => {
      try {
        await action();
        await refresh();
        setProblem(null);
        return true;
      } catch (error) {
        setProblem(error instanceof Error ? error.message : "The change could not be saved.");
        return false;
      }
    },
    [refresh],
  );
  useEffect(() => {
    // The list lives outside of React and is read once the page is in the browser.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void change(async () => undefined);
  }, [change]);

  return {
    experiments,
    unreadable,
    isPersistent,
    problem,
    save: (experiment: Experiment) => change(() => database.write("experiments", experiment)),
    rename: (experiment: Experiment, name: string) =>
      change(() =>
        database.write("experiments", {
          ...experiment,
          name: name.trim().slice(0, MAX_NAME_LENGTH) || experiment.name,
        }),
      ),
    remove: (id: string) => change(() => database.remove("experiments", id)),
    clear: () => change(() => database.clear("experiments")),
  };
}
