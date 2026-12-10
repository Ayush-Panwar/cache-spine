package lab.u10.drivers;

import lab.u10.steps.Out;
import java.util.Random;
import services.Cache;
import services.CacheBuilder;
import strategies.LeastImpactPolicy;
import strategies.LruPolicy;

/**
 * What one eviction costs under least impact: how many times the impact of a node
 * is asked for when one entry has to leave a full cache. Counted, not timed, at
 * three sizes. The impact function here is the node's own cost with a counter on
 * it; the cache's own also walks what is computed from the node.
 */
public final class Cost {
    public static void main(String[] args) {
        long[] calls = new long[1];
        boolean grows = true;
        long last = 0;
        StringBuilder sizes = new StringBuilder();
        for (int n : new int[] {64, 512, 4096}) {
            Cache<Integer, Integer> cache = new CacheBuilder<Integer, Integer>()
                    .capacity(n)
                    .cost((key, value) -> value)
                    .policy(() -> new LeastImpactPolicy<>(
                            new LruPolicy<Integer, Integer>(), node -> {
                                calls[0]++;
                                return node.cost;
                            }))
                    .build();
            Random random = new Random(10);
            for (int i = 0; i < n; i++) cache.put(i, 1 + random.nextInt(1000));
            calls[0] = 0;
            cache.put(n, 500);
            Out.line(String.format("  %4d entries, one put into the full cache: "
                    + "impact asked %d times, %.1f per entry", n, calls[0],
                    (double) calls[0] / n));
            grows = grows && calls[0] > last && calls[0] > n
                    && cache.size() == n;
            last = calls[0];
            sizes.append(sizes.length() == 0 ? "" : ", ").append(calls[0]);
        }
        Out.line("  least recently used alone looks at 1 node for the "
                + "same put");
        Out.line(grows
                ? "VERDICT: PASS  one eviction asked the impact " + sizes
                        + " times at 64, 512, 4096 entries"
                : "VERDICT: FAIL  the counts did not grow as the page says: "
                        + sizes);
    }
}
