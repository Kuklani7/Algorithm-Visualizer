/** How often each answer was given. Every number comes from answers in this room. */
export function AnswerBars({
  options,
  counts,
  correct,
}: {
  options: readonly string[];
  counts: readonly number[];
  correct: number | null;
}) {
  const most = Math.max(1, ...counts);
  return (
    <ul aria-label="Answers" className="space-y-2.5 text-sm">
      {options.map((option, i) => (
        <li key={i}>
          <div className="flex justify-between gap-3">
            <span className={i === correct ? "font-semibold" : undefined}>
              {option}
              {i === correct && " (correct)"}
            </span>
            <span className="tabular-nums">{counts[i] ?? 0}</span>
          </div>
          <div className="mt-1 h-2 rounded-sm bg-raised" aria-hidden="true">
            <div
              className={`h-full rounded-sm ${i === correct ? "bg-primary" : "bg-secondary"}`}
              style={{ width: `${((counts[i] ?? 0) / most) * 100}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
