package lab.u11.steps.s3;

import lab.u11.steps.Out;
import lab.u11.steps.s2.LevelSpec;

/**
 * Step 3. A victim moves down instead of leaving. Then what it cannot do: all
 * three levels were built before the first put, whether they are needed or not.
 */
public final class Run {
    public static void main(String[] args) {
        LeveledCache<String, String> cache = new LeveledCache<>(3,
                i -> new LevelSpec(2, "LRU"));
        for (String key : new String[] {"a", "b", "c", "d", "e"}) {
            cache.put(key, key.toUpperCase());
        }
        Out.line("three levels of two entries each; five puts");
        Out.line(show(cache));
        String a = cache.get("a");
        Out.line("  get a -> " + a + ": the oldest entry is at the bottom, and "
                + "still answered");

        int[] built = {0};
        LeveledCache<String, String> small = new LeveledCache<>(3, i -> {
            built[0]++;
            return new LevelSpec(2, "LRU");
        });
        small.put("a", "A");
        Out.line("a second cache, one put");
        Out.line(show(small) + "   levels built: " + built[0]);
        boolean shown = "A".equals(a) && cache.keys(2).contains("a")
                && built[0] == 3;
        Out.line(shown
                ? "VERDICT: PASS  5 puts, 5 entries held across 3 levels; and 3 "
                        + "levels built for 1 entry"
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
