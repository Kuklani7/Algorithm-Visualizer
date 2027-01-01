import type { Metadata } from "next";
import { ExplorerPage } from "@/components/explorer/explorer-page";

export const metadata: Metadata = {
  title: "Algorithms",
  description:
    "Search every algorithm and data structure in AlgoScope by category, difficulty and topic.",
};

export default function AlgorithmsPage() {
  return <ExplorerPage />;
}
