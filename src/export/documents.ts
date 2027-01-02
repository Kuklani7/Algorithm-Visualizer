/** An execution as a table and as a page for printing. */
import type { ExecutionHistory } from "@/engine/history";
import { toCsv } from "@/storage/files";
import type { Step } from "@/types/step";
import { escapeXml } from "./svg";

/** More steps would make a report that nobody prints. */
export const MAX_REPORT_STEPS = 200;

const pairs = (step: Step | null) =>
  Object.entries({ ...step?.vars, ...step?.counters }) as [string, string | number | boolean][];

/** One row per step, with a column for every variable and counter that occurs. */
export function stepsToCsv(history: ExecutionHistory): string {
  const steps = Array.from({ length: history.length }, (_, i) => history.at(i));
  const names = [...new Set(steps.flatMap((s) => pairs(s).map(([name]) => name)))];
  return toCsv([
    ["step", "operation", "explanation", ...names, "result"],
    ...steps.map((step, i) => {
      const values = new Map(pairs(step));
      return [
        i + 1,
        step?.op ?? "",
        step?.text ?? "",
        ...names.map((name) => {
          const value = values.get(name) ?? "";
          return typeof value === "number" ? value : String(value);
        }),
        step?.result ?? "",
      ];
    }),
  ]);
}

export interface ReportContent {
  readonly title: string;
  readonly date: string;
  readonly input: readonly (readonly [label: string, value: string])[];
  readonly complexity: { readonly time: string; readonly space: string };
  readonly pseudocode: readonly string[];
  readonly picture: string | null;
  readonly pictureCaption: string;
  readonly history: ExecutionHistory;
  readonly notes: readonly { readonly label: string; readonly text: string }[];
}

/** A page without scripts. Everything that people typed is escaped. */
export function renderReport(r: ReportContent): string {
  const e = escapeXml;
  const result = r.history.at(r.history.length - 1)?.result;
  const rows = r.history.summaries
    .slice(0, MAX_REPORT_STEPS)
    .map((s, i) => `<tr><td>${i + 1}</td><td>${e(s.op)}</td><td>${e(s.text)}</td></tr>`)
    .join("\n");
  const left = r.history.length - MAX_REPORT_STEPS;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${e(r.title)}</title>
<style>
body{font:15px/1.55 system-ui,sans-serif;color:#0f172a;background:#fff;max-width:52rem;margin:2rem auto;padding:0 1rem}
h1{font-size:1.7rem;margin:0}h2{font-size:1.15rem;margin:2rem 0 .5rem;break-after:avoid}
p.date{color:#4f5d73;margin:.2rem 0 1rem}
dl{display:grid;grid-template-columns:max-content 1fr;gap:.25rem 1.25rem}dt{color:#4f5d73}dd{margin:0;overflow-wrap:anywhere}
pre{background:#f5f7fa;border:1px solid #d5dde8;border-radius:6px;padding:.75rem;overflow-x:auto;white-space:pre-wrap}
table{border-collapse:collapse;width:100%;font-size:.85rem}th,td{border-bottom:1px solid #d5dde8;padding:.3rem .5rem;text-align:left;vertical-align:top}
tr,figure{break-inside:avoid}figure{margin:0}figure svg{max-width:100%;height:auto}figcaption{color:#4f5d73;font-size:.9rem}
@media print{body{margin:0;max-width:none}}
</style>
</head>
<body>
<h1>${e(r.title)}</h1>
<p class="date">Made with AlgoScope on ${e(r.date)}</p>
<h2>Input</h2>
<dl>${r.input.map(([label, value]) => `<dt>${e(label)}</dt><dd>${e(value)}</dd>`).join("")}</dl>
<h2>Result</h2>
<p>${e(result ?? "This execution has no result.")}</p>
<dl><dt>Time</dt><dd>${e(r.complexity.time)}</dd><dt>Space</dt><dd>${e(r.complexity.space)}</dd><dt>Steps</dt><dd>${r.history.length}</dd></dl>
${r.picture ? `<h2>Visualization</h2>\n<figure>${r.picture}<figcaption>${e(r.pictureCaption)}</figcaption></figure>` : ""}
${r.notes.length > 0 ? `<h2>Notes</h2>\n<dl>${r.notes.map((x) => `<dt>${e(x.label)}</dt><dd>${e(x.text)}</dd>`).join("")}</dl>` : ""}
<h2>Pseudocode</h2>
<pre>${e(r.pseudocode.join("\n"))}</pre>
<h2>Execution</h2>
<table><thead><tr><th>Step</th><th>Operation</th><th>Explanation</th></tr></thead><tbody>
${rows}
</tbody></table>
${left > 0 ? `<p>${left} more steps are left out. The CSV export contains all of them.</p>` : ""}
</body>
</html>
`;
}
