/** Graph algorithms on a compact adjacency array. Vertices are the numbers 0 to n − 1. */
import type { Ops } from "../types";

export interface RawGraph {
  readonly n: number;
  readonly directed: boolean;
  /** One entry per edge as it was created. */
  readonly from: Int32Array;
  readonly to: Int32Array;
  readonly weight: Int32Array;
  /** Neighbors of v are at positions offset[v] to offset[v + 1] − 1, smallest first. */
  readonly offset: Int32Array;
  readonly neighbor: Int32Array;
  readonly cost: Int32Array;
  readonly source: number;
  readonly target: number;
}

export function buildRawGraph(
  n: number,
  directed: boolean,
  edges: readonly (readonly [number, number, number])[],
  source = 0,
  target = n - 1,
): RawGraph {
  const from = Int32Array.from(edges, (e) => e[0]);
  const to = Int32Array.from(edges, (e) => e[1]);
  const weight = Int32Array.from(edges, (e) => e[2]);
  return {
    n,
    directed,
    from,
    to,
    weight,
    source,
    target,
    ...adjacency(n, directed, from, to, weight),
  };
}

function adjacency(
  n: number,
  directed: boolean,
  from: Int32Array,
  to: Int32Array,
  weight: Int32Array,
) {
  // Sorting arcs by target first keeps every neighbor list in ascending order.
  const arcs: [number, number, number][] = [];
  for (let e = 0; e < from.length; e++) {
    arcs.push([from[e]!, to[e]!, weight[e]!]);
    if (!directed) arcs.push([to[e]!, from[e]!, weight[e]!]);
  }
  arcs.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const offset = new Int32Array(n + 1);
  for (const [u] of arcs) offset[u + 1]!++;
  for (let v = 0; v < n; v++) offset[v + 1]! += offset[v]!;
  return {
    offset,
    neighbor: Int32Array.from(arcs, (a) => a[1]),
    cost: Int32Array.from(arcs, (a) => a[2]),
  };
}

const INF = Number.POSITIVE_INFINITY;
const distances = (n: number) => new Float64Array(n).fill(INF);

/** Binary heap of (key, item) pairs in two parallel arrays. Equal keys: smaller item first. */
class PairHeap {
  readonly #keys: number[] = [];
  readonly #items: number[] = [];
  lastKey = 0;
  constructor(readonly ops: Ops | null) {}
  get size() {
    return this.#keys.length;
  }
  #before(i: number, j: number) {
    return (
      this.#keys[i]! < this.#keys[j]! ||
      (this.#keys[i]! === this.#keys[j]! && this.#items[i]! < this.#items[j]!)
    );
  }
  #swap(i: number, j: number) {
    const k = this.#keys[i]!;
    const x = this.#items[i]!;
    this.#keys[i] = this.#keys[j]!;
    this.#items[i] = this.#items[j]!;
    this.#keys[j] = k;
    this.#items[j] = x;
  }
  push(key: number, item: number) {
    let i = this.#keys.push(key) - 1;
    this.#items.push(item);
    if (this.ops) {
      this.ops.pushes++;
      this.ops.peak = Math.max(this.ops.peak, this.#keys.length);
    }
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (!this.#before(i, parent)) break;
      this.#swap(i, parent);
      i = parent;
    }
  }
  pop(): number {
    this.lastKey = this.#keys[0]!;
    const item = this.#items[0]!;
    this.#swap(0, this.#keys.length - 1);
    this.#keys.pop();
    this.#items.pop();
    const n = this.#keys.length;
    for (let i = 0; ;) {
      const left = 2 * i + 1;
      if (left >= n) break;
      const c = left + 1 < n && this.#before(left + 1, left) ? left + 1 : left;
      if (!this.#before(c, i)) break;
      this.#swap(i, c);
      i = c;
    }
    return item;
  }
}

export function bfs(g: RawGraph, ops: Ops | null) {
  const dist = new Int32Array(g.n).fill(-1);
  const queue = new Int32Array(g.n);
  let head = 0;
  let tail = 0;
  dist[g.source] = 0;
  queue[tail++] = g.source;
  while (head < tail) {
    const u = queue[head++]!;
    if (ops) ops.visits++;
    for (let i = g.offset[u]!; i < g.offset[u + 1]!; i++) {
      if (ops) ops.edges++;
      const v = g.neighbor[i]!;
      if (dist[v] !== -1) continue;
      dist[v] = dist[u]! + 1;
      queue[tail++] = v;
      if (ops) ops.peak = Math.max(ops.peak, tail - head);
    }
  }
  return { order: queue.subarray(0, tail), dist };
}

/** Uses its own stack of positions, so long paths cannot overflow the call stack. */
export function dfs(g: RawGraph, ops: Ops | null) {
  const visited = new Uint8Array(g.n);
  const next = g.offset.slice(0, g.n);
  const stack = new Int32Array(g.n);
  const order = new Int32Array(g.n);
  let depth = 0;
  let count = 0;
  const visit = (v: number) => {
    visited[v] = 1;
    order[count++] = v;
    stack[depth++] = v;
    if (ops) {
      ops.visits++;
      ops.peak = Math.max(ops.peak, depth);
    }
  };
  visit(g.source);
  while (depth > 0) {
    const u = stack[depth - 1]!;
    if (next[u]! >= g.offset[u + 1]!) {
      depth--;
      continue;
    }
    if (ops) ops.edges++;
    const v = g.neighbor[next[u]!++]!;
    if (!visited[v]) visit(v);
  }
  return { order: order.subarray(0, count) };
}

export function dijkstra(g: RawGraph, ops: Ops | null) {
  const dist = distances(g.n);
  const done = new Uint8Array(g.n);
  const heap = new PairHeap(ops);
  dist[g.source] = 0;
  heap.push(0, g.source);
  while (heap.size > 0) {
    const u = heap.pop();
    if (done[u]) continue;
    done[u] = 1;
    if (ops) ops.visits++;
    const base = dist[u]!;
    for (let i = g.offset[u]!; i < g.offset[u + 1]!; i++) {
      const v = g.neighbor[i]!;
      if (done[v]) continue;
      if (ops) ops.edges++;
      const d = base + g.cost[i]!;
      if (d < dist[v]!) {
        dist[v] = d;
        if (ops) ops.updates++;
        heap.push(d, v);
      }
    }
  }
  return { dist };
}

/** Relaxes every arc per round and stops after a round without changes. */
export function bellmanFord(g: RawGraph, ops: Ops | null) {
  const dist = distances(g.n);
  dist[g.source] = 0;
  const m = g.from.length;
  const relax = (u: number, v: number, w: number): boolean => {
    if (ops) ops.edges++;
    const d = dist[u]! + w;
    if (d >= dist[v]!) return false;
    dist[v] = d;
    if (ops) ops.updates++;
    return true;
  };
  for (let round = 1; round < g.n; round++) {
    let changed = false;
    for (let e = 0; e < m; e++) {
      const [u, v, w] = [g.from[e]!, g.to[e]!, g.weight[e]!];
      if (relax(u, v, w)) changed = true;
      if (!g.directed && relax(v, u, w)) changed = true;
    }
    if (!changed) break;
  }
  return { dist };
}

export function zeroOneBfs(g: RawGraph, ops: Ops | null) {
  const dist = distances(g.n);
  const done = new Uint8Array(g.n);
  // Every arc is pushed at most once, to either side of the middle.
  const arcs = g.neighbor.length;
  const deque = new Int32Array(2 * arcs + 3);
  let head = arcs + 1;
  let tail = head;
  dist[g.source] = 0;
  deque[tail++] = g.source;
  if (ops) ops.pushes++;
  while (head < tail) {
    const u = deque[head++]!;
    if (done[u]) continue;
    done[u] = 1;
    if (ops) ops.visits++;
    const base = dist[u]!;
    for (let i = g.offset[u]!; i < g.offset[u + 1]!; i++) {
      if (ops) ops.edges++;
      const v = g.neighbor[i]!;
      const w = g.cost[i]!;
      if (base + w >= dist[v]!) continue;
      dist[v] = base + w;
      if (w === 0) deque[--head] = v;
      else deque[tail++] = v;
      if (ops) {
        ops.updates++;
        ops.pushes++;
        ops.peak = Math.max(ops.peak, tail - head);
      }
    }
  }
  return { dist };
}

export function prim(g: RawGraph, ops: Ops | null) {
  const done = new Uint8Array(g.n);
  const heap = new PairHeap(ops);
  let total = 0;
  let edges = 0;
  // Starting from every vertex in turn gives a forest when the graph is not connected.
  for (let start = 0; start < g.n; start++) {
    const root = (g.source + start) % g.n;
    if (done[root]) continue;
    heap.push(0, root);
    let isRoot = true;
    while (heap.size > 0) {
      const u = heap.pop();
      if (done[u]) continue;
      done[u] = 1;
      if (ops) ops.visits++;
      total += heap.lastKey;
      if (!isRoot) edges++;
      isRoot = false;
      for (let i = g.offset[u]!; i < g.offset[u + 1]!; i++) {
        if (ops) ops.edges++;
        if (!done[g.neighbor[i]!]) heap.push(g.cost[i]!, g.neighbor[i]!);
      }
    }
  }
  return { total, edges };
}

export function kruskal(g: RawGraph, ops: Ops | null) {
  const m = g.from.length;
  const order = Int32Array.from({ length: m }, (_, e) => e).sort((a, b) => {
    if (ops) ops.comparisons++;
    return g.weight[a]! - g.weight[b]! || a - b;
  });
  const parent = Int32Array.from({ length: g.n }, (_, v) => v);
  const size = new Int32Array(g.n).fill(1);
  const find = (x: number) => {
    let root = x;
    while (parent[root]! !== root) root = parent[root]!;
    for (let v = x; parent[v]! !== root;) {
      const up = parent[v]!;
      parent[v] = root;
      v = up;
    }
    return root;
  };
  let total = 0;
  let edges = 0;
  for (let k = 0; k < m && edges < g.n - 1; k++) {
    const e = order[k]!;
    if (ops) ops.edges++;
    const a = find(g.from[e]!);
    const b = find(g.to[e]!);
    if (a === b) continue;
    const [big, small] = size[a]! >= size[b]! ? [a, b] : [b, a];
    parent[small] = big;
    size[big]! += size[small]!;
    total += g.weight[e]!;
    edges++;
  }
  return { total, edges };
}

/** Component number of every vertex. Two searches, the second one on reversed edges. */
export function kosaraju(g: RawGraph, ops: Ops | null) {
  const reversed = adjacency(g.n, true, g.to, g.from, g.weight);
  const visited = new Uint8Array(g.n);
  const finished = new Int32Array(g.n);
  const stack = new Int32Array(g.n);
  const next = g.offset.slice(0, g.n);
  let count = 0;
  for (let start = 0; start < g.n; start++) {
    if (visited[start]) continue;
    let depth = 0;
    visited[start] = 1;
    if (ops) ops.visits++;
    stack[depth++] = start;
    while (depth > 0) {
      if (ops) ops.peak = Math.max(ops.peak, depth);
      const u = stack[depth - 1]!;
      if (next[u]! >= g.offset[u + 1]!) {
        finished[count++] = u;
        depth--;
        continue;
      }
      if (ops) ops.edges++;
      const v = g.neighbor[next[u]!++]!;
      if (visited[v]) continue;
      visited[v] = 1;
      if (ops) ops.visits++;
      stack[depth++] = v;
    }
  }
  const component = new Int32Array(g.n).fill(-1);
  let components = 0;
  for (let k = g.n - 1; k >= 0; k--) {
    const root = finished[k]!;
    if (component[root] !== -1) continue;
    let depth = 0;
    component[root] = components;
    if (ops) ops.visits++;
    stack[depth++] = root;
    while (depth > 0) {
      const u = stack[--depth]!;
      for (let i = reversed.offset[u]!; i < reversed.offset[u + 1]!; i++) {
        if (ops) ops.edges++;
        const v = reversed.neighbor[i]!;
        if (component[v] !== -1) continue;
        component[v] = components;
        if (ops) ops.visits++;
        stack[depth++] = v;
      }
    }
    components++;
  }
  return { component, components };
}

export function tarjan(g: RawGraph, ops: Ops | null) {
  const index = new Int32Array(g.n).fill(-1);
  const low = new Int32Array(g.n);
  const component = new Int32Array(g.n).fill(-1);
  const next = g.offset.slice(0, g.n);
  const path = new Int32Array(g.n);
  const open = new Int32Array(g.n);
  let counter = 0;
  let components = 0;
  let depth = 0;
  let waiting = 0;
  const visit = (v: number) => {
    index[v] = low[v] = counter++;
    path[depth++] = v;
    open[waiting++] = v;
    if (ops) {
      ops.visits++;
      ops.peak = Math.max(ops.peak, depth);
    }
  };
  for (let start = 0; start < g.n; start++) {
    if (index[start] !== -1) continue;
    visit(start);
    while (depth > 0) {
      const u = path[depth - 1]!;
      if (next[u]! < g.offset[u + 1]!) {
        if (ops) ops.edges++;
        const v = g.neighbor[next[u]!++]!;
        if (index[v] === -1) visit(v);
        else if (component[v] === -1) low[u] = Math.min(low[u]!, index[v]!);
        continue;
      }
      depth--;
      if (depth > 0) {
        const parent = path[depth - 1]!;
        low[parent] = Math.min(low[parent]!, low[u]!);
      }
      if (low[u] === index[u]) {
        let v: number;
        do {
          v = open[--waiting]!;
          component[v] = components;
        } while (v !== u);
        components++;
      }
    }
  }
  return { component, components };
}

/** Distances between all pairs, as one row-major matrix. */
export function floydWarshall(g: RawGraph, ops: Ops | null) {
  const { n } = g;
  const d = new Float64Array(n * n).fill(INF);
  for (let v = 0; v < n; v++) d[v * n + v] = 0;
  for (let u = 0; u < n; u++)
    for (let i = g.offset[u]!; i < g.offset[u + 1]!; i++) {
      const at = u * n + g.neighbor[i]!;
      d[at] = Math.min(d[at]!, g.cost[i]!);
    }
  for (let k = 0; k < n; k++)
    for (let i = 0; i < n; i++) {
      const through = d[i * n + k]!;
      if (through === INF) continue;
      for (let j = 0; j < n; j++) {
        const sum = through + d[k * n + j]!;
        if (ops) ops.comparisons++;
        if (sum < d[i * n + j]!) {
          d[i * n + j] = sum;
          if (ops) ops.updates++;
        }
      }
    }
  if (ops) ops.memory = n * n;
  return { matrix: d };
}

export function repeatedDijkstra(g: RawGraph, ops: Ops | null) {
  const matrix = new Float64Array(g.n * g.n);
  for (let source = 0; source < g.n; source++)
    matrix.set(dijkstra({ ...g, source }, ops).dist, source * g.n);
  if (ops) ops.memory = g.n * g.n;
  return { matrix };
}

export interface RawGrid {
  readonly rows: number;
  readonly columns: number;
  /** 1 is a wall. */
  readonly walls: Uint8Array;
  readonly start: number;
  readonly goal: number;
}

/** A* on a grid with moves of cost 1. Without an estimate it is Dijkstra's algorithm. */
export function gridSearch(useEstimate: boolean) {
  return ({ rows, columns, walls, start, goal }: RawGrid, ops: Ops | null) => {
    const dist = distances(rows * columns);
    const closed = new Uint8Array(rows * columns);
    const goalRow = Math.floor(goal / columns);
    const goalColumn = goal % columns;
    const estimate = (r: number, c: number) =>
      useEstimate ? Math.abs(r - goalRow) + Math.abs(c - goalColumn) : 0;
    const heap = new PairHeap(ops);
    dist[start] = 0;
    heap.push(estimate(Math.floor(start / columns), start % columns), start);
    while (heap.size > 0) {
      const u = heap.pop();
      if (closed[u]) continue;
      closed[u] = 1;
      if (ops) ops.visits++;
      if (u === goal) break;
      const r = Math.floor(u / columns);
      const c = u % columns;
      for (let side = 0; side < 4; side++) {
        const nr = r + (side === 0 ? -1 : side === 1 ? 1 : 0);
        const nc = c + (side === 2 ? -1 : side === 3 ? 1 : 0);
        if (nr < 0 || nc < 0 || nr >= rows || nc >= columns) continue;
        const v = nr * columns + nc;
        if (walls[v]) continue;
        if (ops) ops.edges++;
        const d = dist[u]! + 1;
        if (d >= dist[v]!) continue;
        dist[v] = d;
        heap.push(d + estimate(nr, nc), v);
      }
    }
    return { cost: dist[goal]! };
  };
}
