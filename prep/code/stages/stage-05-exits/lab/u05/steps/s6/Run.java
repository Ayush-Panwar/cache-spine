package lab.u05.steps.s6;

import java.lang.reflect.Method;
import models.ManualClock;
import models.RemovalCause;

/**
 * Step 6. Step 5's cache cannot say how often it hit or how many entries left. This
 * step counts, in the one place every exit already passes, and the counts are added
 * up after every operation. Run from the stage root.
 */
public final class Run {
    private static Cache<String, String> cache;
    private static boolean addsUp = true;

    public static void main(String[] args) {
        boolean had = false;
        for (Method method : lab.u05.steps.s5.Cache.class.getDeclaredMethods()) {
            if (method.getName().equals("stats")) had = true;
        }
        System.out.println("step 5's cache has a method stats: " + had);

        System.out.println("step 6: capacity 2, the counters after every operation");
        System.out.println("  operation          inserts  live  left  replaced"
                + "  inserts = live + left");
        ManualClock clock = new ManualClock();
        cache = new CacheBuilder<String, String>().capacity(2).clock(clock).build();
        cache.put("a", "1");
        row("put a");
        cache.put("b", "2");
        row("put b");
        cache.put("c", "3");
        row("put c");
        cache.put("b", "20");
        row("put b again");
        cache.remove("b");
        row("remove b");
        cache.put("t", "9", 5);
        row("put t, to live 5");
        clock.advance(5);
        row("5 ticks pass");
        cache.sweep(10);
        row("sweep");
        cache.put("d", "4");
        row("put d");
        cache.clear();
        row("clear");

        cache.put("a", "1");
        cache.get("a");
        cache.get("a");
        cache.get("a");
        cache.get("z");
        CacheStats stats = cache.stats();
        System.out.println("  then put a, get a three times, get z once");
        System.out.println("  " + stats);
        System.out.println("  hit rate: " + stats.hits + " of "
                + (stats.hits + stats.misses) + " gets = " + stats.hitRate());
        long withReplaced = stats.left() + stats.exits(RemovalCause.REPLACED);
        System.out.println("  had REPLACED been counted as an entry leaving: "
                + stats.inserts + " = " + cache.size() + " + " + withReplaced
                + " would be false");

        boolean right = !had && addsUp && stats.hits == 3 && stats.misses == 1
                && stats.inserts == 6 && stats.left() == 5
                && stats.hitRate() == 0.75;
        System.out.println(right
                ? "VERDICT: PASS  inserts = live + left after each of 10 operations;"
                        + " 3 hits of 4 gets"
                : "VERDICT: FAIL  step 6 did not behave as the page says");
    }

    private static void row(String operation) {
        CacheStats s = cache.stats();
        boolean holds = s.inserts == cache.size() + s.left();
        addsUp &= holds;
        System.out.println(String.format("  %-18s %7d %5d %5d %9d  %s", operation,
                s.inserts, cache.size(), s.left(),
                s.exits(RemovalCause.REPLACED),
                s.inserts + " = " + cache.size() + " + " + s.left()
                        + (holds ? "" : "   BROKEN")));
    }
}
