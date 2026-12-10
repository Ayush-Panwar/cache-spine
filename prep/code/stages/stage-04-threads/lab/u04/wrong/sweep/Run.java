package lab.u04.wrong.sweep;

import lab.u04.steps.Gate;
import lab.u04.steps.Schedules;
import models.ManualClock;
import strategies.LruPolicy;

/**
 * The wrong sweep: every other public method takes the lock, sweep does not. The
 * two schedules of step 5, forced the same way.
 */
public final class Run {
    public static void main(String[] args) throws Exception {
        Gate first = new Gate();
        ManualClock clock1 = new ManualClock();
        Cache<String, Integer> one = cache(first, clock1);
        boolean sound1 = Schedules.writerThenSweeper(first, one::put, one::sweep,
                one::get, one::audit, clock1);
        Gate second = new Gate();
        ManualClock clock2 = new ManualClock();
        Cache<String, Integer> two = cache(second, clock2);
        boolean sound2 = Schedules.sweeperThenWriter(second, two::put, two::sweep,
                two::get, two::audit, clock2);
        System.out.println(!sound1
                ? "VERDICT: PASS  reproduced: the unlocked sweep took k from under "
                        + "the writer"
                : "VERDICT: FAIL  the unlocked sweep survived the schedule the page "
                        + "says breaks it");
    }

    static Cache<String, Integer> cache(Gate gate, ManualClock clock) {
        return new CacheBuilder<String, Integer>().capacity(3).clock(clock)
                .policy(() -> gate.rule(new LruPolicy<>())).expireAfterWrite(5)
                .build();
    }
}
