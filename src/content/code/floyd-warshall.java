class FloydWarshall {
    /** Large enough to mean "no path", small enough that adding two never overflows. */
    static final long INFINITY = Long.MAX_VALUE / 4;

    /** Replaces edge weights by shortest distances. Returns false if there is a negative cycle. */
    static boolean run(long[][] distance) {
        int n = distance.length;
        for (int k = 0; k < n; k++) {
            for (int i = 0; i < n; i++) {
                for (int j = 0; j < n; j++) {
                    if (distance[i][k] == INFINITY || distance[k][j] == INFINITY) continue;
                    distance[i][j] = Math.min(distance[i][j], distance[i][k] + distance[k][j]);
                }
            }
        }
        for (int i = 0; i < n; i++) {
            if (distance[i][i] < 0) return false;
        }
        return true;
    }
}
