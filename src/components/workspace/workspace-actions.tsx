"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BookmarkPlus,
  Copy,
  Download,
  NotebookPen,
  Presentation,
  Save,
  Share2,
  type LucideIcon,
} from "lucide-react";
import { getEntry } from "@/algorithms/catalog";
import { SaveDialog } from "@/components/share/session-actions";
import { ShareDialog } from "@/components/share/share-dialog";
import type { PlaygroundSession } from "@/session/schema";
import { notes, toShared } from "@/storage/notes";
import { attachFile, saveFile, useFileStore } from "@/store/file-store";
import { currentSession } from "@/store/playground-session";
import { useSettings } from "@/store/settings-store";
import type { AlgorithmId } from "@/types/algorithm";
import { cx } from "@/utils/format";
import { ExportDialog } from "./export-dialog";
import { NotesDialog } from "./notes-dialog";

type Open =
  | { readonly kind: "save" | "share"; readonly session: PlaygroundSession }
  | { readonly kind: "export" | "notes" };

const STATUS = {
  saved: "Saved",
  changed: "Not saved yet",
  saving: "Saving",
  failed: "Could not be saved",
} as const;

/** What can be done with the workspace as a whole. */
export function WorkspaceActions({
  algorithmId,
  onPresent,
}: {
  algorithmId: AlgorithmId;
  onPresent: () => void;
}) {
  const [open, setOpen] = useState<Open | null>(null);
  const { file, status } = useFileStore();
  const { autosave } = useSettings();
  const all = notes.useStore((s) => s.items);
  const own = useMemo(() => all.filter((n) => n.algorithm === algorithmId), [all, algorithmId]);
  const { name } = getEntry(algorithmId);
  useEffect(() => void notes.load(), []);

  const withSession = (kind: "save" | "share") => () => {
    const session = currentSession();
    if (session) setOpen({ kind, session });
  };
  return (
    <div
      role="group"
      aria-label="Workspace tools"
      className="flex min-h-10 items-center gap-0.5 border-b bg-surface px-2"
    >
      <p className="mr-auto min-w-0 truncate pl-1.5 text-sm" role="status">
        {file ? (
          <>
            <span className="font-medium">{file.name}</span>
            <span
              className={cx("ml-2", status === "failed" ? "text-(--bad-stroke)" : "text-muted")}
            >
              {STATUS[status]}
            </span>
          </>
        ) : (
          <span className="text-muted max-sm:sr-only">Not saved as a workspace</span>
        )}
      </p>
      {file && (!autosave || status === "failed") && (
        <Action icon={Save} label="Save" onClick={() => void saveFile()} />
      )}
      {file ? (
        <Action icon={Copy} label="Save a copy" onClick={withSession("save")} />
      ) : (
        <Action icon={BookmarkPlus} label="Save" onClick={withSession("save")} />
      )}
      <Action icon={Share2} label="Share" onClick={withSession("share")} />
      <Action icon={Download} label="Export" onClick={() => setOpen({ kind: "export" })} />
      <Action
        icon={NotebookPen}
        label={own.length > 0 ? `Notes (${own.length})` : "Notes"}
        onClick={() => setOpen({ kind: "notes" })}
      />
      <Action icon={Presentation} label="Present" onClick={onPresent} />
      {open?.kind === "save" && (
        <SaveDialog
          session={open.session}
          initialName={file ? `${file.name} copy` : name}
          onSaved={attachFile}
          onClose={() => setOpen(null)}
        />
      )}
      {open?.kind === "share" && (
        <ShareDialog
          session={open.session}
          title={file?.name ?? name}
          notes={own.map(toShared)}
          onClose={() => setOpen(null)}
        />
      )}
      {open?.kind === "export" && <ExportDialog notes={own} onClose={() => setOpen(null)} />}
      {open?.kind === "notes" && (
        <NotesDialog name={name} items={own} onClose={() => setOpen(null)} />
      )}
    </div>
  );
}

/** Only the icon is shown where there is no room for the label. */
function Action({
  icon: Icon,
  label,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md px-2 text-sm font-medium text-muted transition-colors hover:bg-raised hover:text-fg"
    >
      <Icon className="size-4" aria-hidden="true" />
      <span className="max-xl:sr-only">{label}</span>
    </button>
  );
}
