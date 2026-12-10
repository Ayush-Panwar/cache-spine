package lab.u05.drivers;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import models.ManualClock;
import services.Cache;
import services.CacheBuilder;

/**
 * An entry expires and nobody reads it. When is the listener told, and on which
 * thread? Four caches, one entry each, the same deadline; what differs is the next
 * thing that happens. The fourth waits for the sweeper thread on a latch, not on a
 * clock. Run from the stage root.
 */
public final class Unread {
    private static final List<String> heard =
            Collections.synchronizedList(new ArrayList<>());

    public static void main(String[] args) throws Exception {
        Thread.currentThread().setName("caller");
        System.out.println("one entry, t, to live 5 ticks; 5 ticks pass and nobody"
                + " reads it");

        ManualClock clock = new ManualClock();
        Cache<String, String> cache = fresh(clock, 0);
        clock.advance(5);
        System.out.println("  straight after the deadline: heard " + heard
                + ", size " + cache.size() + ", stats " + cache.stats().left()
                + " left");
        boolean silent = heard.isEmpty() && cache.size() == 1;

        cache.put("x", "1");
        String byWrite = take("then a put of another key, x");

        clock = new ManualClock();
        cache = fresh(clock, 0);
        clock.advance(5);
        cache.get("t");
        String byRead = take("then a get of t itself (it returns null)");

        clock = new ManualClock();
        cache = fresh(clock, 0);
        clock.advance(5);
        cache.sweep(10);
        String bySweep = take("then a sweep called by the caller");

        clock = new ManualClock();
        CountDownLatch told = new CountDownLatch(1);
        Cache<String, String> swept = new CacheBuilder<String, String>()
                .capacity(10).clock(clock).sweepEvery(5)
                .listener(event -> {
                    heard.add(event + " on thread "
                            + Thread.currentThread().getName());
                    told.countDown();
                })
                .build();
        swept.put("t", "9", 5);
        clock.advance(5);
        told.await(10, TimeUnit.SECONDS);
        swept.close();
        String bySweeper = take("then nothing from the caller; the cache was built"
                + " with a sweeper");

        boolean right = silent
                && byWrite.equals("[EXPIRED t=9 on thread caller]")
                && byRead.equals(byWrite) && bySweep.equals(byWrite)
                && bySweeper.equals("[EXPIRED t=9 on thread cache-sweeper]");
        System.out.println(right
                ? "VERDICT: PASS  told once each time: 3 times on the caller's"
                        + " thread, 1 on the sweeper's"
                : "VERDICT: FAIL  the expiry was not told as the page says");
    }

    private static Cache<String, String> fresh(ManualClock clock, long sweepEvery) {
        Cache<String, String> cache = new CacheBuilder<String, String>()
                .capacity(10).clock(clock)
                .listener(event -> heard.add(event + " on thread "
                        + Thread.currentThread().getName()))
                .build();
        cache.put("t", "9", 5);
        return cache;
    }

    private static String take(String what) {
        String said = heard.toString();
        System.out.println("  " + what);
        System.out.println("    heard " + said);
        heard.clear();
        return said;
    }
}
