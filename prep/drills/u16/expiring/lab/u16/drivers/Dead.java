package lab.u16.drivers;

import models.ManualClock;
import services.Cache;
import services.CacheBuilder;

/**
 * What size() says about entries that have expired, on a cache with a time to live
 * and no capacity: straight after they expire, after one write, and after a sweep.
 * run-all.sh writes what this prints to lab/u16/runs/dead.txt.
 */
public class Dead {
    public static void main(String[] args) {
        ManualClock clock = new ManualClock();
        Cache<Integer, Long> cache = new CacheBuilder<Integer, Long>()
                .expireAfterWrite(10).clock(clock).build();
        for (int i = 0; i < 40; i++) cache.put(i, 1L);
        System.out.println("tick 0   40 keys put, each live for 10 ticks");
        System.out.println("         size() " + cache.size());

        clock.advance(10);
        int stale = cache.size();
        boolean hidden = cache.peek(7) == null;
        int afterRead = cache.size();
        System.out.println("tick 10  every one of them has expired");
        System.out.println("         size() " + stale
                + "    nobody has looked, so nobody has left");
        System.out.println("         peek(7) is null: " + hidden + "; size() "
                + afterRead + "    a read clears the one it looked at");

        cache.put(100, 1L);
        int afterWrite = cache.size();
        System.out.println("         put(100): size() " + afterWrite
                + "    a write clears at most 16 of the dead, then adds 1");

        int swept = cache.sweep(Integer.MAX_VALUE);
        int afterSweep = cache.size();
        System.out.println("         sweep: " + swept + " cleared; size() "
                + afterSweep + "    the live count");

        boolean ok = stale == 40 && hidden && afterRead == 39 && afterWrite == 24
                && swept == 23 && afterSweep == 1;
        System.out.println(ok
                ? "VERDICT: PASS  size() said " + stale + ", " + afterRead + " and "
                        + afterWrite + " with at most 1 key live; after a sweep, "
                        + afterSweep
                : "VERDICT: FAIL  size() did not behave as the page says");
    }
}
