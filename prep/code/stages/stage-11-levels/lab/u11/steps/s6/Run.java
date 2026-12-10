package lab.u11.steps.s6;

import java.util.ArrayList;
import java.util.List;
import lab.u11.steps.Out;
import lab.u11.steps.s2.LevelSpec;

/**
 * Step 6. The outside is told when an entry leaves the last level. Then what is
 * wrong: it is also told when an entry only changes level.
 */
public final class Run {
    public static void main(String[] args) {
        List<String> heard = new ArrayList<>();
        LeveledCache<String, String> cache = new LeveledCache<>(3,
                i -> new LevelSpec(2, "LRU"), event -> heard.add(event.toString()));
        for (String key : new String[] {"a", "b", "c", "d", "e"}) {
            cache.put(key, key.toUpperCase());
        }
        Out.line("up to three levels of two entries each; five puts");
        Out.line(show(cache) + "   told: " + heard);
        boolean quiet = heard.isEmpty();

        String a = cache.get("a");
        Out.line("  get a -> " + a);
        Out.line(show(cache) + "   told: " + heard);
        List<String> afterGet = new ArrayList<>(heard);
        Out.line("  a is in L1, and the outside was just told it was removed");
        heard.clear();

        cache.put("f", "F");
        cache.put("g", "G");
        Out.line("two more puts: seven keys written, six slots");
        Out.line(show(cache) + "   told: " + heard);
        boolean shown = quiet && afterGet.equals(List.of("REMOVED a=A"))
                && heard.equals(List.of("EVICTED b=B"));
        Out.line(shown
                ? "VERDICT: PASS  1 real exit told (EVICTED b); 1 move told as an "
                        + "exit (REMOVED a)"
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
