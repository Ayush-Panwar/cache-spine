package lab.u16.drivers;

import models.ManualClock;
import services.Cache;
import services.CacheBuilder;
import strategies.ExpiryPolicy;

/**
 * The follow-up "the count must end ten ticks after the FIRST hit, whatever comes
 * later": the same three hits under the rule the cache has (a write starts the time
 * again) and under one new expiry rule (an update keeps the deadline). No file of
 * the cache changes. run-all.sh writes what this prints to lab/u16/runs/window.txt.
 */
public class Window {
    /** A deadline set once, when the key is created. A later write keeps it. */
    static final class FromFirstWrite implements ExpiryPolicy {
        public long afterCreate(long now, long ttl) {
            return now + ttl;
        }

        public long afterUpdate(long now, long ttl, long current) {
            return current;
        }

        public long afterRead(long now, long ttl, long current) {
            return current;
        }
    }

    public static void main(String[] args) {
        long[] sliding = hits(false);
        long[] fixed = hits(true);
        System.out.println("hits at tick 0, 6 and 12; time to live 10");
        System.out.println("                             count after each hit");
        System.out.println("  a write starts the time again   " + sliding[0] + "  "
                + sliding[1] + "  " + sliding[2]);
        System.out.println("  the deadline of the first hit   " + fixed[0] + "  "
                + fixed[1] + "  " + fixed[2]);
        boolean ok = sliding[2] == 3 && fixed[0] == 1 && fixed[1] == 2
                && fixed[2] == 1;
        System.out.println(ok
                ? "VERDICT: PASS  the third hit counts " + sliding[2]
                        + " under the first rule and " + fixed[2]
                        + " under the second"
                : "VERDICT: FAIL  the two rules did not count as the page says");
    }

    private static long[] hits(boolean fromFirst) {
        ManualClock clock = new ManualClock();
        CacheBuilder<String, Long> builder = new CacheBuilder<String, Long>()
                .expireAfterWrite(10).clock(clock);
        if (fromFirst) builder.expiry(new FromFirstWrite());
        Cache<String, Long> cache = builder.build();
        long[] counts = new long[3];
        for (int i = 0; i < 3; i++) {
            counts[i] = cache.compute("k", (k, c) -> c == null ? 1L : c + 1);
            clock.advance(6);
        }
        return counts;
    }
}
