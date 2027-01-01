import type { Metadata } from "next";
import { isAlgorithmId } from "@/algorithms/catalog";
import { Playground } from "@/components/workspace/playground";

export const metadata: Metadata = {
  title: "Playground",
  description: "Run any algorithm on your own input and step through it one operation at a time.",
};

export default async function PlaygroundPage({ searchParams }: PageProps<"/playground">) {
  const { algorithm } = await searchParams;
  const requested = isAlgorithmId(algorithm) ? algorithm : null;
  // The key applies links such as /playground?algorithm=dfs even when the page is already open.
  return <Playground key={requested} requested={requested} />;
}
