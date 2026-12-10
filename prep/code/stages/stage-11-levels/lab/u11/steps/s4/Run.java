package lab.u11.steps.s4;

import java.util.ArrayList;
import java.util.List;
import lab.u11.steps.Out;
import lab.u11.steps.s2.LevelSpec;

/**
 * Step 4. A level is built when the one above it overflows. Then what it cannot
 * do: an entry that is read again and again stays at the bottom.
 */
public final class Run {
    public static void main(String[] args) {
        LeveledCache<String, String> cache = new LeveledCache<>(3,
                i -> new LevelSpec(2, "LRU"));
        List<Integer> count = new ArrayList<>();
        for (String key : new String[] {"a", "b", "c", "d", "e"}) {
            cache.put(key, key.toUpperCase());
            count.add(cache.levels());
        }
        Out.line("up to three levels of two entries each; it starts with one");
        Out.line("  levels after each of five puts: " + count);
        Out.line(show(cache));
        String last = null;
        for (int i = 0; i < 3; i++) last = cache.get("a");
        Out.line("  get a, three times -> " + last);
        Out.line(show(cache));
        Out.line("  a is the entry in use, and each read of it asked L1 and L2 "
                + "first");
        boolean shown = count.equals(List.of(1, 1, 2, 2, 3))
                && cache.keys(2).contains("a");
        Out.line(shown
                ? "VERDICT: PASS  levels grew 1, 1, 2, 2, 3; a was read 3 times "
                        + "and is still in L3"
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
