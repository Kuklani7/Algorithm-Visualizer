"use client";

import dynamic from "next/dynamic";

/** Supabase is only downloaded on this page. */
export const AccountEntry = dynamic(() => import("./account-page").then((m) => m.AccountPage), {
  ssr: false,
});
