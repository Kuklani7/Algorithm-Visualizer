class CoinChange {
    /** Fewest coins that add up to amount, or -1. */
    static int fewestCoins(int[] coins, int amount) {
        int impossible = amount + 1; // More than any real answer.
        int[] fewest = new int[amount + 1];
        for (int a = 1; a <= amount; a++) {
            fewest[a] = impossible;
            for (int coin : coins) {
                if (coin <= a) fewest[a] = Math.min(fewest[a], fewest[a - coin] + 1);
            }
        }
        return fewest[amount] >= impossible ? -1 : fewest[amount];
    }
}
