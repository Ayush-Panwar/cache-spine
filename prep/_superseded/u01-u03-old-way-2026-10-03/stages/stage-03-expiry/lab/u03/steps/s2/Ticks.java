package lab.u03.steps.s2;

import services.Cache;
import strategies.LruPolicy;

/** Step 2: the cache reads a clock this program owns, so the program moves time. */
public class Ticks {
    static long now = 0;

    public static void main(String[] args) {
        Cache<String, Integer> cache = new Cache<>(3, new LruPolicy<>(), () -> now);
        cache.put("A", 1, 5);
        System.out.println("tick 0: put A with a time to live of 5");
        long firstMiss = -1;
        for (now = 3; now <= 6; now++) {
            Integer got = cache.get("A");
            if (got == null && firstMiss < 0) firstMiss = now;
            System.out.println("tick " + now + ": get(A) = " + got);
        }
        System.out.println("VERDICT: " + (firstMiss == 5
            ? "PASS the first miss is at tick 5, the deadline"
            : "FAIL the first miss was not at tick 5"));
    }
}
