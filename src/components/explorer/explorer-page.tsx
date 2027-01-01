import { SiteShell } from "@/components/layout/site-shell";
import type { Category } from "@/types/algorithm";
import { Explorer } from "./explorer";

export function ExplorerPage({ category = null }: { category?: Category | null }) {
  return (
    <SiteShell>
      <Explorer initialCategory={category} />
    </SiteShell>
  );
}
