package lab.u09.drivers;

import lab.u09.steps.Out;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Random;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import lab.oracle.Invariants;
import models.ManualClock;
import services.Cache;
import services.CacheBuilder;

/**
 * The finished stage: dependencies against each concern the cache already had.
 * Five meetings, each forced, each one line or two of what was seen. Nothing here
 * is timed: the threads are held and released by latches, and the last meeting
 * prints only what does not depend on how the threads interleaved.
 */
public final class Interactions {
    private static int held;

    public static void main(String[] args) throws Exception {
        exits();
        expiry();
        loader();
        budget();
        threads();
        Out.line(held == 5
                ? "VERDICT: PASS  5 of 5 meetings went as the page says"
                : "VERDICT: FAIL  " + held + " of 5 meetings went as the page "
                        + "says");
    }

    /** One remove at the top of a chain of six: every exit through the funnel. */
    private static void exits() {
        List<String> heard = new ArrayList<>();
        Cache<String, Integer> cache = new CacheBuilder<String, Integer>()
                .capacity(10).listener(event -> heard.add(event.toString()))
                .build();
        for (int i = 0; i < 6; i++) cache.put("k" + i, i);
        for (int i = 1; i < 6; i++) cache.addDependency("k" + i, "k" + (i - 1));
        cache.remove("k0");
        long dependency = heard.stream().filter(e -> e.startsWith("DEPENDENCY"))
                .count();
        boolean once = heard.size() == 6 && dependency == 5 && cache.size() == 0
                && cache.audit().undelivered == 0
                && cache.audit().parents.isEmpty()
                && Invariants.check(cache.audit()).isEmpty();
        Out.line(10, "exits     remove k0, the top of a chain of 6: told "
                + heard.size() + " times, " + dependency + " with the cause "
                + "DEPENDENCY; " + cache.size() + " entries and "
                + cache.audit().parents.size() + " edges left; the sheet: "
                + Invariants.check(cache.audit()));
        if (once) held++;
    }

    /** A parent with a deadline, a child without one. */
    private static void expiry() {
        List<String> heard = new ArrayList<>();
        ManualClock clock = new ManualClock();
        Cache<String, Integer> cache = new CacheBuilder<String, Integer>()
                .capacity(10).clock(clock)
                .listener(event -> heard.add(event.toString())).build();
        cache.put("rate", 5, 10);
        cache.put("quote", 500);
        cache.addDependency("quote", "rate");
        clock.advance(10);
        Integer early = cache.peek("quote");
        int toldEarly = heard.size();
        cache.sweep(16);
        Integer late = cache.peek("quote");
        Out.line(10, "expiry    rate expires at tick 10, quote is computed "
                + "from it and has no deadline. At tick 10, before anything "
                + "touched rate: quote reads as " + early + ", told " + toldEarly);
        Out.line(10, "          after one sweep: quote reads as " + late
                + ", told " + heard);
        if (early != null && early == 500 && toldEarly == 0 && late == null
                && heard.equals(List.of("EXPIRED rate=5", "DEPENDENCY quote=500"))) {
            held++;
        }
    }

    /**
     * Recompute is a load. The loader of total is held inside its first call
     * until another thread has finished a put of tax on the same cache.
     */
    private static void loader() throws Exception {
        List<String> loads = Collections.synchronizedList(new ArrayList<>());
        List<Cache<String, Integer>> self = new ArrayList<>();
        CountDownLatch inside = new CountDownLatch(1);
        CountDownLatch go = new CountDownLatch(1);
        boolean[] released = {false};
        Cache<String, Integer> cache = new CacheBuilder<String, Integer>()
                .capacity(10).recomputeDependents()
                .loader(key -> {
            Cache<String, Integer> c = self.get(0);
            int value = c.get("price") + c.get("tax");
            if (inside.getCount() == 1) {
                inside.countDown();
                released[0] = go.await(5, TimeUnit.SECONDS);
            }
            loads.add(key + "=" + value + " by "
                    + Thread.currentThread().getName());
            return value;
        })
                .build();
        self.add(cache);
        cache.put("price", 100);
        cache.put("tax", 18);
        cache.put("total", 118);
        cache.addDependency("total", "price");
        cache.addDependency("total", "tax");
        Thread writer = new Thread(() -> cache.put("price", 200), "writer-1");
        writer.start();
        boolean entered = inside.await(5, TimeUnit.SECONDS);
        // writer-1 is now inside the loader. If it held the lock, this put
        // would wait for it, and it waits for this put: nobody would move.
        Thread second = new Thread(() -> cache.put("tax", 20), "writer-2");
        second.start();
        second.join(5000);
        boolean answered = !second.isAlive();
        go.countDown();
        writer.join(5000);
        second.join(5000);
        Out.line(10, "loader    writer-1 puts price=200 and is held inside "
                + "the loader of total; writer-2 puts tax=20 meanwhile: "
                + (answered ? "answered" : "BLOCKED"));
        Out.line(10, "          loads: " + loads + "; total reads as "
                + cache.peek("total") + "; price + tax is 220");
        if (entered && answered && released[0] && loads.size() == 2
                && loads.get(1).equals("total=220 by writer-1")
                && cache.peek("total") == 220) {
            held++;
        }
    }

    /** A victim's family is counted before anything leaves. */
    private static void budget() {
        List<String> heard = new ArrayList<>();
        Cache<String, Integer> cache = new CacheBuilder<String, Integer>()
                .capacity(4).listener(event -> heard.add(event.toString()))
                .build();
        cache.put("price", 100);
        cache.put("total", 118);
        cache.put("invoice", 128);
        cache.put("other", 1);
        cache.addDependency("total", "price");
        cache.addDependency("invoice", "total");
        cache.put("x", 2);
        Out.line(10, "budget    4 slots, all taken; price is the coldest "
                + "and two entries hang from it. put x: keys " + cache.keys()
                + ", told " + heard);
        boolean family = cache.keys().equals(List.of("other", "x"))
                && heard.size() == 3;

        heard.clear();
        Cache<String, String> weighed = new CacheBuilder<String, String>()
                .capacity(10).weigher((key, value) -> value.length())
                .listener(event -> heard.add(event.toString())).build();
        weighed.put("price", "ppp");
        weighed.put("total", "ttt");
        weighed.addDependency("total", "price");
        weighed.put("total", "tttttttt");
        Out.line(10, "          10 bytes; price 3, total 3 from price; "
                + "total grows to 8: rejected " + weighed.stats().rejected
                + ", told " + heard + ", keys " + weighed.keys()
                + ", total reads as " + weighed.peek("total"));
        if (family && weighed.stats().rejected == 1 && heard.isEmpty()
                && "ttt".equals(weighed.peek("total"))) {
            held++;
        }
    }

    /** Four threads on one cache: puts, removes, reads, and edges at random. */
    private static void threads() throws Exception {
        final int threads = 4;
        final int each = 20000;
        Cache<Integer, Integer> cache = new CacheBuilder<Integer, Integer>()
                .capacity(12).build();
        CountDownLatch start = new CountDownLatch(1);
        List<Thread> all = new ArrayList<>();
        List<String> thrown = Collections.synchronizedList(new ArrayList<>());
        for (int t = 0; t < threads; t++) {
            final long seed = 900 + t;
            Thread thread = new Thread(() -> {
                Random random = new Random(seed);
                try {
                    start.await();
                    for (int i = 0; i < each; i++) {
                        int key = random.nextInt(16);
                        int op = random.nextInt(10);
                        if (op < 4) cache.put(key, i);
                        else if (op < 5) cache.remove(key);
                        else if (op < 7) cache.get(key);
                        else {
                            try {
                                cache.addDependency(key, random.nextInt(16));
                            } catch (IllegalStateException refused) {
                                // a cycle, or an entry that is not there
                            }
                        }
                    }
                } catch (Throwable problem) {
                    thrown.add(problem.toString());
                }
            });
            all.add(thread);
            thread.start();
        }
        start.countDown();
        for (Thread thread : all) thread.join();
        List<String> sheet = Invariants.check(cache.audit());
        Out.line(10, "threads   " + threads + " threads, " + each
                + " operations each, on 16 keys in 12 slots: thrown " + thrown
                + "; the sheet at the end: " + sheet);
        if (thrown.isEmpty() && sheet.isEmpty()) held++;
    }
}
