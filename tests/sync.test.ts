import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import * as database from "@/storage/database";
import { createWorkspace, type SavedWorkspace } from "@/storage/workspaces";
import { resolveConflict, synchronize, type RemoteStore } from "@/sync/engine";
import { keyOf, planSync, versionOf, type SyncRecord } from "@/sync/plan";

const rec = (id: string, version: string): SyncRecord => ({
  collection: "workspaces",
  id,
  version,
  data: { id, updatedAt: version },
});
const ids = (records: readonly SyncRecord[]) => records.map((r) => r.id);

describe("planSync", () => {
  it("separates new, changed, deleted and conflicting records", () => {
    const plan = planSync(
      [
        rec("new-here", "1"),
        rec("same", "1"),
        rec("mine", "2"),
        rec("theirs", "1"),
        rec("both", "2"),
        rec("gone-there", "1"),
      ],
      [
        rec("new-there", "1"),
        rec("same", "1"),
        rec("mine", "1"),
        rec("theirs", "2"),
        rec("both", "3"),
        rec("gone-here", "1"),
      ],
      new Map(
        ["same", "mine", "theirs", "both", "gone-here", "gone-there"].map((id) => [
          `workspaces:${id}`,
          "1",
        ]),
      ),
    );
    expect(ids(plan.upload)).toEqual(["new-here", "mine"]);
    expect(ids(plan.download)).toEqual(["theirs", "new-there"]);
    expect(ids(plan.removeRemote)).toEqual(["gone-here"]);
    expect(ids(plan.removeLocal)).toEqual(["gone-there"]);
    expect(plan.conflicts.map((c) => c.key)).toEqual(["workspaces:both"]);
  });
  it("does not delete what the other side has changed", () => {
    const plan = planSync([], [rec("a", "2")], new Map([["workspaces:a", "1"]]));
    expect(plan.removeRemote).toEqual([]);
    expect(plan.conflicts).toHaveLength(1);
  });
  it("notices a renamed experiment", () => {
    expect(versionOf({ createdAt: "t", name: "a" })).not.toBe(
      versionOf({ createdAt: "t", name: "b" }),
    );
  });
});

/** An account that several devices share. */
function createAccount() {
  const rows = new Map<string, SyncRecord>();
  const store: RemoteStore = {
    list: () => Promise.resolve([...rows.values()]),
    upsert: (records) => Promise.resolve(records.forEach((r) => rows.set(keyOf(r), r))),
    remove: (records) => Promise.resolve(records.forEach((r) => rows.delete(keyOf(r)))),
  };
  return { rows, store };
}
const workspace = (name: string): SavedWorkspace =>
  createWorkspace(name, { v: 1, kind: "playground", algorithm: "bfs", values: {}, step: 0 });
const change = (w: SavedWorkspace, name: string, at: string) => ({ ...w, name, updatedAt: at });
const local = async () =>
  ((await database.readAll("workspaces")) as SavedWorkspace[]).map((w) => w.name).sort();

describe("synchronize", () => {
  beforeEach(async () => {
    for (const s of database.STORES) await database.clear(s);
  });
  it("moves local data into the account and back to a new device", async () => {
    const { rows, store } = createAccount();
    await database.write("workspaces", workspace("first"));
    expect(await synchronize(store)).toMatchObject({ uploaded: 1, downloaded: 0 });
    expect(await synchronize(store)).toMatchObject({ uploaded: 0, downloaded: 0, deleted: 0 });
    for (const s of database.STORES) await database.clear(s);
    expect(await synchronize(store)).toMatchObject({ uploaded: 0, downloaded: 1 });
    expect(await local()).toEqual(["first"]);
    expect(rows.size).toBe(1);
  });
  it("passes on a deletion", async () => {
    const { rows, store } = createAccount();
    const w = workspace("gone");
    await database.write("workspaces", w);
    await synchronize(store);
    await database.remove("workspaces", w.id);
    expect(await synchronize(store)).toMatchObject({ deleted: 1 });
    expect(rows.size).toBe(0);
  });
  it.each([
    ["local", ["mine"], "mine"],
    ["remote", ["theirs"], "theirs"],
    ["both", ["mine", "theirs"], "theirs"],
  ] as const)("asks about a conflict and keeps %s", async (choice, here, there) => {
    const { rows, store } = createAccount();
    const w = workspace("start");
    await database.write("workspaces", w);
    await synchronize(store);
    await database.write("workspaces", change(w, "mine", "2030-01-01T00:00:00.000Z"));
    const theirs = change(w, "theirs", "2030-01-02T00:00:00.000Z");
    rows.set(`workspaces:${w.id}`, {
      collection: "workspaces",
      id: w.id,
      version: theirs.updatedAt,
      data: theirs,
    });
    const { conflicts } = await synchronize(store);
    const [conflict] = conflicts;
    if (!conflict) throw new Error("Expected a conflict");
    expect(await local()).toEqual(["mine"]);
    await resolveConflict(store, conflict, choice);
    expect(await local()).toEqual(here);
    expect((rows.get(conflict.key)?.data as SavedWorkspace).name).toBe(there);
    expect((await synchronize(store)).conflicts).toEqual([]);
  });
  it("leaves damaged records of the account alone", async () => {
    const { rows, store } = createAccount();
    rows.set("notes:x", { collection: "notes", id: "x", version: "1", data: { id: "x", text: 5 } });
    expect(await synchronize(store)).toMatchObject({ skipped: 1, downloaded: 0 });
    expect(rows.size).toBe(1);
    expect(await database.readAll("notes")).toEqual([]);
  });
});
