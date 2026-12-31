import { create } from "zustand";
import { ALGORITHMS } from "@/algorithms";
import { DEFAULT_GRAPH, DEFAULT_START } from "@/data/default-graph";
import type { ExecutionHistory } from "@/engine/history";
import * as playback from "@/engine/playback";
import type { PlaybackSpeed, PlaybackState } from "@/engine/playback";
import type { AlgorithmId } from "@/types/algorithm";
import type { EditorMode, Graph, Point, Selection, VertexId } from "@/types/graph";
import * as graphs from "@/utils/graph";
import { createRandomGraph } from "@/utils/random-graph";

interface PlaygroundState {
  graph: Graph;
  startId: VertexId | null;
  algorithmId: AlgorithmId;
  history: ExecutionHistory;
  playback: PlaybackState;
  speed: PlaybackSpeed;
  mode: EditorMode;
  selection: Selection | null;
  /** First endpoint chosen in "add-edge" mode. */
  edgeSource: VertexId | null;
  /** Feedback about an edit that could not be applied. */
  notice: string | null;
  /** Changes whenever the graph is replaced wholesale, so the canvas can refit. */
  layoutVersion: number;
}

interface PlaygroundActions {
  setAlgorithm: (id: AlgorithmId) => void;
  setMode: (mode: EditorMode) => void;
  select: (selection: Selection | null) => void;
  addVertex: (position: Point) => void;
  moveVertex: (id: VertexId, position: Point) => void;
  pickEdgeEndpoint: (id: VertexId) => void;
  cancelEdge: () => void;
  remove: (target: Selection) => void;
  setStart: (id: VertexId) => void;
  setDirected: (directed: boolean) => void;
  randomize: () => void;
  resetGraph: () => void;
  clearGraph: () => void;
  play: () => void;
  pause: () => void;
  restart: () => void;
  seek: (index: number) => void;
  tick: () => void;
  setSpeed: (speed: PlaybackSpeed) => void;
}

export type PlaygroundStore = PlaygroundState & PlaygroundActions;

/**
 * Every change to the algorithm, start vertex or graph structure goes through here, so
 * a stale trace can never be shown and playback is always stopped.
 */
function withExecution(algorithmId: AlgorithmId, graph: Graph, startId: VertexId | null) {
  const validStart = graph.vertices.some((v) => v.id === startId)
    ? startId
    : graphs.firstVertexId(graph);
  return {
    algorithmId,
    graph,
    startId: validStart,
    history: ALGORITHMS[algorithmId].run({ graph, source: validStart }),
    playback: playback.INITIAL_PLAYBACK,
    selection: null,
    edgeSource: null,
    notice: null,
  };
}

export const usePlaygroundStore = create<PlaygroundStore>()((set, get) => {
  const editGraph = (graph: Graph, startId = get().startId) =>
    set(withExecution(get().algorithmId, graph, startId));
  const replaceGraph = (graph: Graph, startId: VertexId | null) => {
    editGraph(graph, startId);
    set((s) => ({ layoutVersion: s.layoutVersion + 1 }));
  };

  return {
    ...withExecution("bfs", DEFAULT_GRAPH, DEFAULT_START),
    speed: 1,
    mode: "select",
    layoutVersion: 0,

    setAlgorithm: (id) => {
      if (id !== get().algorithmId) set(withExecution(id, get().graph, get().startId));
    },

    setMode: (mode) => set({ mode, selection: null, edgeSource: null, notice: null }),
    select: (selection) => set({ selection }),

    addVertex: (position) => {
      const { graph } = get();
      const next = graphs.addVertex(graph, position);
      if (next === graph) {
        set({ notice: `Graphs are limited to ${graphs.MAX_VERTICES} vertices.` });
      } else {
        editGraph(next);
      }
    },

    // Positions are not part of the algorithm's input, so the execution is kept.
    moveVertex: (id, position) => set((s) => ({ graph: graphs.moveVertex(s.graph, id, position) })),

    pickEdgeEndpoint: (id) => {
      const { graph, edgeSource } = get();
      if (edgeSource === null) {
        set({ edgeSource: id, notice: null });
      } else if (edgeSource === id) {
        set({ edgeSource: null, notice: "An edge needs two different vertices." });
      } else if (graphs.findEdge(graph, edgeSource, id)) {
        set({ edgeSource: null, notice: `${edgeSource} and ${id} are already connected.` });
      } else {
        editGraph(graphs.addEdge(graph, edgeSource, id));
      }
    },
    cancelEdge: () => set({ edgeSource: null }),

    remove: ({ kind, id }) =>
      editGraph(
        kind === "vertex"
          ? graphs.removeVertex(get().graph, id)
          : graphs.removeEdge(get().graph, id),
      ),

    setStart: (id) => editGraph(get().graph, id),
    setDirected: (directed) => editGraph(graphs.setDirected(get().graph, directed)),
    randomize: () => replaceGraph(createRandomGraph(get().graph.directed), DEFAULT_START),
    resetGraph: () => replaceGraph(DEFAULT_GRAPH, DEFAULT_START),
    clearGraph: () => editGraph({ ...get().graph, vertices: [], edges: [] }, null),

    play: () => set((s) => ({ playback: playback.play(s.playback, s.history.length) })),
    pause: () => set((s) => ({ playback: playback.pause(s.playback) })),
    restart: () => set((s) => ({ playback: playback.restart(s.history.length) })),
    seek: (index) => set((s) => ({ playback: playback.seek(index, s.history.length) })),
    tick: () => set((s) => ({ playback: playback.tick(s.playback, s.history.length) })),
    setSpeed: (speed) => set({ speed }),
  };
});

export const selectStep = (s: PlaygroundStore) => s.history.at(s.playback.index);
