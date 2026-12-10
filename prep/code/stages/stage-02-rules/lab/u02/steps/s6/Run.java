package lab.u02.steps.s6;

import java.util.List;
import lab.u02.steps.Spy;
import lab.u02.steps.s3.Cache;

/**
 * Step 6. CLOCK. A read sets a bit and moves nothing; the sweep that looks for a
 * victim clears bits as it goes. So looking is not free of effect: the same
 * operations are run twice, once with one call to keys() in the middle, and the two
 * caches end up evicting different entries.
 */
public final class Run {
    public static void main(String[] args) {
        Spy<String, Integer> quietSpy = new Spy<>(new ClockPolicy<>());
        Cache<String, Integer> quiet = new Cache<>(3, quietSpy);
        Spy<String, Integer> lookedSpy = new Spy<>(new ClockPolicy<>());
        Cache<String, Integer> looked = new Cache<>(3, lookedSpy);
        for (Cache<String, Integer> cache : List.of(quiet, looked)) {
            cache.put("a", 1);
            cache.put("b", 2);
            cache.put("c", 3);
            cache.get("b");
        }
        quietSpy.sinceLast();
        lookedSpy.sinceLast();
        System.out.println("capacity 3: put a, put b, put c, get b");
        System.out.println("  what the read told the rule: onAccess(b), which sets "
                + "b's bit and moves nothing");
        List<String> seen = looked.keys();
        System.out.println("one of the two caches is asked for keys(): " + seen);
        System.out.println("  b had its bit set, so the sweep cleared it and passed "
                + "b by: b is last");
        for (Cache<String, Integer> cache : List.of(quiet, looked)) {
            cache.put("d", 4);
            cache.put("e", 5);
            cache.put("f", 6);
        }
        System.out.println("then both: put d, put e, put f");
        System.out.println("  never looked at      evicted " + quietSpy.removed
                + "   b kept its second chance");
        System.out.println("  looked at once       evicted " + lookedSpy.removed
                + "   the look spent it");
        boolean differ = !quietSpy.removed.equals(lookedSpy.removed);
        boolean right = differ && seen.equals(List.of("a", "c", "b"))
                && !quietSpy.removed.contains("b") && lookedSpy.removed.contains("b");
        System.out.println(right
                ? "VERDICT: PASS  one keys() call changed who was evicted: "
                        + quietSpy.removed + " against " + lookedSpy.removed
                : "VERDICT: FAIL  looking did not change the outcome as the page says");
    }
}
