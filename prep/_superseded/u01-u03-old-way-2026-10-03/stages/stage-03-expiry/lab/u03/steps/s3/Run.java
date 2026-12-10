package lab.u03.steps.s3;

import java.util.Map;
import lab.oracle.Invariants;
import services.Cache;
import strategies.Policies;

/**
 * Steps 3 and 4, one script. An expired entry is read, so it leaves. Then three
 * new keys arrive. After each call the invariant sheet is asked.
 *
 *   java lab.u03.steps.s3.Run lru breaks     the sheet is expected to break
 *   java lab.u03.steps.s3.Run lru holds      the sheet is expected to hold
 */
public class Run {
    static long now = 0;
    static int broken = 0;

    static void show(String what, Cache<String, Integer> cache) {
        Map<String, Object> audit = cache.audit();
        String sheet = Invariants.check(audit);
        if (sheet != null) broken++;
        System.out.printf("%-12s map %-10s rule %-13s %s%n", what,
            audit.get("mapKeys"), audit.get("listKeys"),
            sheet == null ? "the sheet holds" : sheet.substring(0, 9));
    }

    public static void main(String[] args) {
        Cache<String, Integer> cache = new Cache<>(2, Policies.byName(args[0]),
            () -> now);
        cache.put("B", 2);
        cache.put("A", 1, 5);
        show("put B, A", cache);
        now = 6;
        System.out.println("tick 6. A expired at 5.");
        System.out.println("get(A) = " + cache.get("A"));
        show("", cache);
        for (String key : new String[] {"C", "D", "E"}) {
            cache.put(key, 0);
            show("put " + key, cache);
        }
        System.out.println("capacity 2, and the map holds " + cache.size());
        if (args[1].equals("breaks")) {
            System.out.println("VERDICT: " + (broken > 0 && cache.size() > 2
                ? "PASS the sheet broke at the read, and the map ended over capacity"
                : "FAIL the sheet was expected to break and did not"));
        } else {
            System.out.println("VERDICT: " + (broken == 0 && cache.size() == 2
                ? "PASS the sheet held after every call"
                : "FAIL the sheet was expected to hold and broke"));
        }
    }
}
