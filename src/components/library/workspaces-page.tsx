"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Copy, Download, Pencil, Search, Star, Trash2 } from "lucide-react";
import { getEntry, isAlgorithmId } from "@/algorithms/catalog";
import { INPUT_CLASS } from "@/components/inputs/draft-input";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { FileButton } from "@/components/ui/file-button";
import { IconButton } from "@/components/ui/icon-button";
import { StorageNote } from "@/components/ui/storage-note";
import { showToast } from "@/components/ui/toast";
import { sessionFromFile } from "@/session/codec";
import { SESSION_PATHS } from "@/session/paths";
import type { SessionKind } from "@/session/schema";
import { newRecord } from "@/storage/collection";
import { download, fileName } from "@/storage/files";
import {
  createWorkspace,
  exportWorkspaces,
  findWorkspaces,
  importWorkspaces,
  readTags,
  subjectOf,
  WORKSPACE_LIMITS,
  workspaces,
  type SavedWorkspace,
  type WorkspaceOrder,
} from "@/storage/workspaces";
import { cx, formatDate } from "@/utils/format";

const KIND_NAMES: Readonly<Record<SessionKind, string>> = {
  playground: "Playground",
  comparison: "Comparison",
  counterexample: "Counterexample",
  benchmark: "Benchmark",
  exercise: "Exercise",
};
const describe = ({ session }: SavedWorkspace) => {
  const subject = subjectOf(session);
  return isAlgorithmId(subject)
    ? getEntry(subject).name
    : session.kind === "exercise"
      ? subject
      : subject.replaceAll("-", " ");
};
const hrefOf = (w: SavedWorkspace) => `${SESSION_PATHS[w.session.kind]}?workspace=${w.id}`;

export function WorkspacesPage() {
  const router = useRouter();
  const { status, items, unreadable, isPersistent, problem } = workspaces.useStore();
  const [query, setQuery] = useState("");
  const [order, setOrder] = useState<WorkspaceOrder>("modified");
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [editing, setEditing] = useState<SavedWorkspace | null>(null);
  useEffect(() => void workspaces.load(), []);
  const shown = findWorkspaces(items, { query, order, onlyFavorites });

  const load = async (text: string, name: string) => {
    // One file can hold a single session or a list of workspaces.
    if (text.includes('"algoscope-workspaces"')) {
      const list = importWorkspaces(text);
      for (const w of list) if (!(await workspaces.put(w))) return;
      showToast(
        list.length === 1 ? "1 workspace imported." : `${list.length} workspaces imported.`,
      );
      return;
    }
    const session = sessionFromFile(text);
    const workspace = createWorkspace(
      session.title ?? name.replace(/(\.algoscope)?\.json$/i, ""),
      session,
    );
    if (await workspaces.put(workspace)) router.push(hrefOf(workspace));
  };
  const remove = async (w: SavedWorkspace) => {
    if (await workspaces.remove(w.id))
      showToast(`${w.name} deleted.`, { label: "Undo", run: () => void workspaces.put(w) });
  };
  const duplicate = (w: SavedWorkspace) =>
    void workspaces.put({
      ...w,
      ...newRecord(),
      name: `${w.name.slice(0, WORKSPACE_LIMITS.name - 7)} (copy)`,
    });

  return (
    <>
      <PageHeader title="Saved workspaces">
        <p>
          Inputs, comparisons and benchmark settings you have saved. They are stored in this browser
          only: another browser or device does not have them, and clearing the site data deletes
          them. Export them to keep a copy.
        </p>
      </PageHeader>
      <StorageNote {...{ isPersistent, problem }} unreadable={unreadable.length} />
      <div className="mb-5 flex flex-wrap items-end gap-3 border-y py-4">
        <label className="relative min-w-56 flex-1">
          <span className="sr-only">Search workspaces</span>
          <Search
            className="pointer-events-none absolute top-2.5 left-3 size-4 text-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search names, tags and algorithms"
            className={cx(INPUT_CLASS, "h-9 w-full pl-9 font-sans")}
          />
        </label>
        <label className="flex items-center gap-2 text-sm font-medium">
          Sort by
          <select
            value={order}
            onChange={(e) => setOrder(e.target.value as WorkspaceOrder)}
            className={cx(INPUT_CLASS, "h-9 font-sans")}
          >
            <option value="modified">Last change</option>
            <option value="created">Creation date</option>
            <option value="name">Name</option>
          </select>
        </label>
        <label className="flex h-9 items-center gap-2 text-sm font-medium">
          <input
            type="checkbox"
            checked={onlyFavorites}
            onChange={(e) => setOnlyFavorites(e.target.checked)}
            className="size-4 accent-primary"
          />
          Favorites only
        </label>
        <div className="flex flex-wrap gap-2">
          <FileButton label="Workspace or session file" onText={load}>
            Open a file
          </FileButton>
          <Button
            icon={Download}
            disabled={items.length === 0}
            onClick={() =>
              download("algoscope-workspaces.json", exportWorkspaces(items), "application/json")
            }
          >
            Export all
          </Button>
        </div>
      </div>
      {status !== "ready" ? (
        <p className="pb-16 text-muted">Reading your workspaces…</p>
      ) : shown.length === 0 ? (
        <div className="pb-16">
          <p className="text-muted">
            {items.length === 0
              ? "Nothing is saved yet. Use Save in the playground, in a comparison, on a counterexample or on a benchmark."
              : "No workspace matches."}
          </p>
          {items.length === 0 && (
            <Link
              href="/playground"
              className="mt-3 inline-block font-medium text-secondary hover:underline"
            >
              Open the playground
            </Link>
          )}
        </div>
      ) : (
        <ul aria-label="Workspaces" className="mb-16 divide-y border-b">
          {shown.map((w) => (
            <li key={w.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
              <div className="min-w-0 flex-1 basis-60">
                <Link
                  href={hrefOf(w)}
                  className="font-semibold break-words hover:text-secondary hover:underline"
                >
                  {w.name}
                </Link>
                <p className="text-sm text-muted">
                  {KIND_NAMES[w.session.kind]}, {describe(w)}
                  {w.tags.map((tag) => (
                    <span
                      key={tag}
                      className="ml-2 inline-block rounded bg-raised px-1.5 text-xs text-fg"
                    >
                      {tag}
                    </span>
                  ))}
                </p>
              </div>
              <p className="text-sm text-muted tabular-nums">{formatDate(w.updatedAt)}</p>
              <div className="-mr-2 flex">
                <IconButton
                  icon={Star}
                  label={w.isFavorite ? `Unmark ${w.name}` : `Mark ${w.name} as a favorite`}
                  hint={w.isFavorite ? "Unmark" : "Favorite"}
                  aria-pressed={w.isFavorite}
                  className={cx(w.isFavorite && "text-highlight [&>svg]:fill-current")}
                  onClick={() => void workspaces.put({ ...w, isFavorite: !w.isFavorite })}
                />
                <IconButton
                  icon={Pencil}
                  label={`Rename ${w.name}`}
                  hint="Rename and tag"
                  onClick={() => setEditing(w)}
                />
                <IconButton
                  icon={Copy}
                  label={`Duplicate ${w.name}`}
                  hint="Duplicate"
                  onClick={() => duplicate(w)}
                />
                <IconButton
                  icon={Download}
                  label={`Export ${w.name}`}
                  hint="Export"
                  tooltip={{ align: "end" }}
                  onClick={() =>
                    download(fileName(w.name, "json"), exportWorkspaces([w]), "application/json")
                  }
                />
                <IconButton
                  icon={Trash2}
                  label={`Delete ${w.name}`}
                  hint="Delete"
                  tooltip={{ align: "end" }}
                  onClick={() => void remove(w)}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
      {editing && <EditDialog workspace={editing} onClose={() => setEditing(null)} />}
    </>
  );
}

function EditDialog({ workspace, onClose }: { workspace: SavedWorkspace; onClose: () => void }) {
  const [name, setName] = useState(workspace.name);
  const [tags, setTags] = useState(workspace.tags.join(", "));
  const field = "block space-y-1.5 font-semibold";
  return (
    <Dialog title="Rename and tag" onClose={onClose}>
      <form
        className="space-y-4 text-sm"
        onSubmit={(e) => {
          e.preventDefault();
          const next = {
            ...workspace,
            name: name.trim() || workspace.name,
            tags: readTags(tags),
            updatedAt: new Date().toISOString(),
          };
          void workspaces.put(next).then((isSaved) => isSaved && onClose());
        }}
      >
        <label className={field}>
          <span>Name</span>
          <input
            data-autofocus
            required
            value={name}
            maxLength={WORKSPACE_LIMITS.name}
            onChange={(e) => setName(e.target.value)}
            className={cx(INPUT_CLASS, "h-10 w-full font-sans font-normal")}
          />
        </label>
        <label className={field}>
          <span>Tags, separated by commas</span>
          <input
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            className={cx(INPUT_CLASS, "h-10 w-full font-sans font-normal")}
          />
        </label>
        <div className="flex justify-end gap-2">
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary">
            Save
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
