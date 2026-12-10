package lab.u11.steps.s12;

import java.util.ArrayList;
import java.util.List;
import lab.u11.steps.Out;
import lab.u11.steps.s2.LevelSpec;
import models.ManualClock;
import services.Cache;
import services.CacheBuilder;

/**
 * Step 12. First the need, on two caches of unit ten wired as two levels: an
 * edge between entries in different levels has no cache that can hold it. Then
 * the one graph above the levels. Then what it cannot do: a miss stays a miss.
 */
public final class Run {
    public static void main(String[] args) {
        Cache<String, String> l1 = new CacheBuilder<String, String>().capacity(1)
                .build();
        Cache<String, String> l2 = new CacheBuilder<String, String>().capacity(1)
                .build();
        l2.put("base", "1");
        l1.put("derived", "2");
        String refused = null;
        try {
            l1.addDependency("derived", "base");
        } catch (IllegalStateException e) {
            refused = e.getMessage();
        }
        Out.line("two caches of unit ten as two levels: base in the lower, "
                + "derived in the upper");
        Out.line("  upper.addDependency(derived, base) -> refused: " + refused);

        ManualClock clock = new ManualClock();
        List<String> heard = new ArrayList<>();
        LeveledCache<String, String> cache = new LeveledCache<>(2,
                i -> new LevelSpec(1, "LRU"), clock,
                event -> heard.add(event.toString()));
        cache.put("base", "1");
        cache.put("derived", "2");
        cache.addDependency("derived", "base");
        Out.line("this step: one graph above the levels");
        Out.line("  derived (L1) is computed from base (L2): L1 " + cache.keys(0)
                + " L2 " + cache.keys(1));
        cache.put("base", "10");
        Out.line("  put base again        L1 " + cache.keys(0) + " L2 "
                + cache.keys(1) + "   told: " + heard);
        boolean dropped = heard.equals(List.of("DEPENDENCY derived=2"));
        String miss = cache.get("derived");
        Out.line("  get derived -> " + miss + ": this cache has nothing to ask "
                + "for a value it does not hold");
        boolean shown = refused != null && dropped && miss == null;
        Out.line(shown
                ? "VERDICT: PASS  1 edge refused by one level alone; above the "
                        + "levels, 1 dependent left"
                : "VERDICT: FAIL  the run is not the one the page describes");
    }
}
