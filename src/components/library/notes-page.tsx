"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Download, Search, Trash2 } from "lucide-react";
import { getEntry } from "@/algorithms/catalog";
import { INPUT_CLASS } from "@/components/inputs/draft-input";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { StorageNote } from "@/components/ui/storage-note";
import { showToast } from "@/components/ui/toast";
import { SESSION_KEY, encodeSession } from "@/session/codec";
import { SESSION_PATHS } from "@/session/paths";
import { download } from "@/storage/files";
import {
  exportNotes,
  findNotes,
  NOTE_KINDS,
  notes,
  type Note,
  type NoteKind,
} from "@/storage/notes";
import { cx, formatDate } from "@/utils/format";

/** A document navigation, because the page may already be open with another session. */
async function reopen({ session }: Note) {
  if (session)
    window.location.assign(
      new URL(
        `${SESSION_PATHS[session.kind]}#${SESSION_KEY}=${await encodeSession(session)}`,
        window.location.origin,
      ),
    );
}

export function NotesPage() {
  const { status, items, unreadable, isPersistent, problem } = notes.useStore();
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<NoteKind | "">("");
  useEffect(() => void notes.load(), []);
  const shown = findNotes(items, query).filter((n) => !kind || n.kind === kind);
  const remove = async (note: Note) => {
    if (await notes.remove(note.id))
      showToast("Note deleted.", { label: "Undo", run: () => void notes.put(note) });
  };
  return (
    <>
      <PageHeader title="Notes">
        <p>
          Bookmarked steps, explanations and remarks. They are stored in this browser only and are
          never part of a shared link unless you choose to include them.
        </p>
      </PageHeader>
      <StorageNote {...{ isPersistent, problem }} unreadable={unreadable.length} />
      <div className="mb-5 flex flex-wrap items-end gap-3 border-y py-4">
        <label className="relative min-w-56 flex-1">
          <span className="sr-only">Search notes</span>
          <Search
            className="pointer-events-none absolute top-2.5 left-3 size-4 text-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search notes"
            className={cx(INPUT_CLASS, "h-9 w-full pl-9 font-sans")}
          />
        </label>
        <label className="flex items-center gap-2 text-sm font-medium">
          About
          <select
            value={kind}
            onChange={(e) => setKind(e.target.value as NoteKind | "")}
            className={cx(INPUT_CLASS, "h-9 font-sans")}
          >
            <option value="">Everything</option>
            {(Object.keys(NOTE_KINDS) as NoteKind[]).map((k) => (
              <option key={k} value={k}>
                {NOTE_KINDS[k]}
              </option>
            ))}
          </select>
        </label>
        <Button
          icon={Download}
          disabled={items.length === 0}
          onClick={() => download("algoscope-notes.json", exportNotes(items), "application/json")}
        >
          Export notes
        </Button>
      </div>
      {status !== "ready" ? (
        <p className="pb-16 text-muted">Reading your notes…</p>
      ) : shown.length === 0 ? (
        <p className="pb-16 text-muted">
          {items.length === 0 ? (
            <>
              No notes yet. Use the notebook in the{" "}
              <Link href="/playground" className="font-medium text-secondary hover:underline">
                playground
              </Link>{" "}
              to bookmark a step, or keep a counterexample you have found.
            </>
          ) : (
            "No note matches."
          )}
        </p>
      ) : (
        <ul aria-label="Notes" className="mb-16 divide-y border-b">
          {shown.map((note) => (
            <li key={note.id} className="flex items-start gap-4 py-4">
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{note.label}</p>
                <p className="text-sm text-muted">
                  {NOTE_KINDS[note.kind]}
                  {note.algorithm && (
                    <>
                      ,{" "}
                      <Link
                        href={getEntry(note.algorithm).href}
                        className="text-secondary hover:underline"
                      >
                        {getEntry(note.algorithm).name}
                      </Link>
                    </>
                  )}
                  , {formatDate(note.updatedAt)}
                </p>
                {note.text && (
                  <p className="mt-1.5 max-w-[75ch] leading-relaxed break-words whitespace-pre-line">
                    {note.text}
                  </p>
                )}
                {note.session && (
                  <Button className="mt-2" onClick={() => void reopen(note)}>
                    Open with this input
                  </Button>
                )}
              </div>
              <IconButton
                icon={Trash2}
                label={`Delete note on ${note.label}`}
                hint="Delete"
                tooltip={{ align: "end" }}
                onClick={() => void remove(note)}
              />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
