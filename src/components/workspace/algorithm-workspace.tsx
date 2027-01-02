"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { getEntry } from "@/algorithms/catalog";
import { attachFile } from "@/store/file-store";
import type { AlgorithmId } from "@/types/algorithm";
import { Workspace } from "./workspace";

/** The workspace inside an algorithm's own page. Suggestions lead to other pages. */
export function AlgorithmWorkspace({ algorithmId }: { algorithmId: AlgorithmId }) {
  const router = useRouter();
  // A saved workspace only stays open in the playground.
  useEffect(() => attachFile(null), []);
  return (
    <Workspace
      algorithmId={algorithmId}
      onOpen={(id) => router.push(getEntry(id).href)}
      className="border-y lg:h-[calc(100dvh-8.5rem)] lg:min-h-150"
    />
  );
}
