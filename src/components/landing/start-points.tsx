import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PATHS } from "@/learning/paths";

const STARTS = [
  {
    href: "/playground?algorithm=bfs&tour=start",
    title: "I am new here",
    text: "A tour of the playground in five short steps.",
  },
  {
    href: "/compare?preset=merge-quick",
    title: "I want to compare two sorts",
    text: "Merge sort and quick sort on the same values.",
  },
  {
    href: "/learn",
    title: "I am studying for a course",
    text: `${PATHS.length} learning paths with exercises and your progress.`,
  },
  {
    href: "/instructor",
    title: "I teach",
    text: "Build an exercise and share it with a link.",
  },
] as const;

export function StartPoints() {
  return (
    <nav aria-label="Where to start" className="border-y">
      <ul className="grid sm:grid-cols-2 lg:grid-cols-4 lg:divide-x">
        {STARTS.map(({ href, title, text }) => (
          <li key={href} className="relative py-4 hover:bg-surface max-sm:border-b sm:px-4">
            <Link href={href} className="font-semibold after:absolute after:inset-0">
              {title}
              <ArrowRight className="ml-1.5 inline size-4 text-primary" aria-hidden="true" />
            </Link>
            <p className="mt-0.5 text-sm leading-relaxed text-muted">{text}</p>
          </li>
        ))}
      </ul>
    </nav>
  );
}
