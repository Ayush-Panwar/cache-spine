package lab.u03.steps.s5;

import java.util.List;
import java.util.TreeSet;
import services.Cache;
import strategies.AfterWrite;
import strategies.FifoPolicy;

/** sweep(maxWork), called by hand. What does one unit of work buy? */
public class Sweep {
    static long now = 0;

    public static void main(String[] args) {
        Cache<String, Integer> cache = new Cache<>(8, new FifoPolicy<>(), () -> now, 5,
            new AfterWrite());
        String[] keys = {"A", "B", "C", "D"};
        for (String key : keys) cache.put(key, 1);
        now = 2;
        for (String key : keys) cache.put(key, 2);
        cache.put("L", 0, 0);
        System.out.println("tick 0: put A, B, C, D (time to live 5). tick 2: put them"
            + " again. L never expires.");
        System.out.println("heap: " + cache.audit().get("heap"));
        now = 8;
        System.out.println("tick 8. All four expired at 7. Nobody reads them.");
        String said = "";
        for (int call = 1; call <= 4; call++) {
            int left = cache.sweep(3);
            said += left;
            System.out.printf("sweep(3) = %d   held %-16s pairs left in the heap: %d%n",
                left, new TreeSet<>((List<?>) cache.audit().get("mapKeys")),
                ((List<?>) cache.audit().get("heap")).size());
        }
        System.out.println("VERDICT: " + (said.equals("0220")
            ? "PASS the first sweep spent its work on stale pairs; then 2 and 2 left"
            : "FAIL the four sweeps did not return 0, 2, 2, 0"));
    }
}
