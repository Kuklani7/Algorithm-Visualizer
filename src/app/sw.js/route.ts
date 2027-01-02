import { readFile } from "node:fs/promises";
import path from "node:path";

/** Built with a new version every time, so that browsers notice a new release. */
export const dynamic = "force-static";

export async function GET() {
  const source = await readFile(path.join(process.cwd(), "src/app/sw.js/worker.js"), "utf8");
  const version = process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 12) ?? Date.now().toString(36);
  return new Response(source.replace("__VERSION__", version), {
    headers: {
      "Content-Type": "text/javascript; charset=utf-8",
      "Cache-Control": "public, max-age=0, must-revalidate",
    },
  });
}
