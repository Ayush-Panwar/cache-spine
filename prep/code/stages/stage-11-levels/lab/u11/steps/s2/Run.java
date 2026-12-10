package lab.u11.steps.s2;

import lab.u11.steps.Out;

/**
 * Step 2. Three levels of two entries each exist, a write goes to the first and
 * a read goes down. Then what it cannot do: nothing ever reaches the second.
 */
public final class Run {
    public static void main(String[] args) {
        LeveledCache<String, String> cache = new LeveledCache<>(3,
                i -> new LevelSpec(2, "LRU"));
        for (String key : new String[] {"a", "b", "c"}) {
            cache.put(key, key.toUpperCase());
        }
        Out.line("three levels of two entries each; three puts");
        Out.line(show(cache));
        String a = cache.get("a");
        Out.line("  get a -> " + a + ", after asking " + cache.levels()
                + " levels: L1 dropped it, and L2 and L3 were never given "
                + "anything");
        boolean shown = a == null && cache.keys(1).isEmpty()
                && cache.keys(2).isEmpty();
        Out.line(shown
                ? "VERDICT: PASS  3 levels exist, L2 and L3 hold 0 entries, and "
                        + "the victim of L1 is gone"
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
