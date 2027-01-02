"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { BookmarkPlus, Pencil, Trash2 } from "lucide-react";
import { INPUT_CLASS } from "@/components/inputs/draft-input";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { IconButton } from "@/components/ui/icon-button";
import { newRecord } from "@/storage/collection";
import { MAX_NOTE_LENGTH, NOTE_KINDS, notes, type Note, type NoteKind } from "@/storage/notes";
import { currentSession } from "@/store/playground-session";
import { selectGraph, useWorkspaceStore } from "@/store/workspace-store";
import type { Step } from "@/types/step";
import type { GraphInput } from "@/types/graph";
import { cx } from "@/utils/format";
import { labelsOf } from "@/utils/graph";

/** Everything in the current step that a note can be about, by kind. */
function targetsOf(
  step: Step | null,
  graph: GraphInput | null,
  name: string,
): Partial<Record<NoteKind, readonly string[]>> {
  const labels = graph ? labelsOf(graph.graph) : null;
  const arrays = step?.views.filter((v) => v.kind === "array") ?? [];
  const tables = step?.views.filter((v) => v.kind === "table") ?? [];
  const targets: Partial<Record<NoteKind, readonly string[]>> = {
    algorithm: [name],
    ...(step && { step: [`Step ${step.index + 1}: ${step.op}`] }),
    vertex: graph?.graph.vertices.map((v) => `Vertex ${v.label}`),
    edge: graph?.graph.edges.map(
      (e) =>
        `Edge ${labels?.get(e.source)} ${graph.graph.directed ? "→" : "–"} ${labels?.get(e.target)}`,
    ),
    position: arrays.flatMap((v) =>
      v.cells.map((_, i) => `${v.title}, index ${i + (v.firstIndex ?? 0)}`),
    ),
    cell: tables.flatMap((v) =>
      v.rows.flatMap((row) => v.columns.map((c) => `${v.title}, row ${row.label}, column ${c}`)),
    ),
  };
  return Object.fromEntries(Object.entries(targets).filter(([, list]) => list && list.length > 0));
}

/** Notes on the open algorithm: bookmarks, explanations, and remarks on parts of a step. */
export function NotesDialog({
  name,
  items,
  onClose,
}: {
  name: string;
  items: readonly Note[];
  onClose: () => void;
}) {
  const step = useWorkspaceStore((s) => s.step);
  const graph = selectGraph(useWorkspaceStore.getState());
  const targets = targetsOf(step, graph, name);
  const [kind, setKind] = useState<NoteKind>(step ? "step" : "algorithm");
  const [label, setLabel] = useState("");
  const [text, setText] = useState("");
  const [editing, setEditing] = useState<Note | null>(null);
  const problem = notes.useStore((s) => s.problem);
  const id = useId();
  const options = targets[kind] ?? [];
  const chosen = options.includes(label) ? label : (options[0] ?? "");

  const save = async () => {
    const session = currentSession();
    const note: Note = editing
      ? { ...editing, text: text.trim(), updatedAt: new Date().toISOString() }
      : {
          ...newRecord(),
          version: 1,
          kind,
          label: chosen.slice(0, 120),
          algorithm: session?.algorithm ?? null,
          step: kind === "algorithm" ? null : (step?.index ?? null),
          text: text.trim(),
          session: kind === "algorithm" ? null : session,
        };
    if (await notes.put(note)) {
      setText("");
      setEditing(null);
    }
  };
  const open = (note: Note) => {
    if (note.step !== null) useWorkspaceStore.getState().seek(note.step);
    onClose();
  };
  // Without a text, a note on a step is a bookmark. Other notes need something to say.
  const canSave = text.trim() !== "" || (kind === "step" && !editing);

  return (
    <Dialog title={`Notes on ${name}`} onClose={onClose}>
      <form
        className="space-y-3 text-sm"
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        {editing ? (
          <p className="font-semibold">{editing.label}</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1.5 font-semibold">
              <span className="block">About</span>
              <select
                value={kind}
                onChange={(e) => setKind(e.target.value as NoteKind)}
                className={cx(INPUT_CLASS, "h-9 w-full font-sans font-normal")}
              >
                {(Object.keys(targets) as NoteKind[]).map((k) => (
                  <option key={k} value={k}>
                    {NOTE_KINDS[k]}
                  </option>
                ))}
              </select>
            </label>
            {options.length > 1 ? (
              <label className="space-y-1.5 font-semibold">
                <span className="block">{NOTE_KINDS[kind]}</span>
                <select
                  value={chosen}
                  onChange={(e) => setLabel(e.target.value)}
                  className={cx(INPUT_CLASS, "h-9 w-full font-sans font-normal")}
                >
                  {options.map((o) => (
                    <option key={o}>{o}</option>
                  ))}
                </select>
              </label>
            ) : (
              <p className="self-end pb-2 text-muted">{chosen}</p>
            )}
          </div>
        )}
        <label htmlFor={id} className="block font-semibold">
          Note
        </label>
        <textarea
          id={id}
          rows={3}
          maxLength={MAX_NOTE_LENGTH}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={kind === "step" && !editing ? "Leave empty to bookmark the step" : undefined}
          className={cx(INPUT_CLASS, "w-full py-2 font-sans leading-relaxed")}
        />
        <div className="flex flex-wrap justify-end gap-2">
          {kind === "step" && !editing && step && (
            <Button onClick={() => setText(step.text)}>Use the explanation of this step</Button>
          )}
          {editing && (
            <Button
              onClick={() => {
                setEditing(null);
                setText("");
              }}
            >
              Cancel
            </Button>
          )}
          <Button type="submit" variant="primary" icon={BookmarkPlus} disabled={!canSave}>
            {editing ? "Save change" : text.trim() === "" ? "Bookmark step" : "Add note"}
          </Button>
        </div>
      </form>
      {problem && (
        <p role="alert" className="mt-3 text-sm font-medium text-(--bad-stroke)">
          {problem}
        </p>
      )}
      <h3 className="mt-6 border-t pt-4 text-sm font-semibold">
        {items.length === 0
          ? "No notes yet"
          : items.length === 1
            ? "1 note"
            : `${items.length} notes`}
      </h3>
      <ul className="divide-y text-sm">
        {items.map((note) => (
          <li key={note.id} className="flex items-start gap-2 py-2.5">
            <div className="min-w-0 flex-1">
              {note.step !== null ? (
                <button
                  type="button"
                  onClick={() => open(note)}
                  className="text-left font-medium text-secondary hover:underline"
                >
                  {note.label}
                </button>
              ) : (
                <p className="font-medium">{note.label}</p>
              )}
              {note.text && <p className="mt-0.5 whitespace-pre-line text-muted">{note.text}</p>}
            </div>
            <IconButton
              icon={Pencil}
              label={`Edit note on ${note.label}`}
              hint="Edit"
              onClick={() => {
                setEditing(note);
                setText(note.text);
              }}
            />
            <IconButton
              icon={Trash2}
              label={`Delete note on ${note.label}`}
              hint="Delete"
              tooltip={{ align: "end" }}
              onClick={() => void notes.remove(note.id)}
            />
          </li>
        ))}
      </ul>
      <p className="mt-3 text-sm text-muted">
        Notes stay in this browser.{" "}
        <Link href="/notes" className="font-medium text-secondary hover:underline">
          All notes
        </Link>
      </p>
    </Dialog>
  );
}
