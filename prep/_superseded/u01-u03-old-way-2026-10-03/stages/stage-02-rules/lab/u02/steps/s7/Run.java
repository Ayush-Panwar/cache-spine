package lab.u02.steps.s7;

import java.util.Map;
import lab.oracle.Invariants;
import services.Cache;
import strategies.Policies;

/**
 * Step 7. run-all.sh compiles this against lab/u02/wrong/services/Cache.java, whose
 * setPolicy only swaps the field. It shows what that does to a cache that holds keys.
 */
public class Run {
    static void show(Cache<String, Integer> cache) {
        Map<String, Object> audit = cache.audit();
        System.out.println("  the map holds " + audit.get("mapKeys")
            + "; the rule holds " + audit.get("listKeys"));
        String sheet = Invariants.check(audit);
        System.out.println("  the sheet says: " + (sheet == null ? "every line holds"
            : sheet));
    }

    public static void main(String[] args) {
        Cache<String, Integer> cache = new Cache<>(3, Policies.byName("lfu"));
        cache.put("A", 1);
        cache.put("B", 2);
        cache.put("C", 3);
        System.out.println("an lfu cache of capacity 3; put A, B, C");
        show(cache);
        cache.setPolicy(Policies.byName("lru"));
        System.out.println("setPolicy(lru), by swapping the field and nothing else");
        show(cache);
        String thrown = "nothing";
        try {
            cache.put("D", 4);
        } catch (RuntimeException e) {
            thrown = e.getClass().getSimpleName();
        }
        System.out.println("put D into the full cache: it threw " + thrown);
        System.out.println();
        boolean broke = Invariants.check(cache.audit()) != null;
        System.out.println("VERDICT: " + (broke && !thrown.equals("nothing") ? "PASS"
            : "FAIL") + " the swap alone breaks I1, and the next eviction asks "
            + "an empty rule");
    }
}
