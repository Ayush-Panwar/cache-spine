package lab.u03.steps.s5;

import java.util.List;
import java.util.TreeSet;
import services.Cache;
import strategies.LruPolicy;

/** Step 4's cache: an expired entry leaves only when somebody reads it. */
public class Before {
    static long now = 0;

    public static void main(String[] args) {
        Cache<String, Integer> cache = new Cache<>(3, new LruPolicy<>(), () -> now);
        cache.put("C", 3);
        cache.put("A", 1, 5);
        cache.put("B", 2, 5);
        now = 6;
        System.out.println("capacity 3. put C (never expires), A and B (time to live 5)."
            + " It is tick 6.");
        System.out.println("nobody reads A or B.     size() = " + cache.size());
        cache.put("D", 4);
        System.out.println("put D. The cache holds:  "
            + new TreeSet<>((List<?>) cache.audit().get("mapKeys")));
        Integer live = cache.get("C");
        System.out.println("get(C) = " + live);
        System.out.println("VERDICT: " + (live == null
            ? "PASS live C was evicted while expired A and B were held"
            : "FAIL C was not evicted"));
    }
}
