import java.util.HashSet;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;
import models.ManualClock;
import services.Cache;
import services.CacheBuilder;

/**
 * Grades a rebuilt stage four through what a caller can see and nothing else: the
 * constructors, get, put, size, keys, putIfAbsent, replace, compute, close and the
 * builder's sweepEvery. Eight checks; it stops at the first one that does not hold
 * and says which. A check that waits gives up after a few seconds and says so.
 */
public final class Grade {
    private static int passed;

    public static void main(String[] args) {
        try {
            run();
            System.out.println("VERDICT: PASS  " + passed + " of 8 checks");
        } catch (Wrong wrong) {
            System.out.println("  NOT YET  " + wrong.getMessage());
            System.out.println("VERDICT: FAIL  " + passed + " of 8 checks; stopped at "
                    + "the first that did not hold");
        } catch (Exception thrown) {
            System.out.println("  NOT YET  the cache threw " + thrown);
            System.out.println("VERDICT: FAIL  " + passed + " of 8 checks; stopped at "
                    + "the first that did not hold");
        }
        // a thread a failed check left waiting must not keep the grader open
        System.exit(0);
    }

    private static final class Wrong extends RuntimeException {
        Wrong(String message) {
            super(message);
        }
    }

    private interface Body {
        void run(int thread) throws Exception;
    }

    private static void check(String name, boolean holds, String otherwise) {
        if (!holds) throw new Wrong(name + ": " + otherwise);
        passed++;
        System.out.println("  ok  " + name);
    }

    /** Run the body on that many threads at once. False if any threw or hung. */
    private static boolean together(int threads, Body body) throws Exception {
        CountDownLatch start = new CountDownLatch(1);
        AtomicInteger threw = new AtomicInteger();
        Thread[] all = new Thread[threads];
        for (int t = 0; t < threads; t++) {
            int id = t;
            all[t] = new Thread(() -> {
                try {
                    start.await();
                    body.run(id);
                } catch (Throwable problem) {
                    threw.incrementAndGet();
                }
            });
            all[t].setDaemon(true);
            all[t].start();
        }
        start.countDown();
        for (Thread thread : all) {
            thread.join(20_000);
            if (thread.isAlive()) return false;
        }
        return threw.get() == 0;
    }

    private static void run() throws Exception {
        Cache<String, Integer> small = new Cache<>(2);
        small.put("a", 1);
        small.put("b", 2);
        small.get("a");
        small.put("c", 3);
        check("stage three still holds: least recently used leaves",
                small.get("b") == null && small.get("a") == 1 && small.size() == 2,
                "after put a, put b, get a, put c at capacity 2, b should be gone");

        Cache<String, Integer> cache = new Cache<>(4);
        Integer first = cache.putIfAbsent("k", 1);
        Integer second = cache.putIfAbsent("k", 2);
        check("putIfAbsent stores once and answers with the value already there",
                first == null && second != null && second == 1 && cache.get("k") == 1,
                "first call answered " + first + ", second " + second + ", k = "
                        + cache.get("k"));

        boolean missing = cache.replace("missing", 9);
        boolean there = cache.replace("k", 7);
        check("replace stores only when the key is held",
                !missing && cache.get("missing") == null && there
                        && cache.get("k") == 7 && cache.size() == 1,
                "replace(missing) -> " + missing + ", replace(k) -> " + there
                        + ", size " + cache.size());

        Integer made = cache.compute("new", (key, old) -> old == null ? 100 : old + 1);
        Integer raised = cache.compute("new", (key, old) -> old == null ? 100 : old + 1);
        check("compute hands the function the value, or null, and stores its answer",
                made == 100 && raised == 101 && cache.get("new") == 101,
                "answers " + made + " then " + raised + ", held " + cache.get("new"));

        Cache<Integer, Integer> wide = new Cache<>(3000);
        boolean ran = together(6, t -> {
            for (int i = 0; i < 500; i++) wide.put(t * 1000 + i, t);
        });
        boolean all = ran && wide.size() == 3000;
        for (int t = 0; all && t < 6; t++) {
            for (int i = 0; all && i < 500; i++) {
                all = Integer.valueOf(t).equals(wide.get(t * 1000 + i));
            }
        }
        Cache<Integer, Integer> full = new Cache<>(32);
        boolean quiet = together(8, t -> {
            for (int i = 0; i < 20_000; i++) {
                int key = (i * 31 + t * 17) % 64;
                if (i % 3 == 0) full.get(key); else full.put(key, i);
            }
        });
        List<Integer> keys = quiet ? full.keys() : List.of();
        check("6 threads put 3,000 keys and all are there; 8 threads leave it sound",
                all && quiet && full.size() == 32 && keys.size() == 32
                        && new HashSet<>(keys).size() == 32,
                "a put was lost, a thread threw or hung, or size and keys() disagree");

        Cache<String, Integer> once = new Cache<>(4);
        AtomicInteger winners = new AtomicInteger();
        once.put("n", 0);
        boolean counted = together(8, t -> {
            if (once.putIfAbsent("k", t) == null) winners.incrementAndGet();
            for (int i = 0; i < 2_000; i++) once.compute("n", (key, old) -> old + 1);
        });
        check("8 threads: one putIfAbsent goes in; 16,000 computes are all kept",
                counted && winners.get() == 1 && once.get("n") == 16_000,
                winners.get() + " putIfAbsent calls went in; the counter says "
                        + once.get("n"));

        Cache<String, Integer> open = new Cache<>(4);
        open.put("n", 0);
        CountDownLatch in = new CountDownLatch(1);
        CountDownLatch go = new CountDownLatch(1);
        AtomicInteger calls = new AtomicInteger();
        Thread slow = new Thread(() -> open.compute("n", (key, old) -> {
            if (calls.incrementAndGet() == 1) {
                in.countDown();
                try {
                    go.await(5, TimeUnit.SECONDS);
                } catch (InterruptedException stop) {
                    Thread.currentThread().interrupt();
                }
            }
            return old + 1;
        }));
        slow.setDaemon(true);
        slow.start();
        in.await(5, TimeUnit.SECONDS);
        Thread other = new Thread(() -> open.put("n", 10));
        other.setDaemon(true);
        other.start();
        other.join(2_000);
        boolean free = !other.isAlive();
        go.countDown();
        slow.join(5_000);
        check("compute's function runs outside the lock, and runs again if overtaken",
                free && !slow.isAlive() && calls.get() == 2 && open.get("n") == 11,
                free ? "a put landed during the function; the function ran "
                        + calls.get() + " times and n is " + open.get("n")
                        + " (11 expected)"
                        : "a put from another thread waited for the function to end");

        ManualClock clock = new ManualClock();
        Cache<String, Integer> swept = new CacheBuilder<String, Integer>()
                .capacity(100).clock(clock).sweepEvery(5).build();
        for (int i = 0; i < 50; i++) swept.put("k" + i, i, 5);
        clock.advance(10);
        long deadline = System.currentTimeMillis() + 5_000;
        while (swept.size() > 0 && System.currentTimeMillis() < deadline) {
            Thread.sleep(10);
        }
        int left = swept.size();
        swept.close();
        check("sweepEvery clears 50 expired entries nobody reads; close() returns",
                left == 0, left + " of 50 still held after 5 seconds");
    }
}
