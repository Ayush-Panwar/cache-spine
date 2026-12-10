package lab.u03.steps.s6;

import java.util.List;
import services.Cache;
import strategies.AfterAccess;
import strategies.AfterWrite;
import strategies.ExpiryPolicy;
import strategies.LruPolicy;

/** The same session under both expiry policies, and what the second one costs. */
public class After {
    static long now = 0;

    static Cache<String, Integer> cache(ExpiryPolicy expiry) {
        now = 0;
        return new Cache<>(3, new LruPolicy<>(), () -> now, 5, expiry);
    }

    static int pairs(Cache<?, ?> cache) {
        return ((List<?>) cache.audit().get("heap")).size();
    }

    public static void main(String[] args) {
        ExpiryPolicy[] both = {new AfterWrite(), new AfterAccess()};
        for (ExpiryPolicy expiry : both) {
            Cache<String, Integer> cache = cache(expiry);
            cache.put("session", 1);
            System.out.println(expiry.getClass().getSimpleName()
                + ", time to live 5. tick 0: put session");
            for (now = 4; now <= 12; now += 4) {
                System.out.printf("  tick %2d: get(session) = %-5s deadline now %s%n", now,
                    cache.get("session"), cache.audit().get("deadlines"));
            }
            now = 20;
            System.out.println("  tick 20: get(session) = " + cache.get("session"));
        }

        System.out.println();
        int most = 0;
        for (ExpiryPolicy expiry : both) {
            Cache<String, Integer> cache = cache(expiry);
            cache.put("session", 1);
            for (now = 1; now <= 1000; now++) cache.get("session");
            now = 1000;
            int before = pairs(cache);
            most = Math.max(most, before);
            int left = cache.sweep(Integer.MAX_VALUE);
            System.out.printf("%-12s 1000 reads, one per tick. Pairs in the heap: %4d."
                + " After a sweep: %d%n", expiry.getClass().getSimpleName() + ":",
                before, pairs(cache));
            if (left != 0) System.out.println("  and it removed " + left + " entries");
        }
        System.out.println("VERDICT: " + (most == 1001
            ? "PASS counted from the last use, 1000 reads left 1001 pairs"
            : "FAIL the heap did not hold 1001 pairs"));
    }
}
