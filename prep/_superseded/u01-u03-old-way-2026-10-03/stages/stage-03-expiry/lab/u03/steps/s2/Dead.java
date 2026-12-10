package lab.u03.steps.s2;

import java.util.List;
import java.util.TreeSet;
import services.Cache;
import strategies.Policies;

/**
 * Step 2, pushed: the expiry check sits at the end of get, after the rule was told
 * of the read, and the expired entry stays where it is. What does the rule make of
 * a read of an entry that is dead?
 */
public class Dead {
    static long now = 0;

    public static void main(String[] args) {
        int lost = 0;
        for (String rule : new String[] {"lru", "lfu"}) {
            now = 0;
            Cache<String, Integer> cache = new Cache<>(2, Policies.byName(rule),
                () -> now);
            cache.put("A", 1, 5);
            cache.put("B", 2);
            now = 6;
            System.out.println(rule + ", capacity 2. A expired at 5; B never expires."
                + " It is tick 6.");
            System.out.println("  the rule, next to leave last:  "
                + cache.audit().get("listKeys"));
            System.out.println("  get(A) = " + cache.get("A"));
            System.out.println("  the rule, next to leave last:  "
                + cache.audit().get("listKeys"));
            cache.put("C", 3);
            System.out.println("  put C. The cache now holds:    "
                + new TreeSet<>((List<?>) cache.audit().get("mapKeys")));
            Integer live = cache.get("B");
            if (live == null) lost++;
            System.out.println("  get(B) = " + live);
        }
        System.out.println("VERDICT: " + (lost == 2
            ? "PASS under both rules live B was evicted and dead A was kept"
            : "FAIL B was not evicted under both rules"));
    }
}
