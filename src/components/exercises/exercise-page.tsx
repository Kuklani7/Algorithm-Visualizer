"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { SharedSessionNotice } from "@/components/share/session-actions";
import type { CustomExercise } from "@/exercises/schema";
import { useSharedSession } from "@/hooks/use-shared-session";
import { exercises } from "@/storage/exercises";
import { ExercisePlayer } from "./exercise-player";

/** Opens the exercise in the link, or offers the ones saved in this browser. */
export function ExercisePage() {
  const [exercise, setExercise] = useState<CustomExercise | null>(null);
  const saved = exercises.useStore((s) => s.items);
  const shared = useSharedSession("exercise", ({ session }) => setExercise(session.exercise));
  useEffect(() => void exercises.load(), []);
  if (exercise)
    return (
      <div className="pt-8 pb-16">
        <ExercisePlayer key={exercise.id} exercise={exercise} />
        <p className="mt-10 max-w-[75ch] text-sm leading-relaxed text-muted">
          Someone wrote this exercise with AlgoScope. The answer is checked in your browser and is
          not sent to anyone. The solution is part of the link, so this is practice and not an exam.
        </p>
      </div>
    );
  return (
    <>
      <PageHeader title="Exercise">
        <p>Open a link that somebody has shared with you, or one of your own exercises.</p>
      </PageHeader>
      <SharedSessionNotice
        problem={shared.problem}
        opened={null}
        onReset={() => undefined}
        onDismiss={shared.dismiss}
        className="mb-4 rounded-xl"
      />
      <div className="pb-16">
        {saved.length > 0 && (
          <ul aria-label="Your exercises" className="mb-6 divide-y border-y">
            {saved.map((s) => (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => setExercise(s.exercise)}
                  className="w-full py-3 text-left font-medium text-secondary hover:underline"
                >
                  {s.exercise.title}
                </button>
              </li>
            ))}
          </ul>
        )}
        <Link href="/instructor" className="font-medium text-secondary hover:underline">
          Build an exercise
        </Link>
      </div>
    </>
  );
}
