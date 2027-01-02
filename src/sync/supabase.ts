/** The only file that talks to Supabase. It is loaded when the site is set up for it. */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { SUPABASE } from "@/data/feature-flags";
import type { RemoteStore } from "./engine";
import { COLLECTIONS, type SyncRecord } from "./plan";

const PAGE = 500;
const rowSchema = z.object({
  collection: z.enum(COLLECTIONS),
  id: z.string(),
  version: z.string(),
  data: z.unknown(),
});

let client: SupabaseClient | null = null;
export const getSupabase = (): SupabaseClient =>
  (client ??= createClient(SUPABASE.url, SUPABASE.anonKey));

const check = (error: { message: string } | null) => {
  if (error) throw new Error(`The account could not be reached: ${error.message}`);
};

export function createRemoteStore(db: SupabaseClient): RemoteStore {
  return {
    async list() {
      const records: SyncRecord[] = [];
      for (let from = 0; ; from += PAGE) {
        const { data, error } = await db
          .from("records")
          .select("collection, id, version, data")
          .order("collection")
          .order("id")
          .range(from, from + PAGE - 1);
        check(error);
        const rows: unknown[] = data ?? [];
        for (const row of rows) {
          const parsed = rowSchema.safeParse(row);
          if (parsed.success) records.push({ ...parsed.data, data: parsed.data.data });
        }
        if (rows.length < PAGE) return records;
      }
    },
    async upsert(records) {
      for (let i = 0; i < records.length; i += PAGE) {
        const rows = records
          .slice(i, i + PAGE)
          .map(({ collection, id, version, data }) => ({ collection, id, version, data }));
        check(
          (await db.from("records").upsert(rows, { onConflict: "user_id,collection,id" })).error,
        );
      }
    },
    async remove(records) {
      for (const collection of COLLECTIONS) {
        const ids = records.filter((r) => r.collection === collection).map((r) => r.id);
        for (let i = 0; i < ids.length; i += 100)
          check(
            (
              await db
                .from("records")
                .delete()
                .eq("collection", collection)
                .in("id", ids.slice(i, i + 100))
            ).error,
          );
      }
    },
  };
}
