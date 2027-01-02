import type { SessionKind } from "./schema";

/** The page that opens each kind of session. */
export const SESSION_PATHS: Readonly<Record<SessionKind, string>> = {
  playground: "/playground",
  comparison: "/compare",
  counterexample: "/counterexamples",
  benchmark: "/benchmark",
  exercise: "/exercise",
};
