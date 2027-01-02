import { useEffect } from "react";
import { loadActivity, useActivity } from "@/learning/activity";

/** Learning progress of this browser. Reads it from the database on first use. */
export function useProgress() {
  const activity = useActivity();
  const { status } = activity;
  useEffect(() => {
    if (status === "loading") void loadActivity();
  }, [status]);
  return activity;
}
