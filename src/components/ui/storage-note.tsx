/** Says where data is, and what happens when the browser refuses to keep it. */
export function StorageNote({
  isPersistent,
  problem,
  unreadable = 0,
}: {
  isPersistent: boolean;
  problem: string | null;
  unreadable?: number;
}) {
  return (
    <>
      {!isPersistent && (
        <p role="status" className="mb-4 rounded-lg border bg-raised px-4 py-3 text-sm">
          This browser does not allow storage here, for example in a private window. What you save
          lasts until you close this tab.
        </p>
      )}
      {unreadable > 0 && (
        <p role="status" className="mb-4 rounded-lg border bg-raised px-4 py-3 text-sm">
          {unreadable === 1 ? "1 entry" : `${unreadable} entries`} could not be read and{" "}
          {unreadable === 1 ? "is" : "are"} not shown. The rest is not affected.
        </p>
      )}
      {problem && (
        <p
          role="alert"
          className="mb-4 rounded-lg border border-(--bad-stroke) bg-(--bad-fill) px-4 py-3 text-sm text-(--bad-text)"
        >
          {problem}
        </p>
      )}
    </>
  );
}
