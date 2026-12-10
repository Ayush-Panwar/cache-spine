package lab.u04.steps.s1;

import lab.u04.steps.Gate;
import lab.u04.steps.Schedules;
import models.ManualClock;
import strategies.ExpireAfterWrite;
import strategies.LruPolicy;

/**
 * Step 1. Stage 3's cache as it stands, used by two threads. Two schedules, each
 * forced: one thread is stopped in the middle of its put, the other runs.
 */
public final class Run {
    public static void main(String[] args) throws Exception {
        Gate first = new Gate();
        Cache<String, Integer> one = cache(first);
        boolean sound1 = Schedules.overfill(first, one::put, one::audit);
        Gate second = new Gate();
        Cache<String, Integer> two = cache(second);
        boolean sound2 = Schedules.sameVictim(second, two::put, two::audit);
        System.out.println(!sound1 && !sound2
                ? "VERDICT: PASS  reproduced: both schedules break stage 3's cache, "
                        + "one silently"
                : "VERDICT: FAIL  stage 3's cache survived a schedule the page says "
                        + "breaks it");
    }

    static Cache<String, Integer> cache(Gate gate) {
        return new CacheBuilder<String, Integer>().capacity(3)
                .clock(new ManualClock())
                .policy(() -> gate.rule(new LruPolicy<>())).expireAfterWrite(100)
                .expiry(gate.expiry(new ExpireAfterWrite())).build();
    }
}
