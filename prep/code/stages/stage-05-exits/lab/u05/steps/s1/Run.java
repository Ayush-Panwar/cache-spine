package lab.u05.steps.s1;

import java.nio.file.Files;
import java.nio.file.Paths;
import java.util.ArrayList;
import java.util.List;
import models.ManualClock;

/**
 * Step 1. Four entries leave the cache of the previous stage in three ways and the
 * caller hears of none. Then the same operations with a listener called where an
 * entry is evicted. Run from the stage root.
 */
public final class Run {
    public static void main(String[] args) throws Exception {
        System.out.println("the cache of the previous stage, capacity 2");
        ManualClock clock = new ManualClock();
        lab.u05.steps.s0.Cache<String, String> old =
                new lab.u05.steps.s0.CacheBuilder<String, String>()
                        .capacity(2).clock(clock).build();
        old.put("a", "1");
        old.put("b", "2");
        old.put("c", "3");
        System.out.println("  put a, put b, put c           holds " + old.keys());
        old.put("t", "9", 5);
        System.out.println("  put t, to live 5 ticks        holds " + old.keys());
        clock.advance(5);
        System.out.println("  5 ticks pass, get t -> " + old.get("t")
                + "    holds " + old.keys());
        old.put("u", "9", 5);
        clock.advance(5);
        System.out.println("  put u, 5 ticks pass, sweep -> " + old.sweep(10)
                + " holds " + old.keys());
        int left = 5 - old.size();
        System.out.println("  new keys stored 5, still held " + old.size()
                + ", so " + left + " entries left");
        System.out.println("  the caller was told of: 0 (there is nothing to tell"
                + " it with)");

        int byHand = 0;
        for (String line : Files.readAllLines(
                Paths.get("lab/u05/steps/s0/Cache.java"))) {
            if (line.contains("map.remove(")) byHand++;
        }
        System.out.println("  places in its Cache.java that take an entry out of"
                + " the map: " + byHand);

        System.out.println("step 1: a listener, called where an entry is evicted");
        ManualClock clock1 = new ManualClock();
        List<String> heard = new ArrayList<>();
        Cache<String, String> cache = new CacheBuilder<String, String>()
                .capacity(2).clock(clock1)
                .listener(event -> heard.add(event.toString()))
                .build();
        cache.put("a", "1");
        cache.put("b", "2");
        cache.put("c", "3");
        cache.put("t", "9", 5);
        clock1.advance(5);
        cache.get("t");
        cache.put("u", "9", 5);
        clock1.advance(5);
        cache.sweep(10);
        System.out.println("  the same operations; the listener heard " + heard);
        System.out.println("  entries that left: " + (5 - cache.size())
                + ", told: " + heard.size());

        boolean right = left == 4 && byHand == 3 && heard.size() == 2
                && heard.get(0).equals("a=1") && heard.get(1).equals("b=2");
        System.out.println(right
                ? "VERDICT: PASS  4 left: 2 evictions told, 2 expiries not; 3 places"
                        + " remove by hand"
                : "VERDICT: FAIL  step 1 did not behave as the page says");
    }
}
