package lab.u11.steps.s5;

import lab.u11.steps.Out;
import lab.u11.steps.s2.LevelSpec;

/**
 * Step 5. A hit lower down moves the entry to L1. Then what it cannot do: the
 * last level is full and may not grow, an entry leaves, and nobody is told.
 */
public final class Run {
    public static void main(String[] args) {
        LeveledCache<String, String> cache = new LeveledCache<>(3,
                i -> new LevelSpec(2, "LRU"));
        for (String key : new String[] {"a", "b", "c", "d", "e"}) {
            cache.put(key, key.toUpperCase());
        }
        Out.line("up to three levels of two entries each; five puts");
        Out.line(show(cache));
        String a = cache.get("a");
        Out.line("  get a -> " + a);
        Out.line(show(cache));
        boolean moved = cache.keys(0).contains("a") && !cache.keys(2).contains("a");

        cache.put("f", "F");
        cache.put("g", "G");
        Out.line("two more puts: seven keys written, six slots");
        Out.line(show(cache));
        String b = cache.get("b");
        Out.line("  get b -> " + b + ": it left the bottom level, and this cache "
                + "has nobody to tell");
        boolean shown = moved && b == null;
        Out.line(shown
                ? "VERDICT: PASS  a moved from L3 to L1 on a hit; 1 entry left the "
                        + "levels, 0 told"
                : "VERDICT: FAIL  the run is not the one the page describes");
    }

    static String show(LeveledCache<String, String> cache) {
        StringBuilder line = new StringBuilder(" ");
        for (int i = 0; i < cache.levels(); i++) {
            line.append(" L").append(i + 1).append(' ').append(cache.keys(i));
        }
        return line.toString();
    }
}
