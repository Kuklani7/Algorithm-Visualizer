# Web Workers

Two tasks can take long enough to block a page: benchmarks and the search for counterexamples. Both run
in module workers, which Next.js bundles from `new Worker(new URL("./worker.ts", import.meta.url))`.
Workers are created when a task starts and terminated when it ends, is cancelled or the page is left.

Both sides of each protocol check messages with zod. Every message carries the id of its task, and
messages from an earlier task are ignored.

## Benchmark worker

```mermaid
sequenceDiagram
  participant P as Page (controller.ts)
  participant W as Worker (worker.ts)
  P->>W: INITIALIZE (configuration)
  W->>P: READY (clock resolution)
  P->>W: START (first size, excluded algorithms)
  loop every size
    W->>P: PROGRESS (algorithm, phase)
    W->>P: RESULT (measurements)
  end
  W->>P: COMPLETE
  P->>W: CANCEL, at any time
```

- **Cancelling.** The worker pauses between executions to receive messages. If it has not stopped after
  300 ms because one execution takes long, the page terminates it.
- **Time limits.** A worker cannot interrupt its own synchronous code, so the page watches the clock. When
  a batch exceeds the limit, the page terminates the worker, records a timeout for that algorithm and
  continues in a new worker without it.
- **Errors.** `ERROR`, an unreadable message and a worker that does not start all end the run with a
  message. Sizes that were finished stay visible.

## Counterexample worker

It receives `START` and answers with `PROGRESS`, then `COMPLETE` or `ERROR`. Cancelling terminates it. The
last progress message contains what was found so far. Minimizing needs at most 5000 short runs and
happens on the page.

## Testing

`createWorker` is a parameter of the benchmark controller, so unit tests use a fake worker and a fake
clock to test timeouts and cancelling. The browser tests use the real workers.
