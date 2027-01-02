import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ALL_ENTRIES, getEntry, isAlgorithmId } from "@/algorithms/catalog";
import { EmbedView } from "@/components/embed/embed-view";

export const dynamicParams = false;
export const generateStaticParams = () => ALL_ENTRIES.map(({ id }) => ({ algorithm: id }));

export async function generateMetadata({
  params,
}: PageProps<"/embed/[algorithm]">): Promise<Metadata> {
  const { algorithm } = await params;
  if (!isAlgorithmId(algorithm)) return {};
  return { title: getEntry(algorithm).name, robots: { index: false } };
}

/** The only pages that other websites may show in a frame. See `next.config.ts`. */
export default async function Page({ params }: PageProps<"/embed/[algorithm]">) {
  const { algorithm } = await params;
  if (!isAlgorithmId(algorithm)) notFound();
  return <EmbedView algorithm={algorithm} />;
}
