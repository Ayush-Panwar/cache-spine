//@file 7
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.atomic.AtomicInteger;
import models.ManualClock;
import services.Cache;
import services.CacheBuilder;

/**
 * A get that loads: one load per key however many ask, a load that fails, an
 * absence remembered, a load overtaken.
 */
public class LoadingMain {
    public static void main(String[] args) throws Exception {
        AtomicInteger calls = new AtomicInteger();
        Cache<String, String> cache = new CacheBuilder<String, String>()
                .capacity(10)
                .loader(key -> {
                    calls.incrementAndGet();
                    return "value of " + key;
                })
                .build();

        System.out.println("a miss loads, a hit does not");
        System.out.println("  get a -> " + cache.get("a") + ", get a -> "
                + cache.get("a") + "   loader calls: " + calls.get());

        System.out.println("8 threads miss the same key at the same moment");
        AtomicInteger slowCalls = new AtomicInteger();
        CountDownLatch inLoader = new CountDownLatch(1);
        CountDownLatch release = new CountDownLatch(1);
        Cache<String, String> shared = new CacheBuilder<String, String>()
                .capacity(10)
                .loader(key -> {
                    slowCalls.incrementAndGet();
                    inLoader.countDown();
                    release.await();
                    return "loaded";
                })
                .build();
        List<String> answers = new ArrayList<>();
        Thread[] threads = new Thread[8];
        for (int t = 0; t < threads.length; t++) {
            threads[t] = new Thread(() -> {
                String value = shared.get("k");
                synchronized (answers) {
                    answers.add(value);
                }
            });
            threads[t].start();
        }
        inLoader.await();
        while (waiting(threads) < 7) Thread.sleep(1);
        release.countDown();
        for (Thread thread : threads) thread.join();
        System.out.println("  loader calls: " + slowCalls.get()
                + ", threads answered \"loaded\": " + answers.stream()
                .filter("loaded"::equals).count());

        System.out.println("a load that fails");
        Cache<String, String> failing = new CacheBuilder<String, String>()
                .capacity(10)
                .loader(key -> {
                    throw new java.io.IOException("database down");
                })
                .build();
        try {
            failing.get("a");
        } catch (IllegalStateException failed) {
            System.out.println("  get a threw: " + failed.getMessage() + " ("
                    + failed.getCause().getMessage() + "); stored: "
                    + failing.size() + ", failures counted: "
                    + failing.stats().loadFailures);
        }

        System.out.println("the loader finds nothing, and that is remembered for "
                + "10 ticks");
        ManualClock clock = new ManualClock();
        AtomicInteger asked = new AtomicInteger();
        Cache<String, String> negative = new CacheBuilder<String, String>()
                .capacity(10)
                .clock(clock)
                .rememberAbsent(10)
                .loader(key -> {
                    asked.incrementAndGet();
                    return null;
                })
                .build();
        System.out.println("  get x -> " + negative.get("x") + ", get x -> "
                + negative.get("x") + "   loader calls: " + asked.get()
                + ", containsKey x -> " + negative.containsKey("x"));
        clock.advance(10);
        negative.get("x");
        System.out.println("  10 ticks later, get x again                loader "
                + "calls: " + asked.get());

        System.out.println("a write lands while the load is running");
        List<Cache<String, String>> self = new ArrayList<>();
        Cache<String, String> raced = new CacheBuilder<String, String>()
                .capacity(10)
                .loader(key -> {
                    self.get(0).put(key, "written during the load");
                    return "loaded, and already old";
                })
                .build();
        self.add(raced);
        String answer = raced.get("k");
        System.out.println("  the get returned: " + answer);
        System.out.println("  the cache holds:  " + raced.peek("k")
                + "   the loaded value was not stored over the newer write");

        System.out.println("no loader: a miss is a miss");
        Cache<String, String> plain = new Cache<>(2);
        System.out.println("  get a -> " + plain.get("a"));
    }

    private static int waiting(Thread[] threads) {
        int count = 0;
        for (Thread thread : threads) {
            if (thread.getState() == Thread.State.WAITING) count++;
        }
        return count;
    }
}
