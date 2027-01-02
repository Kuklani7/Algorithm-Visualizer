import { readdirSync, readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it, vi } from "vitest";
import { ALL_ENTRIES } from "@/algorithms/catalog";
import { loadAlgorithm } from "@/algorithms/loaders";
import { withoutDetails } from "@/components/app/analytics";
import { buildSearchIndex } from "@/data/search-index";
import { searchItems } from "@/data/search-index-client";
import { defaultValues, execute } from "@/engine/execute";
import { explainStep } from "@/engine/explain";
import { renderReport, stepsToCsv } from "@/export/documents";
import { PALETTES, toneColors } from "@/export/palette";
import { renderPicture } from "@/export/svg";
import { getChallenge } from "@/learning/challenges";
import { getExercise } from "@/learning/manual";
import { isTaskDone, pathProgress, PATHS, suggestPath, type Done } from "@/learning/paths";
import { securityHeaders } from "@/security-headers";
import { DEFAULT_SETTINGS, readSettings } from "@/store/settings-store";
import { getProblem } from "@/counterexamples/problems";
import type { GraphInput } from "@/types/graph";
import { APPEARANCE_SCRIPT, applySettings } from "@/utils/appearance";
import { highlight, type CodeLanguage } from "@/utils/highlight";

const nothing: Done = {
  completed: new Set(),
  executed: new Set(),
  predicted: new Set(),
  manual: new Set(),
  refuted: new Set(),
  benchmarks: 0,
};

describe("learning paths", () => {
  it("only contain tasks that exist", () => {
    const ids = new Set<string>(ALL_ENTRIES.map((e) => e.id));
    for (const path of PATHS) {
      for (const id of path.prerequisites) expect(PATHS.some((p) => p.id === id)).toBe(true);
      for (const task of path.modules.flatMap((m) => m.tasks)) {
        if (task.kind === "challenge") expect(getChallenge(task.id), task.id).toBeDefined();
        else if (task.kind === "counterexample") expect(getProblem(task.problem)).toBeDefined();
        else if (task.kind === "manual") expect(getExercise(task.algorithm)).toBeDefined();
        else if (task.kind !== "benchmark") expect(ids.has(task.algorithm)).toBe(true);
      }
    }
  });
  it("measure progress by what has been done", () => {
    const [first] = PATHS;
    if (!first) throw new Error("There are no paths.");
    expect(pathProgress(first, nothing)).toMatchObject({ done: 0, next: 0 });
    expect(suggestPath(nothing)).toBe(first);
    const all: Done = {
      ...nothing,
      executed: new Set(ALL_ENTRIES.map((e) => e.id)),
      benchmarks: 1,
    };
    expect(isTaskDone({ kind: "watch", algorithm: "bfs" }, all)).toBe(true);
    expect(isTaskDone({ kind: "predict", algorithm: "bfs" }, all)).toBe(false);
  });
});

describe("search", () => {
  const index = buildSearchIndex();
  it.each([
    ["MST", /Prim|Kruskal|Borůvka/],
    ["lcs", /Longest Common Subsequence/],
    ["dijkstra", /Dijkstra/],
    ["kmp", /Knuth/],
  ])("finds %s", (query, name) => {
    expect(searchItems(index, query)[0]?.label).toMatch(name);
  });
  it("finds nothing for nothing", () => {
    expect(searchItems(index, " ")).toEqual([]);
    expect(searchItems(index, "qwertz")).toEqual([]);
  });
});

describe("settings", () => {
  it("repairs every value on its own", () => {
    expect(readSettings("{broken")).toEqual(DEFAULT_SETTINGS);
    expect(readSettings("[1]", "light").theme).toBe("light");
    expect(readSettings('{"speed":3,"theme":"light","autosave":"yes"}')).toEqual({
      ...DEFAULT_SETTINGS,
      theme: "light",
    });
  });
  it("look the same before and after React has started", () => {
    const run = (action: () => void, scope: object) => {
      const dataset: Record<string, string> = {};
      let isDark: boolean | undefined;
      const document = {
        documentElement: {
          dataset,
          classList: { toggle: (_: string, value: boolean) => (isDark = value) },
        },
      };
      Object.assign(scope, { document });
      action();
      return { ...dataset, isDark };
    };
    for (const prefersLight of [true, false])
      for (const change of [
        {},
        { theme: "light" },
        { theme: "system" },
        { palette: "distinct", textSize: "larger", motion: "reduced", graphNotes: false },
      ] as const) {
        const settings = { ...DEFAULT_SETTINGS, ...change };
        const matchMedia = () => ({ matches: prefersLight });
        const localStorage = { getItem: () => JSON.stringify(change) };
        const scope = { matchMedia, localStorage };
        const early = run(() => void runInNewContext(APPEARANCE_SCRIPT, scope), scope);
        const globals: Record<string, unknown> = { matchMedia };
        const late = run(() => {
          for (const [name, value] of Object.entries(globals)) vi.stubGlobal(name, value);
          applySettings(settings);
          vi.unstubAllGlobals();
        }, globals);
        expect(early).toEqual(late);
      }
  });
});

describe("reference code", () => {
  it("is colored without changing a character", () => {
    const languages: Record<string, CodeLanguage> = {
      java: "java",
      py: "python",
      cpp: "cpp",
      ts: "typescript",
    };
    const files = readdirSync("src/content/code").filter((f) => f.includes("."));
    expect(files.length).toBeGreaterThanOrEqual(ALL_ENTRIES.length * 4);
    for (const file of files) {
      const language = languages[file.split(".").at(-1) ?? ""];
      if (!language) continue;
      const code = readFileSync(`src/content/code/${file}`, "utf8");
      const text = highlight(code, language).map((line) => line.map((t) => t.text).join(""));
      expect(text.join("\n")).toBe(code);
    }
    const [[comment, , keyword] = []] = highlight("/* a */ class A", "java");
    expect([comment?.kind, keyword?.kind]).toEqual(["comment", "keyword"]);
  });
});

describe("explanations and exports", () => {
  it("say what a step has changed", async () => {
    const algorithm = await loadAlgorithm("insertion-sort");
    const { history } = execute(algorithm, defaultValues(algorithm));
    const details = explainStep(algorithm, history, 4);
    expect(details?.lines.length).toBeGreaterThan(0);
    expect(details?.next).toBe(history.summaries[5]?.op);
    for (const c of details?.changes ?? []) expect(c.before).not.toBe(c.after);
    expect(explainStep(algorithm, history, 0)?.changes).toEqual([]);
    expect(explainStep(algorithm, history, 9999)).toBeNull();
  });
  it.each(ALL_ENTRIES.map((e) => e.id))("%s can be drawn and written down", async (id) => {
    const algorithm = await loadAlgorithm(id);
    const values = defaultValues(algorithm);
    const { history } = execute(algorithm, values);
    const graph = Object.values(values).find(
      (v): v is GraphInput => typeof v === "object" && "graph" in v,
    );
    const context = graph
      ? { input: graph, showWeights: true, showSource: true, showTarget: true }
      : null;
    const middle = history.at(Math.floor(history.length / 2));
    for (const theme of ["light", "dark"] as const) {
      const picture = renderPicture(middle?.views ?? [], context, {
        theme,
        title: "<script>&",
      });
      expect(picture.width * picture.height).toBeGreaterThan(0);
      expect(picture.svg).not.toMatch(/NaN|undefined|<script/);
    }
    const rows = stepsToCsv(history).trim().split(/\r?\n/);
    expect(rows.length).toBeGreaterThanOrEqual(history.length + 1);
  });
  it("escapes everything in a report", async () => {
    const algorithm = await loadAlgorithm("bubble-sort");
    const evil = '"><img src=x onerror=alert(1)>';
    const html = renderReport({
      title: evil,
      date: evil,
      input: [[evil, evil]],
      complexity: { time: "O(n²)", space: "O(1)" },
      pseudocode: [evil],
      picture: null,
      pictureCaption: evil,
      history: execute(algorithm, defaultValues(algorithm)).history,
      notes: [{ label: evil, text: evil }],
    });
    expect(html).not.toContain("<img");
    expect(html).not.toContain("<script");
  });
  it("uses the colors of the page", () => {
    const css = readFileSync("src/app/globals.css", "utf8");
    const [light = "", dark = ""] = css.split(/\n\.dark \{/);
    for (const [theme, text] of [
      ["light", light],
      ["dark", dark],
    ] as const)
      for (const name of ["bg", "surface", "line", "fg", "muted", "primary"] as const)
        expect(text, `${theme} ${name}`).toContain(`--${name}: ${PALETTES[theme][name]};`);
    expect(toneColors("g7", "dark").stroke).toBeTruthy();
  });
});

describe("headers and statistics", () => {
  it("only let embeds be framed", () => {
    const [site, embed] = securityHeaders(false);
    const policy = (r: typeof site) =>
      r?.headers.find((h) => h.key === "Content-Security-Policy")?.value;
    expect(policy(site)).toContain("frame-ancestors 'none'");
    expect(policy(embed)).toContain("frame-ancestors *");
    expect(policy(site)).not.toContain("unsafe-eval");
  });
  it("never report what is behind the path", () => {
    const event = { type: "pageview", url: "https://a.org/playground?algorithm=bfs#session=abc" };
    expect(withoutDetails(event as never).url).toBe("https://a.org/playground");
  });
});
