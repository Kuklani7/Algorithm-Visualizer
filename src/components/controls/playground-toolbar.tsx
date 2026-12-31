"use client";

import { Eraser, Shuffle, Undo2, type LucideIcon } from "lucide-react";
import { ALGORITHM_LIST } from "@/algorithms";
import { NavLinks } from "@/components/layout/nav-links";
import { GitHubLink } from "@/components/ui/github-link";
import { Logo } from "@/components/ui/logo";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { usePlaygroundStore } from "@/store/playground-store";
import type { AlgorithmId } from "@/types/algorithm";

const ALGORITHM_OPTIONS = ALGORITHM_LIST.map(({ id, shortName, name }) => ({
  value: id,
  label: shortName,
  title: name,
}));
const DIRECTION_OPTIONS = [
  { value: "undirected", label: "Undirected" },
  { value: "directed", label: "Directed" },
] as const;

export function PlaygroundToolbar() {
  const algorithmId = usePlaygroundStore((s) => s.algorithmId);
  const directed = usePlaygroundStore((s) => s.graph.directed);
  const isEmpty = usePlaygroundStore((s) => s.graph.vertices.length === 0);
  const { setAlgorithm, setDirected, randomize, resetGraph, clearGraph } =
    usePlaygroundStore.getState();

  const chooseAlgorithm = (id: AlgorithmId) => {
    setAlgorithm(id);
    // Keeps the address shareable and correct after a reload, without a navigation.
    window.history.replaceState(null, "", `/playground?algorithm=${id}`);
  };

  return (
    <header className="relative z-30 flex flex-wrap items-center gap-x-2 gap-y-2 border-b bg-surface px-3 py-2 sm:gap-x-4">
      <Logo compact />
      <NavLinks />
      <div className="ml-auto flex items-center xl:order-last xl:ml-0">
        <GitHubLink />
        <ThemeToggle />
      </div>
      <div className="flex w-full flex-wrap items-center gap-x-3 gap-y-2 xl:ml-auto xl:w-auto">
        <SegmentedControl
          label="Algorithm"
          value={algorithmId}
          options={ALGORITHM_OPTIONS}
          onChange={chooseAlgorithm}
        />
        <SegmentedControl
          label="Edge direction"
          value={directed ? "directed" : "undirected"}
          options={DIRECTION_OPTIONS}
          onChange={(value) => setDirected(value === "directed")}
        />
        <div role="group" aria-label="Graph" className="flex">
          <ToolbarButton
            icon={Shuffle}
            label="Random"
            title="Generate a random graph"
            onClick={randomize}
          />
          <ToolbarButton
            icon={Undo2}
            label="Reset"
            title="Reset to the example graph"
            onClick={resetGraph}
          />
          <ToolbarButton
            icon={Eraser}
            label="Clear"
            title="Remove every vertex and edge"
            onClick={clearGraph}
            disabled={isEmpty}
          />
        </div>
      </div>
    </header>
  );
}

interface ToolbarButtonProps {
  icon: LucideIcon;
  label: string;
  title: string;
  onClick: () => void;
  disabled?: boolean;
}

function ToolbarButton({ icon: Icon, label, title, onClick, disabled }: ToolbarButtonProps) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      disabled={disabled}
      className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium text-muted transition-colors hover:bg-raised hover:text-fg disabled:pointer-events-none disabled:opacity-40"
    >
      <Icon className="size-4" aria-hidden="true" />
      {label}
    </button>
  );
}
