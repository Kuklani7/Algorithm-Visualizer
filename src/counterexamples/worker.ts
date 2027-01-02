import { getProblem } from "./problems";
import { requestSchema, type SearchResponse } from "./protocol";
import { searchCounterexamples } from "./search";

const post = (message: SearchResponse) => postMessage(message);

addEventListener("message", (event: MessageEvent<unknown>) => {
  const parsed = requestSchema.safeParse(event.data);
  if (!parsed.success) return post({ type: "ERROR", runId: "", message: "Unknown message." });
  const { runId, options } = parsed.data;
  const problem = getProblem(parsed.data.problem);
  const strategy = problem?.strategies.find((s) => s.id === parsed.data.strategy);
  if (!problem || !strategy)
    return post({ type: "ERROR", runId, message: "This strategy does not exist." });
  searchCounterexamples(problem, strategy, options, {
    now: () => performance.now(),
    // Cancelling terminates the worker, so there is no message to wait for.
    pause: () => Promise.resolve(),
    isCancelled: () => false,
    onProgress: (p) => post({ type: "PROGRESS", runId, ...p, found: [...p.found] }),
  })
    .then((result) => post({ type: "COMPLETE", runId, ...result, found: [...result.found] }))
    .catch((error: unknown) =>
      post({
        type: "ERROR",
        runId,
        message: error instanceof Error ? error.message : "The search failed.",
      }),
    );
});
