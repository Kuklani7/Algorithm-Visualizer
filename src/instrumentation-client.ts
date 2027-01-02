/** Runs before the application starts in the browser. */
import { config } from "zod";

// zod tests whether it may generate code, which the content security policy forbids and reports.
config({ jitless: true });
