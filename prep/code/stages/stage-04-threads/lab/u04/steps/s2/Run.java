package lab.u04.steps.s2;

import lab.u04.steps.Gate;
import lab.u04.steps.Schedules;
import models.ManualClock;
import strategies.ExpireAfterWrite;
import strategies.LruPolicy;

/**
 * Step 2. One lock around every public body. The two schedules of step 1 again,
 * forced the same way, and then eight threads with nothing forced.
 */
public final class Run {
    public static void main(String[] args) throws Exception {
        Gate first = new Gate();
        Cache<String, Integer> one = cache(first);
        boolean sound1 = Schedules.overfill(first, one::put, one::audit);
        Gate second = new Gate();
        Cache<String, Integer> two = cache(second);
        boolean sound2 = Schedules.sameVictim(second, two::put, two::audit);
        Cache<Integer, Integer> wide = new Cache<>(32);
        boolean sound3 = Schedules.hammer(wide::get, wide::put, wide::audit);
        System.out.println(sound1 && sound2 && sound3
                ? "VERDICT: PASS  with the lock the second thread waits; nothing "
                        + "throws; the sheet holds"
                : "VERDICT: FAIL  the locked cache did not hold");
    }

    static Cache<String, Integer> cache(Gate gate) {
        return new CacheBuilder<String, Integer>().capacity(3)
                .clock(new ManualClock())
                .policy(() -> gate.rule(new LruPolicy<>())).expireAfterWrite(100)
                .expiry(gate.expiry(new ExpireAfterWrite())).build();
    }
}
