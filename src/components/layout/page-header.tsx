import type { ReactNode } from "react";

export function PageHeader({ title, children }: { title: string; children: ReactNode }) {
  return (
    <header className="pt-10 pb-6">
      <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
      <div className="mt-2 max-w-[75ch] leading-relaxed text-muted">{children}</div>
    </header>
  );
}
