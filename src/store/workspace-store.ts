import { create } from "zustand";
import { loadAlgorithm } from "@/algorithms/loaders";
import { defaultValues, execute } from "@/engine/execute";
import { EMPTY_HISTORY, type ExecutionHistory } from "@/engine/history";
import * as playback from "@/engine/playback";
import type { PlaybackSpeed, PlaybackState } from "@/engine/playback";
import type { AlgorithmId, AlgorithmModule, Issue } from "@/types/algorithm";
import type { EditorMode, Graph, GraphInput, Point, Selection, VertexId } from "@/types/graph";
import type { GraphField, Operation, Values } from "@/types/input";
import type { Step } from "@/types/step";
import * as graphs from "@/utils/graph";
import { autoLayout } from "@/utils/graph-layout";

const MAX_UNDO = 100;

interface WorkspaceState {
  /** The algorithm that was asked for. It is ready once `algorithmId` matches. */
  requestedId: AlgorithmId | null;
  loadFailed: boolean;
  algorithmId: AlgorithmId | null;
  module: AlgorithmModule | null;
  values: Values;
  past: readonly Values[];
  future: readonly Values[];
  issue: Issue | null;
  history: ExecutionHistory;
  playback: PlaybackState;
  /** Always `history.at(playback.index)`. Kept here so that selecting it is stable. */
  step: Step | null;
  speed: PlaybackSpeed;

  mode: EditorMode;
  selection: Selection | null;
  /** First endpoint chosen in "add-edge" mode. */
  edgeSource: VertexId | null;
  /** Feedback about an edit that could not be applied. */
  notice: string | null;
  /** Changes whenever the graph is replaced wholesale, so the canvas can refit. */
  layoutVersion: number;
  /** Steps at which playback stops, for presentations. */
  pausePoints: readonly number[];
}

/** A state to open an algorithm with, for example from a shared link. */
export interface StartState {
  readonly values: Values;
  readonly step: number;
  readonly speed?: PlaybackSpeed | undefined;
}

interface WorkspaceActions {
  open: (id: AlgorithmId, start?: (module: AlgorithmModule) => StartState) => Promise<void>;
  setValues: (patch: Values) => void;
  resetValues: () => void;
  runOperation: (operation: Operation) => void;
  undo: () => void;
  redo: () => void;

  setMode: (mode: EditorMode) => void;
  select: (selection: Selection | null) => void;
  replaceGraph: (input: GraphInput) => void;
  setDirected: (directed: boolean) => void;
  arrange: () => void;
  clearGraph: () => void;
  addVertex: (position: Point) => void;
  /** `isNewMove` starts an undo entry, so a whole drag is undone at once. */
  moveVertex: (id: VertexId, position: Point, isNewMove: boolean) => void;
  renameVertex: (id: VertexId, label: string) => void;
  pickEdgeEndpoint: (id: VertexId) => void;
  cancelEdge: () => void;
  setWeight: (id: string, weight: number) => void;
  remove: (target: Selection) => void;
  setEndpoint: (kind: "source" | "target", id: VertexId) => void;

  play: () => void;
  pause: () => void;
  restart: () => void;
  seek: (index: number) => void;
  tick: () => void;
  setSpeed: (speed: PlaybackSpeed) => void;
  togglePausePoint: (index: number) => void;
  clearPausePoints: () => void;
}

export type WorkspaceStore = WorkspaceState & WorkspaceActions;

export function graphEntry(module: AlgorithmModule | null): readonly [string, GraphField] | null {
  for (const [key, field] of Object.entries(module?.fields ?? {})) {
    if (field.type === "graph") return [key, field];
  }
  return null;
}

/** The graph being edited, or null when the algorithm does not use one. */
export function selectGraph(s: Pick<WorkspaceState, "module" | "values">): GraphInput | null {
  const entry = graphEntry(s.module);
  return entry ? (s.values[entry[0]] as GraphInput) : null;
}

/** Replaces endpoints that no longer exist. */
function withEndpoints({ graph, source, target }: GraphInput, needsTarget: boolean): GraphInput {
  const exists = (id: VertexId | null) => graph.vertices.some((v) => v.id === id);
  const last = graphs.sortedVertices(graph).at(-1)?.id ?? null;
  return {
    graph,
    source: exists(source) ? source : graphs.firstVertexId(graph),
    target: exists(target) ? target : needsTarget ? last : null,
  };
}

/**
 * Every change to the algorithm or its input goes through here, so a stale trace can never
 * be shown and playback is always stopped.
 */
function withExecution(module: AlgorithmModule, values: Values) {
  const { history, issue } = execute(module, values);
  return {
    module,
    values,
    history,
    issue,
    playback: playback.INITIAL_PLAYBACK,
    step: history.at(0),
    selection: null,
    edgeSource: null,
    notice: null,
    pausePoints: [],
  };
}

export const useWorkspaceStore = create<WorkspaceStore>()((set, get) => {
  /** Applies new input as one undoable change. */
  const commit = (values: Values) => {
    const { module, values: before, past } = get();
    if (!module) return;
    set({ ...withExecution(module, values), past: [...past, before].slice(-MAX_UNDO), future: [] });
  };
  const refit = () => set((s) => ({ layoutVersion: s.layoutVersion + 1 }));
  const travel = (from: "past" | "future", to: "past" | "future") => {
    const { module, values, [from]: stack, [to]: other } = get();
    const next = stack.at(-1);
    if (!module || !next) return;
    set({ ...withExecution(module, next), [from]: stack.slice(0, -1), [to]: [...other, values] });
  };
  const editGraph = (change: (input: GraphInput) => GraphInput) => {
    const entry = graphEntry(get().module);
    const input = selectGraph(get());
    if (!entry || !input) return;
    commit({ ...get().values, [entry[0]]: withEndpoints(change(input), entry[1].needsTarget) });
  };
  const changeGraph = (change: (graph: Graph) => Graph) =>
    editGraph((input) => ({ ...input, graph: change(input.graph) }));
  const moveTo = (next: PlaybackState) => {
    const { history, playback: before, step } = get();
    set({ playback: next, step: next.index === before.index ? step : history.at(next.index) });
  };

  return {
    requestedId: null,
    loadFailed: false,
    algorithmId: null,
    module: null,
    values: {},
    past: [],
    future: [],
    issue: null,
    history: EMPTY_HISTORY,
    playback: playback.INITIAL_PLAYBACK,
    step: null,
    speed: 1,
    mode: "select",
    selection: null,
    edgeSource: null,
    notice: null,
    layoutVersion: 0,
    pausePoints: [],

    open: async (id, start) => {
      if (!start && get().algorithmId === id) {
        set({ requestedId: id, loadFailed: false });
        return;
      }
      set((s) => ({ requestedId: id, loadFailed: false, playback: playback.pause(s.playback) }));
      let algorithm: AlgorithmModule;
      try {
        algorithm = await loadAlgorithm(id);
      } catch {
        if (get().requestedId === id) set({ loadFailed: true });
        return;
      }
      // Another algorithm may have been requested while this one was loading.
      if (get().requestedId !== id) return;
      if (start) {
        const { values, step, speed } = start(algorithm);
        const next = withExecution(algorithm, values);
        const state = playback.seek(step, next.history.length);
        set({
          ...next,
          playback: state,
          step: next.history.at(state.index),
          ...(speed && { speed }),
          algorithmId: id,
          past: [],
          future: [],
          mode: "select",
        });
        refit();
        return;
      }
      if (get().algorithmId === id) return;

      const entry = graphEntry(algorithm);
      const previousEntry = graphEntry(get().module);
      const previous = selectGraph(get());
      const values = defaultValues(algorithm);
      // A graph someone has worked on follows them to the next graph algorithm.
      const isCustom = previous && previousEntry && previous !== previousEntry[1].default;
      set({
        ...withExecution(
          algorithm,
          entry && isCustom
            ? { ...values, [entry[0]]: withEndpoints(previous, entry[1].needsTarget) }
            : values,
        ),
        algorithmId: id,
        past: [],
        future: [],
        mode: "select",
      });
      refit();
    },

    setValues: (patch) => {
      commit({ ...get().values, ...patch });
      if (Object.values(patch).some((value) => typeof value === "object" && "graph" in value))
        refit();
    },
    resetValues: () => {
      const { module } = get();
      if (!module) return;
      commit(defaultValues(module));
      refit();
    },
    runOperation: (operation) => {
      const { module, values } = get();
      for (const [key, field] of Object.entries(module?.fields ?? {})) {
        if (field.type !== "operations") continue;
        const log = values[key] as readonly Operation[];
        if (log.length >= field.maxLength) {
          set({
            notice: `The log holds at most ${field.maxLength} operations. Undo some or reset to the example.`,
          });
          return;
        }
        commit({ ...values, [key]: [...log, operation] });
        get().play();
      }
    },
    undo: () => travel("past", "future"),
    redo: () => travel("future", "past"),

    setMode: (mode) => set({ mode, selection: null, edgeSource: null, notice: null }),
    select: (selection) => set({ selection, notice: null }),
    replaceGraph: (input) => {
      editGraph(() => input);
      refit();
    },
    setDirected: (directed) => changeGraph((graph) => graphs.setDirected(graph, directed)),
    arrange: () => {
      changeGraph(autoLayout);
      refit();
    },
    clearGraph: () => changeGraph((graph) => ({ ...graph, vertices: [], edges: [] })),

    addVertex: (position) => {
      const input = selectGraph(get());
      if (!input) return;
      const next = graphs.addVertex(input.graph, position);
      if (next === input.graph)
        set({ notice: `Graphs are limited to ${graphs.MAX_VERTICES} vertices.` });
      else changeGraph(() => next);
    },
    // Positions are not part of the algorithm's input, so the execution is kept.
    moveVertex: (id, position, isNewMove) => {
      const { module, values, past } = get();
      const entry = graphEntry(module);
      const input = selectGraph(get());
      if (!entry || !input) return;
      const next = { ...input, graph: graphs.moveVertex(input.graph, id, position) };
      set({
        values: { ...values, [entry[0]]: next },
        ...(isNewMove && { past: [...past, values].slice(-MAX_UNDO), future: [] }),
      });
    },
    renameVertex: (id, label) => {
      const input = selectGraph(get());
      if (!input) return;
      const problem = graphs.labelProblem(input.graph, id, label);
      if (problem) set({ notice: problem });
      else changeGraph((graph) => graphs.renameVertex(graph, id, label));
    },
    pickEdgeEndpoint: (id) => {
      const { edgeSource } = get();
      const graph = selectGraph(get())?.graph;
      if (!graph) return;
      const name = graphs.labelsOf(graph);
      if (edgeSource === null) {
        set({ edgeSource: id, notice: null });
      } else if (edgeSource === id) {
        set({ edgeSource: null, notice: "An edge needs two different vertices." });
      } else if (graphs.findEdge(graph, edgeSource, id)) {
        set({
          edgeSource: null,
          notice: `${name.get(edgeSource)} and ${name.get(id)} are already connected.`,
        });
      } else {
        changeGraph((g) => graphs.addEdge(g, edgeSource, id));
      }
    },
    cancelEdge: () => set({ edgeSource: null }),
    setWeight: (id, weight) => {
      changeGraph((graph) => graphs.setEdgeWeight(graph, id, weight));
      set({ selection: { kind: "edge", id } });
    },
    remove: ({ kind, id }) =>
      changeGraph((graph) =>
        kind === "vertex" ? graphs.removeVertex(graph, id) : graphs.removeEdge(graph, id),
      ),
    setEndpoint: (kind, id) => editGraph((input) => ({ ...input, [kind]: id })),

    play: () => moveTo(playback.play(get().playback, get().history.length)),
    pause: () => moveTo(playback.pause(get().playback)),
    restart: () => moveTo(playback.restart(get().history.length)),
    seek: (index) => moveTo(playback.seek(index, get().history.length)),
    tick: () => {
      const next = playback.tick(get().playback, get().history.length);
      moveTo(get().pausePoints.includes(next.index) ? playback.pause(next) : next);
    },
    setSpeed: (speed) => set({ speed }),
    togglePausePoint: (index) =>
      set(({ pausePoints }) => ({
        pausePoints: pausePoints.includes(index)
          ? pausePoints.filter((i) => i !== index)
          : [...pausePoints, index].sort((a, b) => a - b),
      })),
    clearPausePoints: () => set({ pausePoints: [] }),
  };
});
