package lab.u11.steps.s8;

import java.util.ArrayList;
import java.util.List;
import lab.u11.steps.Out;
import lab.u11.steps.s2.LevelSpec;

/**
 * Step 8. A write of a key held lower down leaves one copy, and a delete finds
 * the key wherever it is. Then what it cannot do: an entry cannot be given a
 * time to live, because this class has no put that takes one.
 */
public final class Run {
    public static void main(String[] args) {
        List<String> heard = new ArrayList<>();
        LeveledCache<String, String> cache = new LeveledCache<>(3,
                i -> new LevelSpec(2, "LRU"), event -> heard.add(event.toString()));
        for (String key : new String[] {"a", "b", "c", "d", "e"}) {
            cache.put(key, key.toUpperCase());
        }
        cache.get("a");
        Out.line("five puts, then get a");
        Out.line(show(cache) + "   told: " + heard);
        cache.put("b", "B2");
        Out.line("put b=B2, and b sits in L3 with the value B");
        Out.line(show(cache) + "   told: " + heard);
        int copies = 0;
        for (int i = 0; i < cache.levels(); i++) {
            if (cache.keys(i).contains("b")) copies++;
        }
        Out.line("  b is in " + copies + " level, and get b -> " + cache.get("b"));
        boolean one = copies == 1 && heard.isEmpty();

        String c = cache.remove("c");
        Out.line("remove c, which sits in L3");
        Out.line("  remove c -> " + c + "   told: " + heard);
        Out.line(show(cache));
        boolean shown = one && "C".equals(c)
                && heard.equals(List.of("REMOVED c=C"));
        Out.line(shown
                ? "VERDICT: PASS  after the write b is in 1 level; the delete "
                        + "found c in L3 and told it once"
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
