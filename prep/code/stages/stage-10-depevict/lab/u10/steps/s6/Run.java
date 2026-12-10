package lab.u10.steps.s6;

import lab.u10.steps.Out;
import java.util.ArrayList;
import java.util.List;
import lab.oracle.Invariants;
import lab.u10.steps.Keeps;
import strategies.LruPolicy;

/**
 * Step 6: a candidate is passed over when anything that would leave with it is
 * protected. The run of step 5 again, and the same cache with nobody left to offer.
 */
public class Run {
    static Cache<String, Integer> kept(int capacity, List<String> told) {
        return new CacheBuilder<String, Integer>()
                .capacity(capacity)
                .policy(() -> new Keeps<>(new LruPolicy<String, Integer>(),
                        "derived"))
                .listener(event -> told.add(event.toString()))
                .build();
    }

    public static void main(String[] args) {
        Out.line("Keeps(derived): derived may not leave; it is computed "
                + "from base");
        List<String> told = new ArrayList<>();
        Cache<String, Integer> cache = kept(3, told);
        cache.put("base", 1);
        cache.put("derived", 2);
        cache.put("other", 3);
        cache.addDependency("derived", "base");
        cache.put("new", 4);
        Out.line("  put new                   coldest first "
                + cache.keys() + "   heard " + told);
        boolean passed = told.equals(List.of("EVICTED other=3"))
                && cache.keys().equals(List.of("base", "derived", "new"));

        Out.line("the same two entries in a cache of two: base cannot "
                + "leave without derived, and derived may not leave");
        List<String> heard = new ArrayList<>();
        Cache<String, Integer> full = kept(2, heard);
        full.put("base", 1);
        full.put("derived", 2);
        full.addDependency("derived", "base");
        full.put("new", 4);
        Out.line("  put new                   coldest first "
                + full.keys() + "   rejected " + full.stats().rejected
                + "   heard " + heard + "   sheet "
                + Invariants.check(full.audit()));
        boolean refused = full.keys().equals(List.of("base", "derived"))
                && full.stats().rejected == 1 && heard.isEmpty();
        Out.line(passed && refused
                ? "VERDICT: PASS  base passed over for derived's sake; with "
                        + "nobody to offer, the put was refused"
                : "VERDICT: FAIL  passed over " + passed + ", refused " + refused);
    }
}
