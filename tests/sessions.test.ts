import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import { ALL_ENTRIES } from "@/algorithms/catalog";
import { loadAlgorithm } from "@/algorithms/loaders";
import { defaultConfig } from "@/benchmark/config";
import { defaultValues, execute } from "@/engine/execute";
import { newExercise } from "@/exercises/defaults";
import {
  decodeSession,
  encodeSession,
  MAX_LINK_LENGTH,
  sessionFromFile,
  sessionInHash,
  sessionLink,
  sessionToFile,
} from "@/session/codec";
import { parseSession, type PlaygroundSession, type Session } from "@/session/schema";
import { parseValues } from "@/session/values";
import * as database from "@/storage/database";
import { clearLocalData, readStorageUse } from "@/storage/local-data";
import { findNotes, notes, type Note } from "@/storage/notes";
import {
  createWorkspace,
  exportWorkspaces,
  findWorkspaces,
  importWorkspaces,
  readRecovery,
  readTags,
  saveRecovery,
  workspaces,
} from "@/storage/workspaces";

const bfs: PlaygroundSession = { v: 1, kind: "playground", algorithm: "bfs", values: {}, step: 3 };
const others: Session[] = [
  { v: 1, kind: "comparison", group: "sorting", lanes: ["merge-sort"], values: { a: [1, 2] } },
  { v: 1, kind: "counterexample", problem: "coins", strategy: "largest", values: { amount: 6 } },
  { v: 1, kind: "benchmark", config: defaultConfig() },
  { v: 1, kind: "exercise", exercise: newExercise() },
];

describe("sessions", () => {
  it.each(ALL_ENTRIES.map((e) => e.id))("%s runs the same after a round trip", async (id) => {
    const algorithm = await loadAlgorithm(id);
    const values = defaultValues(algorithm);
    const session: Session = { v: 1, kind: "playground", algorithm: id, values, step: 2 };
    const text = await encodeSession(session);
    expect(text).toMatch(/^[\w-]+$/);
    expect(text.length).toBeLessThan(MAX_LINK_LENGTH);
    const opened = await decodeSession(text);
    if (opened.kind !== "playground") throw new Error("Wrong kind.");
    const again = parseValues(algorithm.fields, opened.values);
    expect(execute(algorithm, again).history.summaries).toEqual(
      execute(algorithm, values).history.summaries,
    );
  });
  it.each(others)("$kind survives links and files", async (session) => {
    const link = new URL(await sessionLink(session, "https://example.org"));
    expect(link.search).toBe("");
    expect(await decodeSession(sessionInHash(link.hash) ?? "")).toEqual(session);
    expect(sessionFromFile(sessionToFile(session))).toEqual(session);
  });
  it("refuses damaged, foreign and newer data with a reason", async () => {
    await expect(decodeSession("%%%")).rejects.toThrow("damaged or incomplete");
    await expect(decodeSession((await encodeSession(bfs)).slice(0, 12))).rejects.toThrow();
    expect(() => parseSession({ hello: 1 })).toThrow("not an AlgoScope session");
    expect(() => parseSession({ ...bfs, v: 2 })).toThrow("newer version");
    expect(() => parseSession({ ...bfs, algorithm: "constructor" })).toThrow("does not exist");
    expect(() => parseSession({ ...bfs, step: -1 })).toThrow('"step"');
  });
  it("does not unpack a small link into huge data", async () => {
    const bomb = await encodeSession({ ...bfs, values: { x: "a".repeat(190_000) } });
    expect(bomb.length).toBeLessThan(1000);
    const stream = new Blob(["a".repeat(5_000_000)])
      .stream()
      .pipeThrough(new CompressionStream("deflate-raw"));
    const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
    const text = Buffer.from(bytes).toString("base64url");
    await expect(decodeSession(text)).rejects.toThrow("too large");
  });
  it("checks every value against the field it is for", async () => {
    const { fields } = await loadAlgorithm("merge-sort");
    const [key = ""] = Object.keys(fields);
    for (const bad of ["text", [1, "2"], [1.5], Array(5000).fill(1), null, { length: 1 }])
      expect(() => parseValues(fields, { [key]: bad })).toThrow();
    expect(parseValues(fields, { unknown: 1 })).toEqual(
      defaultValues(await loadAlgorithm("merge-sort")),
    );
    const stack = await loadAlgorithm("stack");
    const [log = ""] = Object.entries(stack.fields).find(([, f]) => f.type === "operations") ?? [];
    expect(() => parseValues(stack.fields, { [log]: [{ op: "drop table", args: [] }] })).toThrow(
      "does not exist",
    );
  });
});

describe("saved workspaces", () => {
  beforeEach(async () => {
    await clearLocalData();
    await workspaces.load();
    await notes.load();
  });
  it("are written, found again, changed and removed", async () => {
    const saved = { ...createWorkspace("  Exam  ", bfs), tags: readTags("a, b,a,, c") };
    expect(saved).toMatchObject({ name: "Exam", tags: ["a", "b", "c"] });
    expect(await workspaces.put(saved)).toBe(true);
    await workspaces.load();
    expect(workspaces.get().items).toEqual([saved]);
    await workspaces.put({ ...saved, name: "Renamed" });
    expect(workspaces.get().items.map((w) => w.name)).toEqual(["Renamed"]);
    await workspaces.remove(saved.id);
    await workspaces.load();
    expect(workspaces.get().items).toEqual([]);
  });
  it("search, order and filter", () => {
    const list = [
      { ...createWorkspace("Zebra", bfs), updatedAt: "2026-02-01T00:00:00.000Z", isFavorite: true },
      { ...createWorkspace("Ant", bfs), updatedAt: "2026-01-01T00:00:00.000Z", tags: ["exam"] },
    ];
    const find = (query: string, order: "name" | "modified" = "modified", onlyFavorites = false) =>
      findWorkspaces(list, { query, order, onlyFavorites }).map((w) => w.name);
    expect(find("")).toEqual(["Zebra", "Ant"]);
    expect(find("", "name")).toEqual(["Ant", "Zebra"]);
    expect(find("bfs EXAM")).toEqual(["Ant"]);
    expect(find("", "name", true)).toEqual(["Zebra"]);
  });
  it("move between browsers as a file, with new ids", () => {
    const saved = createWorkspace("One", bfs);
    const [copy] = importWorkspaces(exportWorkspaces([saved]));
    expect(copy).toEqual({ ...saved, id: copy?.id });
    expect(copy?.id).not.toBe(saved.id);
    expect(() => importWorkspaces("{")).toThrow("not valid JSON");
    expect(() => importWorkspaces("{}")).toThrow("not an AlgoScope workspace export");
    const broken = JSON.stringify({ format: "algoscope-workspaces", version: 1, workspaces: [{}] });
    expect(() => importWorkspaces(broken)).toThrow("Workspace 1");
  });
  it("keep damaged records without showing them", async () => {
    await database.write("workspaces", { id: "broken" });
    await workspaces.load();
    expect(workspaces.get()).toMatchObject({ items: [], unreadable: ["broken"] });
  });
  it("recover the last session, unless it is damaged", async () => {
    await saveRecovery(bfs);
    expect((await readRecovery())?.session).toEqual(bfs);
    await database.write("recovery", { id: "last", session: 1 } as never);
    expect(await readRecovery()).toBeNull();
  });
  it("are counted and deleted with everything else", async () => {
    await workspaces.put(createWorkspace("One", bfs));
    expect((await readStorageUse()).counts.workspaces).toBe(1);
    await clearLocalData();
    expect((await readStorageUse()).counts.workspaces).toBe(0);
  });
  it("notes are searched by their text", () => {
    const note = { label: "Step 3", text: "Why is B next?", algorithm: "bfs" } as Note;
    expect(findNotes([note], "why b")).toHaveLength(1);
    expect(findNotes([note], "missing")).toHaveLength(0);
  });
});
