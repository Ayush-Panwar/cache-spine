package lab.u03.steps.s4;

import java.util.Map;
import lab.oracle.Invariants;
import services.Cache;
import strategies.ClockPolicy;

/** CLOCK through the cache: two entries expire, then three new keys arrive. */
public class Clock {
    static long now = 0;

    static void show(String what, Cache<String, Integer> cache) {
        Map<String, Object> audit = cache.audit();
        String sheet = Invariants.check(audit);
        System.out.printf("%-16s the map holds %d of 3    %s%n", what, cache.size(),
            sheet == null ? "the sheet holds" : sheet);
    }

    public static void main(String[] args) {
        Cache<String, Integer> cache = new Cache<>(3, new ClockPolicy<>(), () -> now);
        cache.put("A", 1, 5);
        cache.put("B", 2);
        cache.put("C", 3, 5);
        show("put A, B, C", cache);
        now = 6;
        cache.get("A");
        cache.get("C");
        show("A, C expire", cache);
        for (String key : new String[] {"D", "E", "F"}) {
            cache.put(key, 0);
            show("put " + key, cache);
        }
        if (args[0].equals("over")) {
            System.out.println("VERDICT: " + (cache.size() > 3
                ? "PASS the cache ended over its capacity"
                : "FAIL the cache was expected to go over capacity and did not"));
        } else {
            System.out.println("VERDICT: " + (cache.size() == 3
                ? "PASS the cache ended at its capacity"
                : "FAIL the cache did not end at its capacity"));
        }
    }
}
