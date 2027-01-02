import { z } from "zod";
import { exerciseSchema } from "@/exercises/schema";
import { createCollection, newRecord } from "./collection";

export const savedExerciseSchema = z.object({
  id: z.string().min(1).max(80),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  version: z.literal(1),
  exercise: exerciseSchema,
});
export type SavedExercise = z.infer<typeof savedExerciseSchema>;
export const exercises = createCollection<SavedExercise>("exercises", savedExerciseSchema);
export const createSavedExercise = (exercise: SavedExercise["exercise"]): SavedExercise => {
  const record = newRecord();
  return { ...record, version: 1, exercise: { ...exercise, id: record.id } };
};
