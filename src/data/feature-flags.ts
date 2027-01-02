/**
 * Optional parts. All of them are off until their environment variables are set. Values that
 * start with NEXT_PUBLIC_ are visible to everyone, so no secret may use that prefix.
 */
export const SUPABASE = {
  url: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  anonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
} as const;

export const FEATURE_FLAGS = {
  /** Accounts, synchronization and classrooms across devices. */
  cloud: SUPABASE.url !== "" && SUPABASE.anonKey !== "",
  analytics: process.env.NEXT_PUBLIC_ANALYTICS === "vercel",
  /** Only says that the button is shown. The server decides on its own whether it answers. */
  tutor: process.env.NEXT_PUBLIC_AI_TUTOR === "on",
} as const;
