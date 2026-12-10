package lab.u09.steps.s1;

import lab.u09.steps.Out;
/**
 * Step 1. The cache of unit eight, unchanged, holding a value that was computed
 * from two others. One of the two changes. The run shows what the cache still
 * answers for the computed one.
 */
public final class Run {
    public static void main(String[] args) {
        Cache<String, Integer> cache = new CacheBuilder<String, Integer>()
                .capacity(10).build();
        cache.put("price", 100);
        cache.put("tax", 18);
        int total = cache.get("price") + cache.get("tax");
        cache.put("total", total);
        Out.line("price = 100, tax = 18; the program adds them and "
                + "stores total = " + total);
        cache.put("price", 200);
        Out.line("  put price=200         price = " + cache.peek("price")
                + ", tax = " + cache.peek("tax") + ", total = "
                + cache.peek("total"));
        int right = cache.peek("price") + cache.peek("tax");
        Out.line("  price + tax is " + right + "; the cache answers "
                + cache.peek("total") + " for total, as a hit");
        boolean stale = cache.peek("total") == 118 && right == 218;
        Out.line(stale
                ? "VERDICT: PASS  total is still 118 after price became 200: "
                        + "the cache was never told"
                : "VERDICT: FAIL  the run is not the one the page describes");
    }
}
