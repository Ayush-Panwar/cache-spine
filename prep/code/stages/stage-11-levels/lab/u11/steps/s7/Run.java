package lab.u11.steps.s7;

import java.util.ArrayList;
import java.util.List;
import lab.u11.steps.Out;
import lab.u11.steps.s2.LevelSpec;

/**
 * Step 7. A move tells the outside nothing. Then what is wrong: a write of a key
 * that sits lower down leaves two copies, and the outside is later told the key
 * left while it is still held.
 */
public final class Run {
    public static void main(String[] args) {
        List<String> heard = new ArrayList<>();
        LeveledCache<String, String> cache = new LeveledCache<>(3,
                i -> new LevelSpec(2, "LRU"), event -> heard.add(event.toString()));
        for (String key : new String[] {"a", "b", "c", "d", "e"}) {
            cache.put(key, key.toUpperCase());
        }
        String a = cache.get("a");
        Out.line("five puts, then get a -> " + a);
        Out.line(show(cache) + "   told: " + heard);
        boolean quiet = heard.isEmpty() && cache.keys(0).contains("a");

        cache.put("b", "B2");
        Out.line("put b=B2, and b sits in L3 with the value B");
        Out.line(show(cache) + "   told: " + heard);
        int copies = 0;
        for (int i = 0; i < cache.levels(); i++) {
            if (cache.keys(i).contains("b")) copies++;
        }
        Out.line("  b is in " + copies + " levels");
        cache.put("x", "X");
        cache.put("y", "Y");
        Out.line("two more puts");
        Out.line(show(cache) + "   told: " + heard);
        String b = cache.get("b");
        Out.line("  get b -> " + b + ": held, and the outside has been told b "
                + "was evicted");
        boolean shown = quiet && copies == 2 && heard.contains("EVICTED b=B")
                && "B2".equals(b);
        Out.line(shown
                ? "VERDICT: PASS  a move told 0 events; b was in 2 levels; EVICTED b "
                        + "was told while b is held"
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
