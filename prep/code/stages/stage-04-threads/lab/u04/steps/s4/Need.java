package lab.u04.steps.s4;

import lab.u04.steps.Schedules;
import models.ManualClock;

/**
 * What step 4's cache cannot do: let go of an expired entry that nobody touches.
 * Stage 3 clears the expired on a read of that key and on any write. With neither,
 * they stay.
 */
public final class Need {
    public static void main(String[] args) throws Exception {
        ManualClock clock = new ManualClock();
        Cache<String, Integer> cache = new CacheBuilder<String, Integer>()
                .capacity(100).clock(clock).build();
        int held = Schedules.unread(cache::put, clock, cache::size, 300);
        System.out.println(held == 50
                ? "VERDICT: PASS  reproduced: all 50 expired entries are still held, "
                        + "with no call to clear them"
                : "VERDICT: FAIL  " + held + " held; the page says 50");
    }
}
