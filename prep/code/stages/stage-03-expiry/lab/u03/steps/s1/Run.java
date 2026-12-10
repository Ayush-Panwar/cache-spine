package lab.u03.steps.s1;

import models.ManualClock;
import strategies.LruPolicy;

/**
 * Step 1. An entry with a time to live is returned before its deadline and not at
 * it; an entry with none never expires. The clock is moved by hand, so nothing here
 * waits. The last block is what this step cannot do: an expired entry that nobody
 * reads is still held.
 */
public final class Run {
    public static void main(String[] args) {
        ManualClock clock = new ManualClock();
        Cache<String, String> cache = new Cache<>(3, new LruPolicy<>(), clock);
        System.out.println("capacity 3, the clock moved by hand, starting at tick 0");
        cache.put("a", "1", 10);
        cache.put("b", "2", 30);
        cache.put("c", "3");
        System.out.println("  put a for 10 ticks, put b for 30, put c with no time "
                + "to live");
        clock.advance(9);
        String at9 = cache.get("a");
        System.out.println("  tick 9:  get a -> " + at9);
        clock.advance(1);
        String at10 = cache.get("a");
        System.out.println("  tick 10: get a -> " + at10 + "   size " + cache.size());
        System.out.println("  tick 10: get b -> " + cache.get("b") + ", get c -> "
                + cache.get("c"));
        clock.advance(1_000_000);
        String lateB = cache.get("b");
        String lateC = cache.get("c");
        System.out.println("  a million ticks later: get b -> " + lateB
                + ", get c -> " + lateC);

        System.out.println("an entry nobody reads: put d for 5 ticks, 5 ticks pass, "
                + "no get");
        cache.put("d", "4", 5);
        clock.advance(5);
        int held = cache.size();
        System.out.println("  size " + held + "   keys " + cache.keys()
                + "   d is dead and still held");

        boolean right = "1".equals(at9) && at10 == null && lateB == null
                && "3".equals(lateC) && held == 2;
        System.out.println(right
                ? "VERDICT: PASS  a returned at tick 9, not at 10; c never expired; "
                        + "d, dead, still held: size " + held
                : "VERDICT: FAIL  the deadline was not kept as the page says");
    }
}
