import type { Metadata } from "next";
import { seo } from "@/data/seo";
import { notFound } from "next/navigation";
import { SiteShell } from "@/components/layout/site-shell";
import { PathView } from "@/components/learn/learning-paths";
import { PROBLEMS } from "@/counterexamples/problems";
import { CHALLENGES } from "@/learning/challenges";
import { getPath, PATHS } from "@/learning/paths";

export const dynamicParams = false;
export const generateStaticParams = () => PATHS.map(({ id }) => ({ path: id }));

export async function generateMetadata({ params }: PageProps<"/learn/[path]">): Promise<Metadata> {
  const path = getPath((await params).path);
  return path
    ? {
        title: `${path.title}, learning path`,
        description: path.description,
        ...seo(`/learn/${path.id}`),
      }
    : {};
}

export default async function Page({ params }: PageProps<"/learn/[path]">) {
  const path = getPath((await params).path);
  if (!path) notFound();
  const names = {
    challenges: Object.fromEntries(CHALLENGES.map((c) => [c.id, c.title])),
    problems: Object.fromEntries(PROBLEMS.map((p) => [p.id, p.title])),
  };
  return (
    <SiteShell>
      <PathView id={path.id} names={names} />
    </SiteShell>
  );
}
