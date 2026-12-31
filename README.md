# AlgoScope

**Build. Visualize. Compare. Understand.**

AlgoScope is an interactive algorithm visualizer. Draw a graph, run breadth-first or depth-first
search on it, and step forward and backward through every operation while the queue or call stack,
pseudocode and explanation stay in sync.

Developed by Rachit Kuklani, Computer Science student and Algorithms Teaching Assistant at the
University at Buffalo.

## Features

- **Graph editor:** add, drag, connect and delete vertices, choose the start vertex, switch between
  directed and undirected edges, or generate a random graph.
- **Playback:** play, pause, step in both directions, scrub the timeline, and choose from five speeds.
- **Live state:** queue or call stack, traversal order, visited vertices, variables, BFS distances
  and tree edges.
- **Synchronized pseudocode** with a plain-language explanation of each step.
- **Algorithms page** covering how BFS and DFS work, what they cost and when to use each.
- **Dark and light themes**, responsive layouts, keyboard control and reduced-motion support.

### Keyboard shortcuts

| Key                | Action                                              |
| ------------------ | --------------------------------------------------- |
| Space              | Play or pause                                       |
| Left / Right       | Previous or next step                               |
| Home / End         | First or last step                                  |
| Tab, then Enter    | Focus a vertex or edge, then apply the current mode |
| Arrows on a vertex | Move it (Select mode)                               |
| Delete             | Remove the focused vertex or edge                   |
| Enter on canvas    | Add a vertex (Add vertex mode)                      |
| Escape             | Cancel an unfinished edge or selection              |

## Technology

Next.js (App Router), React, TypeScript in strict mode, Tailwind CSS, Zustand, D3 (zoom, selection
and force layout), Motion, Lucide, Vitest, ESLint and Prettier.

## Getting started

Requires Node.js 22 or later.

```bash
git clone https://github.com/Kuklani7/Algorithm-Visualizer.git
cd Algorithm-Visualizer
npm install
npm run dev
```

Open <http://localhost:3000>.

## Commands

| Command              | Purpose                          |
| -------------------- | -------------------------------- |
| `npm run dev`        | Start the development server     |
| `npm run build`      | Create a production build        |
| `npm start`          | Serve the production build       |
| `npm test`           | Run the unit tests once          |
| `npm run test:watch` | Run the unit tests in watch mode |
| `npm run typecheck`  | Check types                      |
| `npm run lint`       | Run ESLint                       |
| `npm run format`     | Format with Prettier             |

## Architecture

```text
src/
  algorithms/   Pure algorithm implementations and their registry
  engine/       Trace recorder, execution history and playback transitions
  store/        Zustand store: graph, execution and editor state
  hooks/        Playback timer, keyboard shortcuts, zoom and pan
  components/   UI, grouped by responsibility
  data/         Example graph, educational content and site details
  types/        Shared types
  utils/        Graph operations, queue, random graphs
  app/          Routes
tests/          Unit tests
```

An algorithm takes a graph and returns an `ExecutionHistory` of immutable steps. Each step holds
everything needed to draw that moment, so moving backward is a lookup rather than an undo. The
renderer only knows about steps, not about BFS or DFS. See [CLAUDE.md](CLAUDE.md) for conventions
and [ROADMAP.md](ROADMAP.md) for what comes next.

## Deploying to Vercel

1. Push the repository to GitHub.
2. In Vercel, choose **Add New > Project** and import the repository.
3. Keep the detected Next.js settings and deploy. No environment variables are needed.

The build downloads IBM Plex from Google Fonts and self-hosts it, so building needs network access.
