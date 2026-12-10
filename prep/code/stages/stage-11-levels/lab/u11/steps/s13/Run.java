package lab.u11.steps.s13;

import java.util.ArrayList;
import java.util.List;
import lab.u11.steps.Out;
import lab.u11.steps.s2.LevelSpec;
import models.ManualClock;
import services.Cache;
import services.CacheBuilder;

/**
 * Step 13. First the need, on two caches of unit ten wired as two levels with
 * the loader given to the upper one: it loads a key the lower one holds. Then
 * the one loader behind all the levels. Then what it cannot do: say what a read
 * cost.
 */
public final class Run {
    public static void main(String[] args) {
        List<String> early = new ArrayList<>();
        Cache<String, String> lower = new CacheBuilder<String, String>().capacity(1)
                .build();
        Cache<String, String> upper = new CacheBuilder<String, String>().capacity(1)
                .loader(key -> {
                    early.add(key);
                    return "loaded " + key;
                })
                .build();
        lower.put("a", "A");
        String wrong = upper.get("a");
        Out.line("two caches of unit ten as two levels, the loader given to the "
                + "upper one; a is in the lower");
        Out.line("  upper.get(a) -> " + wrong + "   loader called for " + early
                + "; upper " + upper.keys() + " lower " + lower.keys());

        List<String> loadedKeys = new ArrayList<>();
        LeveledCache<String, String> cache = new LeveledCache<>(2,
                i -> new LevelSpec(1, "LRU"), new ManualClock(), null, key -> {
                    loadedKeys.add(key);
                    return "loaded " + key;
                });
        cache.put("a", "A");
        cache.put("b", "B");
        String a = cache.get("a");
        String z1 = cache.get("z");
        String z2 = cache.get("z");
        Out.line("this step: one loader behind the levels");
        Out.line("  get a (it is in L2) -> " + a + ", get z -> " + z1
                + ", get z -> " + z2 + "   loader called for " + loadedKeys);
        Out.line("  L1 " + cache.keys(0) + " L2 " + cache.keys(1));
        boolean shown = "loaded a".equals(wrong) && "A".equals(a)
                && loadedKeys.equals(List.of("z")) && "loaded z".equals(z2);
        Out.line(shown
                ? "VERDICT: PASS  a loader on one level loaded a held key; "
                        + "behind the levels, 3 reads, 1 load"
                : "VERDICT: FAIL  the run is not the one the page describes");
    }
}
