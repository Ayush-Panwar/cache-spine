package lab.u04.steps.s3;

import lab.u04.steps.Gate;
import lab.u04.steps.Schedules;
import models.ManualClock;
import strategies.ExpireAfterWrite;
import strategies.LruPolicy;

/**
 * Step 3. The check and the act inside the cache, in one hold of the lock:
 * putIfAbsent and replace, both over the one private write path.
 */
public final class Run {
    public static void main(String[] args) throws Exception {
        Gate gate = new Gate();
        Cache<String, Integer> cache = new CacheBuilder<String, Integer>()
                .capacity(3).clock(new ManualClock())
                .policy(() -> gate.rule(new LruPolicy<>())).expireAfterWrite(100)
                .expiry(gate.expiry(new ExpireAfterWrite())).build();
        int forced = Schedules.putIfAbsentForced(gate, cache::putIfAbsent);
        int free = Schedules.putIfAbsentFree(cache::putIfAbsent);
        System.out.println("replace stores only when the key is there");
        boolean missing = cache.replace("missing", 1);
        boolean there = cache.replace("k", 7);
        System.out.println("  replace(missing, 1) -> " + missing + ", get(missing) = "
                + cache.get("missing") + "; replace(k, 7) -> " + there + ", get(k) = "
                + cache.get("k"));
        boolean right = forced == 1 && free == 1 && !missing && there
                && cache.get("k") == 7 && cache.get("missing") == null;
        System.out.println(right
                ? "VERDICT: PASS  1 value went in of 2 forced and 1 of 8 free; "
                        + "replace refused the missing key"
                : "VERDICT: FAIL  putIfAbsent or replace is not one step");
    }
}
