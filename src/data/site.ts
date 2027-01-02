export const SITE = {
  name: "AlgoScope",
  tagline: "Build. Visualize. Compare. Understand.",
  description:
    "Run algorithms and data structures on your own input, and step forward and backward through every operation.",
  author: "Rachit Kuklani",
  repository: "https://github.com/Kuklani7/Algorithm-Visualizer",
} as const;

export interface NavLink {
  readonly href: string;
  readonly label: string;
  /** Shown in the Learn menu. */
  readonly description?: string;
}
export const LEARN_LINKS: readonly NavLink[] = [
  {
    href: "/practice",
    label: "Practice",
    description: "Predict the next step, or run an algorithm by hand.",
  },
  {
    href: "/challenges",
    label: "Challenges",
    description: "Problems with generated data, hints and explanations.",
  },
  {
    href: "/counterexamples",
    label: "Counterexamples",
    description: "Find inputs on which a plausible strategy fails.",
  },
  {
    href: "/recommend",
    label: "Algorithm recommendation",
    description: "Answer a few questions and get a suitable algorithm.",
  },
  {
    href: "/correctness",
    label: "Correctness explanations",
    description: "Proofs, checked on every step of a real run.",
  },
];
/** In this order, with the Learn menu before the last one. */
export const NAV_LINKS: readonly NavLink[] = [
  { href: "/", label: "Home" },
  { href: "/algorithms", label: "Algorithms" },
  { href: "/playground", label: "Playground" },
  { href: "/compare", label: "Compare" },
  { href: "/benchmark", label: "Benchmark" },
  { href: "/dashboard", label: "Dashboard" },
];
