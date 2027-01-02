type Job = { duration: number; deadline: number };

/** The smallest possible maximum lateness, reached by sorting by deadline. */
export function minimizeLateness(jobs: readonly Job[]): number {
  let time = 0;
  let latest = 0;
  for (const { duration, deadline } of [...jobs].sort((a, b) => a.deadline - b.deadline)) {
    time += duration;
    latest = Math.max(latest, time - deadline);
  }
  return latest;
}
