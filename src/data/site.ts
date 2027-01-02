import { FEATURE_FLAGS } from "./feature-flags";

export const SITE = {
  name: "AlgoScope",
  tagline: "Build. Visualize. Compare. Understand.",
  description:
    "Run algorithms and data structures on your own input, and step forward and backward through every operation.",
  author: "Rachit Kuklani",
  repository: "https://github.com/Kuklani7/Algorithm-Visualizer",
  portfolio: "https://rachit-kuklani-portfolio.vercel.app",
} as const;

export interface NavLink {
  readonly href: string;
  readonly label: string;
  /** Shown in menus. */
  readonly description?: string;
}
export const LEARN_LINKS: readonly NavLink[] = [
  {
    href: "/learn",
    label: "Learning paths",
    description: "Topics in a sensible order, with exercises and your progress.",
  },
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
    href: "/complexity",
    label: "Complexity reference",
    description: "Running times and space of every algorithm, and where they come from.",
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
export const WORKSPACE_LINKS: readonly NavLink[] = [
  {
    href: "/workspaces",
    label: "Saved workspaces",
    description: "Inputs, comparisons and benchmarks you have saved.",
  },
  { href: "/notes", label: "Notes", description: "Your notes and bookmarked steps." },
  {
    href: "/algorithms?show=favorites",
    label: "Favorites",
    description: "Algorithms you have marked.",
  },
  {
    href: "/benchmark#history",
    label: "Experiment history",
    description: "Benchmarks that ran in this browser.",
  },
  {
    href: "/instructor",
    label: "Instructor tools",
    description: "Build exercises and share them with a link.",
  },
  { href: "/classroom", label: "Classroom", description: "Lead an execution and collect answers." },
  { href: "/settings", label: "Settings", description: "Theme, text size, language and storage." },
  ...(FEATURE_FLAGS.cloud
    ? [
        {
          href: "/account",
          label: "Account",
          description: "Keep your data in step on several devices.",
        },
      ]
    : []),
];

export const PAGE_LINKS: readonly NavLink[] = [
  { href: "/", label: "Home" },
  { href: "/algorithms", label: "Algorithms" },
  { href: "/playground", label: "Playground" },
  { href: "/compare", label: "Compare" },
  { href: "/benchmark", label: "Benchmark" },
];
export const DASHBOARD_LINK: NavLink = { href: "/dashboard", label: "Dashboard" };
export const MENUS = [
  { id: "learn", label: "Learn", links: LEARN_LINKS },
  { id: "workspace", label: "Workspace", links: WORKSPACE_LINKS },
] as const;

export const DOCUMENTATION_URL = `${SITE.repository}/tree/main/docs`;
export const FOOTER_LINKS: readonly NavLink[] = [
  { href: "/about", label: "About" },
  { href: "/privacy", label: "Privacy" },
  { href: "/settings", label: "Settings" },
];
