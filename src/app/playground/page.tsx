import type { Metadata } from "next";
import { isAlgorithmId } from "@/algorithms";
import { PlaygroundWorkspace } from "@/components/layout/playground-workspace";

export const metadata: Metadata = {
  title: "Playground",
  description: "Build a graph and step through BFS or DFS one operation at a time.",
};

export default async function PlaygroundPage({ searchParams }: PageProps<"/playground">) {
  const { algorithm } = await searchParams;
  return <PlaygroundWorkspace requestedAlgorithm={isAlgorithmId(algorithm) ? algorithm : null} />;
}
