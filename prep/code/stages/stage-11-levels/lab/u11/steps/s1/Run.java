package lab.u11.steps.s1;

import java.util.ArrayList;
import java.util.List;
import lab.u11.steps.Out;
import services.Cache;
import services.CacheBuilder;

/**
 * Step 1. The cache of unit ten, changed in nothing: two slots, three puts. The
 * one that does not fit is gone, and the next read of it is a miss.
 */
public final class Run {
    public static void main(String[] args) {
        List<String> heard = new ArrayList<>();
        Cache<String, String> cache = new CacheBuilder<String, String>()
                .capacity(2)
                .listener(event -> heard.add(event.toString()))
                .build();
        cache.put("a", "A");
        cache.put("b", "B");
        cache.put("c", "C");
        Out.line("one cache, two slots, three puts");
        Out.line("  keys " + cache.keys() + "   told: " + heard);
        String again = cache.get("a");
        Out.line("  get a -> " + again + ": whoever wants a pays for it again, in "
                + "full");
        boolean shown = heard.equals(List.of("EVICTED a=A")) && again == null;
        Out.line(shown
                ? "VERDICT: PASS  1 entry evicted, and the read of it afterwards "
                        + "is a miss"
                : "VERDICT: FAIL  the run is not the one the page describes");
    }
}
