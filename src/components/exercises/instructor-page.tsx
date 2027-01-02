"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, Copy, Pencil, Play, Plus, Save, Share2, Trash2 } from "lucide-react";
import { INPUT_CLASS } from "@/components/inputs/draft-input";
import { PageHeader } from "@/components/layout/page-header";
import { ShareDialog } from "@/components/share/share-dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog } from "@/components/ui/dialog";
import { FileButton } from "@/components/ui/file-button";
import { IconButton } from "@/components/ui/icon-button";
import { Panel } from "@/components/ui/panel";
import { StorageNote } from "@/components/ui/storage-note";
import { showToast } from "@/components/ui/toast";
import { defaultTask, newExercise } from "@/exercises/defaults";
import { prepareExercise } from "@/exercises/prepare";
import {
  EXERCISE_LIMITS,
  TASK_TYPE_IDS,
  TASK_TYPES,
  type CustomExercise,
  type TaskType,
} from "@/exercises/schema";
import { sessionFromFile } from "@/session/codec";
import { SESSION_VERSION } from "@/session/schema";
import { newRecord } from "@/storage/collection";
import { createSavedExercise, exercises, type SavedExercise } from "@/storage/exercises";
import { cx, formatDate } from "@/utils/format";
import { ExercisePlayer, usePrepared } from "./exercise-player";
import { TaskEditor } from "./task-editor";

const LEVELS = ["Beginner", "Intermediate", "Advanced"] as const;

export function InstructorPage() {
  const { status, items, unreadable, isPersistent, problem } = exercises.useStore();
  const [editing, setEditing] = useState<SavedExercise | "new" | null>(null);
  const [sharing, setSharing] = useState<CustomExercise | null>(null);
  const [playing, setPlaying] = useState<CustomExercise | null>(null);
  useEffect(() => void exercises.load(), []);

  const load = async (text: string) => {
    const session = sessionFromFile(text);
    if (session.kind !== "exercise") throw new Error("This file does not contain an exercise.");
    // An exercise that cannot be used is refused here, with the reason.
    await prepareExercise(session.exercise.task);
    if (await exercises.put(createSavedExercise(session.exercise)))
      showToast(`${session.exercise.title} imported.`);
  };
  const remove = async (saved: SavedExercise) => {
    if (await exercises.remove(saved.id))
      showToast(`${saved.exercise.title} deleted.`, {
        label: "Undo",
        run: () => void exercises.put(saved),
      });
  };
  if (editing)
    return (
      <ExerciseEditor
        saved={editing === "new" ? null : editing}
        onClose={() => setEditing(null)}
        onShare={setSharing}
        sharing={sharing}
        onCloseShare={() => setSharing(null)}
      />
    );
  return (
    <>
      <PageHeader title="Instructor tools">
        <p>
          Build an exercise, try it, and share it as a link. Answers are checked by the same
          algorithms that AlgoScope visualizes, and every valid answer is accepted.
        </p>
      </PageHeader>
      <StorageNote {...{ isPersistent, problem }} unreadable={unreadable.length} />
      <div className="mb-5 flex flex-wrap gap-2">
        <Button
          icon={Plus}
          variant="primary"
          className="h-10 px-4"
          onClick={() => setEditing("new")}
        >
          New exercise
        </Button>
        <FileButton label="Exercise file" onText={load}>
          Import an exercise
        </FileButton>
      </div>
      {status !== "ready" ? (
        <p className="text-muted">Reading your exercises…</p>
      ) : items.length === 0 ? (
        <p className="text-muted">You have not saved an exercise in this browser yet.</p>
      ) : (
        <ul aria-label="Exercises" className="divide-y border-y">
          {items.map((saved) => {
            const { exercise } = saved;
            return (
              <li key={saved.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
                <div className="min-w-0 flex-1 basis-60">
                  <p className="font-semibold break-words">{exercise.title}</p>
                  <p className="text-sm text-muted">
                    {TASK_TYPES[exercise.task.type].name}, {exercise.difficulty.toLowerCase()},{" "}
                    {formatDate(saved.updatedAt)}
                  </p>
                </div>
                <div className="-mr-2 flex">
                  <IconButton
                    icon={Play}
                    label={`Try ${exercise.title}`}
                    hint="Try it"
                    onClick={() => setPlaying(exercise)}
                  />
                  <IconButton
                    icon={Pencil}
                    label={`Edit ${exercise.title}`}
                    hint="Edit"
                    onClick={() => setEditing(saved)}
                  />
                  <IconButton
                    icon={Share2}
                    label={`Share ${exercise.title}`}
                    hint="Share or export"
                    onClick={() => setSharing(exercise)}
                  />
                  <IconButton
                    icon={Copy}
                    label={`Duplicate ${exercise.title}`}
                    hint="Duplicate"
                    onClick={() =>
                      void exercises.put(
                        createSavedExercise({
                          ...exercise,
                          title: `${exercise.title.slice(0, EXERCISE_LIMITS.name - 7)} (copy)`,
                        }),
                      )
                    }
                  />
                  <IconButton
                    icon={Trash2}
                    label={`Delete ${exercise.title}`}
                    hint="Delete"
                    tooltip={{ align: "end" }}
                    onClick={() => void remove(saved)}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <p className="mt-8 max-w-[75ch] pb-16 text-sm leading-relaxed text-muted">
        Exercises are for practice, not for graded exams. Everything a student needs to check an
        answer is part of the link, including the solution, and no result is sent back to you. To
        see answers as they come in, lead a{" "}
        <Link href="/classroom" className="font-medium text-secondary hover:underline">
          classroom
        </Link>
        .
      </p>
      {sharing && <ShareExercise exercise={sharing} onClose={() => setSharing(null)} />}
      {playing && (
        <Dialog title="Try the exercise" size="wide" onClose={() => setPlaying(null)}>
          <ExercisePlayer exercise={playing} isPreview />
        </Dialog>
      )}
    </>
  );
}

const ShareExercise = ({
  exercise,
  onClose,
}: {
  exercise: CustomExercise;
  onClose: () => void;
}) => (
  <ShareDialog
    session={{ v: SESSION_VERSION, kind: "exercise", exercise }}
    title={exercise.title}
    onClose={onClose}
  />
);

function ExerciseEditor({
  saved,
  sharing,
  onShare,
  onClose,
  onCloseShare,
}: {
  saved: SavedExercise | null;
  sharing: CustomExercise | null;
  onShare: (exercise: CustomExercise) => void;
  onClose: () => void;
  onCloseShare: () => void;
}) {
  const [record, setRecord] = useState(saved);
  const [exercise, setExercise] = useState<CustomExercise>(saved?.exercise ?? newExercise);
  const [savedText, setSavedText] = useState(() => (saved ? JSON.stringify(saved.exercise) : ""));
  const problem = exercises.useStore((s) => s.problem);
  const prepared = usePrepared(exercise);
  const change = (patch: Partial<CustomExercise>) => setExercise((e) => ({ ...e, ...patch }));
  const isSaved = JSON.stringify(exercise) === savedText;
  const canUse = prepared.status === "ready" && exercise.title.trim() !== "";

  const save = async () => {
    const title = exercise.title.trim();
    const hints = exercise.hints.map((h) => h.trim()).filter(Boolean);
    const next: SavedExercise = record
      ? {
          ...record,
          updatedAt: newRecord().updatedAt,
          exercise: { ...exercise, id: record.id, title, hints },
        }
      : createSavedExercise({ ...exercise, title, hints });
    if (!(await exercises.put(next))) return;
    setRecord(next);
    setExercise(next.exercise);
    setSavedText(JSON.stringify(next.exercise));
    showToast("Exercise saved in this browser.");
  };
  const text = (
    key: "title" | "description" | "objective" | "explanation",
    label: string,
    max: number,
    rows = 1,
  ) => (
    <label className="block space-y-1.5 text-sm font-medium">
      <span>{label}</span>
      {rows === 1 ? (
        <input
          value={exercise[key]}
          maxLength={max}
          onChange={(e) => change({ [key]: e.target.value })}
          className={cx(INPUT_CLASS, "h-9 w-full font-sans font-normal")}
        />
      ) : (
        <textarea
          rows={rows}
          value={exercise[key]}
          maxLength={max}
          onChange={(e) => change({ [key]: e.target.value })}
          className={cx(INPUT_CLASS, "h-auto w-full py-2 font-sans leading-relaxed font-normal")}
        />
      )}
    </label>
  );
  return (
    <div className="pt-6 pb-16">
      <button
        type="button"
        onClick={() => {
          if (isSaved || window.confirm("Leave without saving your changes?")) onClose();
        }}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-secondary hover:underline"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        All exercises
      </button>
      <div className="mt-3 mb-5 flex flex-wrap items-center gap-3">
        <h1 className="mr-auto text-3xl font-semibold tracking-tight">
          {record ? "Edit exercise" : "New exercise"}
        </h1>
        <p role="status" className="text-sm text-muted">
          {isSaved ? "Saved" : "Not saved yet"}
        </p>
        <Button icon={Share2} disabled={!canUse} onClick={() => onShare(exercise)}>
          Share
        </Button>
        <Button
          icon={Save}
          variant="primary"
          disabled={!canUse || isSaved}
          onClick={() => void save()}
        >
          Save exercise
        </Button>
      </div>
      {problem && (
        <p role="alert" className="mb-4 font-medium text-(--bad-stroke)">
          {problem}
        </p>
      )}
      <div className="grid items-start gap-6 lg:grid-cols-[24rem_minmax(0,1fr)]">
        <div className="space-y-4">
          <Panel title="Task">
            <div className="space-y-4">
              <label className="block space-y-1.5 text-sm font-medium">
                <span>Kind of exercise</span>
                <select
                  value={exercise.task.type}
                  onChange={(e) => change({ task: defaultTask(e.target.value as TaskType) })}
                  className={cx(INPUT_CLASS, "h-9 w-full font-sans font-normal")}
                >
                  {TASK_TYPE_IDS.map((t) => (
                    <option key={t} value={t}>
                      {TASK_TYPES[t].name}
                    </option>
                  ))}
                </select>
                <span className="block leading-relaxed font-normal text-muted">
                  {TASK_TYPES[exercise.task.type].help}
                </span>
              </label>
              <TaskEditor
                key={exercise.task.type}
                task={exercise.task}
                onChange={(task) => change({ task })}
              />
            </div>
          </Panel>
          <Panel title="Text">
            <div className="space-y-4">
              {text("title", "Title", EXERCISE_LIMITS.name)}
              {text("objective", "Learning objective", 300)}
              {text("description", "Introduction", EXERCISE_LIMITS.text, 3)}
              <label className="block space-y-1.5 text-sm font-medium">
                <span>Difficulty</span>
                <select
                  value={exercise.difficulty}
                  onChange={(e) =>
                    change({
                      difficulty: LEVELS.find((l) => l === e.target.value) ?? "Beginner",
                    })
                  }
                  className={cx(INPUT_CLASS, "h-9 w-full font-sans font-normal")}
                >
                  {LEVELS.map((l) => (
                    <option key={l}>{l}</option>
                  ))}
                </select>
              </label>
            </div>
          </Panel>
          <Panel title="Help">
            <div className="space-y-4">
              <fieldset className="space-y-2">
                <legend className="mb-1.5 text-sm font-medium">
                  Hints, shown one after another
                </legend>
                {exercise.hints.map((hint, i) => (
                  <div key={i} className="flex gap-1">
                    <input
                      aria-label={`Hint ${i + 1}`}
                      value={hint}
                      maxLength={500}
                      onChange={(e) =>
                        change({
                          hints: exercise.hints.map((h, j) => (i === j ? e.target.value : h)),
                        })
                      }
                      className={cx(INPUT_CLASS, "h-9 min-w-0 flex-1 font-sans")}
                    />
                    <IconButton
                      icon={Trash2}
                      label={`Delete hint ${i + 1}`}
                      hint="Delete"
                      tooltip={{ align: "end" }}
                      onClick={() => change({ hints: exercise.hints.filter((_, j) => j !== i) })}
                    />
                  </div>
                ))}
                <Button
                  icon={Plus}
                  disabled={exercise.hints.length >= EXERCISE_LIMITS.hints}
                  onClick={() => change({ hints: [...exercise.hints, ""] })}
                >
                  Add a hint
                </Button>
              </fieldset>
              {text("explanation", "Explanation after the answer", EXERCISE_LIMITS.text, 3)}
              <Checkbox
                checked={exercise.allowSolution}
                onChange={(allowSolution) => change({ allowSolution })}
              >
                Students may reveal the solution
              </Checkbox>
            </div>
          </Panel>
        </div>
        <section aria-label="Preview" className="min-w-0 rounded-xl border border-dashed p-5">
          <p className="mb-4 text-sm font-medium text-muted">Preview, as students see it</p>
          <ExercisePlayer
            exercise={{ ...exercise, hints: exercise.hints.filter((h) => h.trim() !== "") }}
            isPreview
          />
        </section>
      </div>
      {sharing && (
        <ShareExercise
          exercise={{ ...sharing, hints: sharing.hints.filter((h) => h.trim() !== "") }}
          onClose={onCloseShare}
        />
      )}
    </div>
  );
}
