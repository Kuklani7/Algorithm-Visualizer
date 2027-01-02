"use client";

import { Analytics, type BeforeSendEvent } from "@vercel/analytics/next";

/** Keeps the path only: search parameters and fragments can contain someone's input. */
export function withoutDetails(event: BeforeSendEvent): BeforeSendEvent {
  const url = new URL(event.url);
  return { ...event, url: url.origin + url.pathname };
}
export const PageViews = () => <Analytics beforeSend={withoutDetails} />;
