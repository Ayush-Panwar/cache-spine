//@file 4
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.atomic.AtomicInteger;
import models.Audit;
import services.Cache;
import services.CacheBuilder;

/**
 * One lock inside the cache. Every line printed here is a verdict, not a count that
 * depends on timing.
 */
public class ThreadsMain {
    private static final int THREADS = 8;

    public static void main(String[] args) throws Exception {
        System.out.println("8 threads, 20,000 gets and puts each, 64 keys, "
                + "capacity 32");
        Cache<Integer, Integer> cache = new Cache<>(32);
        together(t -> {
            for (int i = 0; i < 20_000; i++) {
                int key = (i * 31 + t * 17) % 64;
                if (i % 3 == 0) cache.get(key); else cache.put(key, i);
            }
        });
        Audit<Integer> audit = cache.audit();
        boolean sound = audit.index.size() == 32 && audit.order.size() == 32
                && audit.order.containsAll(audit.index);
        System.out.println("  the map and the order hold the same 32 keys: "
                + (sound ? "yes" : "NO"));

        System.out.println("putIfAbsent from 8 threads on one key");
        Cache<String, Integer> once = new Cache<>(4);
        AtomicInteger winners = new AtomicInteger();
        together(t -> {
            if (once.putIfAbsent("k", t) == null) winners.incrementAndGet();
        });
        System.out.println("  threads that stored their value: " + winners.get());

        System.out.println("compute: 8 threads add 1 to one counter, 2,000 times "
                + "each");
        Cache<String, Integer> counter = new Cache<>(4);
        counter.put("n", 0);
        together(t -> {
            for (int i = 0; i < 2_000; i++) {
                counter.compute("n", (key, value) -> value + 1);
            }
        });
        System.out.println("  the counter: " + counter.get("n"));

        System.out.println("replace only when the key is there");
        System.out.println("  replace missing -> " + counter.replace("missing", 1)
                + ", replace n -> " + counter.replace("n", 7) + ", n = "
                + counter.get("n"));

        System.out.println("the sweeper thread clears expired entries nobody "
                + "reads");
        Cache<String, String> swept = new CacheBuilder<String, String>()
                .capacity(100).expireAfterWrite(20).sweepEvery(5).build();
        for (int i = 0; i < 50; i++) swept.put("k" + i, "v");
        long deadline = System.currentTimeMillis() + 5_000;
        while (swept.size() > 0 && System.currentTimeMillis() < deadline) {
            Thread.sleep(10);
        }
        System.out.println("  all 50 gone with no read: " + (swept.size() == 0
                ? "yes" : "NO"));
        swept.close();
    }

    private interface Body {
        void run(int thread) throws Exception;
    }

    /**
     * Run the body on every thread, all released at the same moment, and wait for
     * all of them.
     */
    private static void together(Body body) throws Exception {
        CountDownLatch start = new CountDownLatch(1);
        Thread[] threads = new Thread[THREADS];
        for (int t = 0; t < THREADS; t++) {
            int id = t;
            threads[t] = new Thread(() -> {
                try {
                    start.await();
                    body.run(id);
                } catch (Exception e) {
                    throw new IllegalStateException(e);
                }
            });
            threads[t].start();
        }
        start.countDown();
        for (Thread thread : threads) thread.join();
    }
}
