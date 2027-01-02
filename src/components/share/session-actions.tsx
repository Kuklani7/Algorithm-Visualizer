"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { BookmarkPlus, RotateCcw, Share2, X } from "lucide-react";
import { INPUT_CLASS } from "@/components/inputs/draft-input";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { IconButton } from "@/components/ui/icon-button";
import { showToast } from "@/components/ui/toast";
import type { Session, SharedNote } from "@/session/schema";
import {
  createWorkspace,
  readTags,
  WORKSPACE_LIMITS,
  workspaces,
  type SavedWorkspace,
} from "@/storage/workspaces";
import { cx } from "@/utils/format";
import { ShareDialog } from "./share-dialog";

/** Saves a session under a name. */
export function SaveDialog({
  session,
  initialName,
  onSaved,
  onClose,
}: {
  session: Session;
  initialName: string;
  onSaved?: (workspace: SavedWorkspace) => void;
  onClose: () => void;
}) {
  const [name, setName] = useState(initialName.slice(0, WORKSPACE_LIMITS.name));
  const [tags, setTags] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const id = useId();
  const save = async () => {
    const workspace = { ...createWorkspace(name, session), tags: readTags(tags) };
    if (!(await workspaces.put(workspace))) {
      setProblem(workspaces.get().problem);
      return;
    }
    onSaved?.(workspace);
    onClose();
    showToast("Saved in this browser.");
  };
  return (
    <Dialog title="Save workspace" onClose={onClose}>
      <form
        className="space-y-4 text-sm"
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <div className="space-y-1.5">
          <label htmlFor={`${id}-name`} className="font-semibold">
            Name
          </label>
          <input
            id={`${id}-name`}
            value={name}
            required
            data-autofocus
            maxLength={WORKSPACE_LIMITS.name}
            onChange={(e) => setName(e.target.value)}
            className={cx(INPUT_CLASS, "h-10 w-full font-sans")}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor={`${id}-tags`} className="font-semibold">
            Tags, separated by commas
          </label>
          <input
            id={`${id}-tags`}
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            className={cx(INPUT_CLASS, "h-10 w-full font-sans")}
          />
        </div>
        <p className="leading-relaxed text-muted">
          Workspaces are stored in this browser only. They disappear when its site data is cleared.
          Export them on the{" "}
          <Link href="/workspaces" className="font-medium text-secondary hover:underline">
            workspaces page
          </Link>{" "}
          to keep a copy.
        </p>
        {problem && (
          <p role="alert" className="font-medium text-(--bad-stroke)">
            {problem}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" className="px-4">
            Save
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

/** Share and save buttons of a tool page. `getSession` is called when a dialog opens. */
export function SessionActions({
  getSession,
  title,
}: {
  getSession: () => Session;
  title: string;
}) {
  const [dialog, setDialog] = useState<{ kind: "share" | "save"; session: Session } | null>(null);
  return (
    <div className="flex gap-2">
      <Button
        icon={BookmarkPlus}
        onClick={() => setDialog({ kind: "save", session: getSession() })}
      >
        Save
      </Button>
      <Button icon={Share2} onClick={() => setDialog({ kind: "share", session: getSession() })}>
        Share
      </Button>
      {dialog?.kind === "share" && (
        <ShareDialog session={dialog.session} title={title} onClose={() => setDialog(null)} />
      )}
      {dialog?.kind === "save" && (
        <SaveDialog session={dialog.session} initialName={title} onClose={() => setDialog(null)} />
      )}
    </div>
  );
}

/** Tells that a page shows a shared state, or why a link could not be opened. */
export function SharedSessionNotice({
  problem,
  opened,
  onReset,
  onDismiss,
  className,
}: {
  problem: string | null;
  opened: { readonly session: Session; readonly file: SavedWorkspace | null } | null;
  onReset: () => void;
  onDismiss: () => void;
  className?: string;
}) {
  if (problem)
    return (
      <div
        role="alert"
        className={cx(
          "flex items-center gap-3 border border-(--bad-stroke) bg-(--bad-fill) px-4 py-2 text-sm text-(--bad-text)",
          className,
        )}
      >
        <p className="min-w-0 flex-1">{problem} The example input is shown instead.</p>
        <Button onClick={onDismiss} className="text-fg">
          Close
        </Button>
      </div>
    );
  if (!opened || opened.file) return null;
  const notes: readonly SharedNote[] = opened.session.notes ?? [];
  return (
    <section
      aria-label="Shared session"
      className={cx("border bg-raised px-4 py-2 text-sm", className)}
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <p className="min-w-0 flex-1">
          <span className="font-semibold">Shared: </span>
          {opened.session.title ?? "a session from a link"}
        </p>
        <Button icon={RotateCcw} onClick={onReset}>
          Back to the shared state
        </Button>
        <IconButton
          icon={X}
          label="Close this message"
          onClick={onDismiss}
          tooltip={{ side: "bottom", align: "end" }}
        />
      </div>
      {notes.length > 0 && (
        <details className="mt-1" open>
          <summary className="cursor-pointer font-medium">
            {notes.length === 1 ? "1 note" : `${notes.length} notes`} from the sender
          </summary>
          <ul className="mt-1 max-h-40 space-y-1 overflow-y-auto pl-4">
            {notes.map((n, i) => (
              <li key={i}>
                <span className="font-medium">{n.label}: </span>
                <span className="whitespace-pre-line text-muted">{n.text || "Bookmark"}</span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
