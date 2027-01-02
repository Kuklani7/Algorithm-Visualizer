import { useCallback, useEffect, useRef, useState } from "react";
import { decodeSession, sessionInHash } from "@/session/codec";
import type { Session, SessionKind, SessionOf } from "@/session/schema";
import { workspaces, type SavedWorkspace } from "@/storage/workspaces";

export interface OpenedSession<K extends SessionKind> {
  readonly session: SessionOf<K>;
  /** Set when it comes from this browser and not from a link. */
  readonly file: SavedWorkspace | null;
}

interface Loaded {
  readonly session: Session;
  readonly file: SavedWorkspace | null;
}
const isKind = <K extends SessionKind>(session: Session, kind: K): session is SessionOf<K> =>
  session.kind === kind;

/**
 * Opens what the address asks for: a session in the fragment (`#session=…`), which never
 * reaches a server, or a saved workspace (`?workspace=…`). `open` may throw to refuse it.
 */
export function useSharedSession<K extends SessionKind>(
  kind: K,
  open: (opened: OpenedSession<K>) => void | Promise<void>,
) {
  const [opened, setOpened] = useState<OpenedSession<K> | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const openRef = useRef(open);
  useEffect(() => {
    openRef.current = open;
  });

  const apply = useCallback(
    async (load: () => Promise<Loaded>) => {
      try {
        const { session, file } = await load();
        if (!isKind(session, kind))
          throw new Error("This link belongs to another part of AlgoScope.");
        const own = { session, file };
        await openRef.current(own);
        setOpened(own);
        setProblem(null);
      } catch (error) {
        setOpened(null);
        setProblem(error instanceof Error ? error.message : "This session could not be opened.");
      }
    },
    [kind],
  );

  useEffect(() => {
    const read = () => {
      const encoded = sessionInHash(window.location.hash);
      const id = new URLSearchParams(window.location.search).get("workspace");
      if (encoded) void apply(async () => ({ session: await decodeSession(encoded), file: null }));
      else if (id)
        void apply(async () => {
          await workspaces.load();
          const file = workspaces.get().items.find((w) => w.id === id);
          if (!file) throw new Error("This workspace does not exist in this browser.");
          return { session: file.session, file };
        });
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, [apply]);

  return {
    opened,
    problem,
    /** Goes back to the state in the link. */
    reapply: () => opened && apply(() => Promise.resolve(opened)),
    dismiss: () => {
      setOpened(null);
      setProblem(null);
    },
  };
}
