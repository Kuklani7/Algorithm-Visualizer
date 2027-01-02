import type { Metadata } from "next";
import { seo } from "@/data/seo";
import { ExplorerPage } from "@/components/explorer/explorer-page";

export const metadata: Metadata = {
  title: "Algorithms",
  description:
    "Search every algorithm and data structure in AlgoScope by category, difficulty and topic.",
  ...seo("/algorithms"),
};

export default function AlgorithmsPage() {
  return <ExplorerPage />;
}
