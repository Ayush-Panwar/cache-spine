import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;
import services.Cache;
import services.CacheBuilder;

/**
 * Grades the fifteen-minute rep: Cache.getAsync(key), which hands back a future
 * instead of making the caller wait. Five checks through what a caller can see; it
 * stops at the first one that does not hold. The loader waits on a latch, so the
 * order is forced; a wait that should end and does not is given a few seconds.
 */
public final class Absorb {
    private static int passed;
    private static final int CHECKS = 5;

    public static void main(String[] args) {
        try {
            run();
            System.out.println("VERDICT: PASS  " + passed + " of " + CHECKS
                    + " checks");
        } catch (Wrong wrong) {
            System.out.println("  NOT YET  " + wrong.getMessage());
            System.out.println("VERDICT: FAIL  " + passed + " of " + CHECKS
                    + " checks; stopped at the first that did not hold");
        } catch (Throwable thrown) {
            System.out.println("  NOT YET  it threw " + thrown);
            System.out.println("VERDICT: FAIL  " + passed + " of " + CHECKS
                    + " checks; stopped at the first that did not hold");
        }
        System.exit(0);
    }

    private static final class Wrong extends RuntimeException {
        Wrong(String message) {
            super(message);
        }
    }

    private static void check(String name, boolean holds, String otherwise) {
        if (!holds) throw new Wrong((passed + 1) + " " + name + ": " + otherwise);
        passed++;
        System.out.println("  ok  " + passed + " " + name);
    }

    /** Calls getAsync on a thread of its own, so a getAsync that blocks is seen. */
    private static CompletableFuture<String> askAsync(Cache<String, String> cache,
            String key) throws InterruptedException {
        List<CompletableFuture<String>> out = new ArrayList<>();
        Thread caller = new Thread(() -> {
            CompletableFuture<String> future = cache.getAsync(key);
            synchronized (out) {
                out.add(future);
            }
        });
        caller.setDaemon(true);
        caller.start();
        caller.join(3000);
        synchronized (out) {
            if (out.isEmpty()) {
                throw new Wrong((passed + 1) + " getAsync did not return while the"
                        + " loader was running: it made its caller wait");
            }
            return out.get(0);
        }
    }

    private static void run() throws Exception {
        // 1
        AtomicInteger calls = new AtomicInteger();
        Cache<String, String> cache = new CacheBuilder<String, String>()
                .capacity(10)
                .loader(key -> "v" + calls.incrementAndGet())
                .build();
        cache.put("a", "1");
        CompletableFuture<String> hit = cache.getAsync("a");
        check("a hit: the future is already complete, with the value",
                hit.isDone() && "1".equals(hit.get()) && calls.get() == 0,
                "the future for a cached key was not complete");

        // 2
        AtomicInteger slowCalls = new AtomicInteger();
        CountDownLatch in = new CountDownLatch(1);
        CountDownLatch release = new CountDownLatch(1);
        Cache<String, String> slow = new CacheBuilder<String, String>()
                .capacity(10)
                .loader(key -> {
                    slowCalls.incrementAndGet();
                    in.countDown();
                    release.await();
                    return "loaded";
                })
                .build();
        CompletableFuture<String> miss = askAsync(slow, "k");
        boolean entered = in.await(3, TimeUnit.SECONDS);
        check("a miss: getAsync returns while the loader is still running",
                entered && !miss.isDone(),
                entered ? "the future was complete before the loader returned"
                        : "the loader was never called");

        // 3
        List<CompletableFuture<String>> futures = new ArrayList<>();
        futures.add(miss);
        for (int i = 0; i < 7; i++) futures.add(askAsync(slow, "k"));
        String[] plain = new String[1];
        Thread getter = new Thread(() -> plain[0] = slow.get("k"));
        getter.setDaemon(true);
        getter.start();
        release.countDown();
        int same = 0;
        for (CompletableFuture<String> future : futures) {
            if ("loaded".equals(future.get(5, TimeUnit.SECONDS))) same++;
        }
        getter.join(3000);
        check("8 getAsync and one get of the same key: one loader call, 9 equal"
                + " answers",
                slowCalls.get() == 1 && same == 8 && "loaded".equals(plain[0]),
                slowCalls.get() + " loader calls, " + same + " of 8 futures gave"
                        + " the value, the get gave " + plain[0]);

        // 4
        AtomicInteger failCalls = new AtomicInteger();
        Cache<String, String> failing = new CacheBuilder<String, String>()
                .capacity(10)
                .loader(key -> {
                    if (failCalls.incrementAndGet() > 1) return "back";
                    throw new IOException("down");
                })
                .build();
        CompletableFuture<String> failed = failing.getAsync("k");
        String ended;
        try {
            ended = "a value: " + failed.get(5, TimeUnit.SECONDS);
        } catch (java.util.concurrent.ExecutionException thrown) {
            ended = "failed";
        }
        String next = failing.getAsync("k").get(5, TimeUnit.SECONDS);
        check("a load that fails: the future fails, and the next getAsync asks"
                + " again", "failed".equals(ended) && "back".equals(next),
                "the future ended in " + ended + ", the next gave " + next);

        // 5
        Cache<String, String> none = new CacheBuilder<String, String>()
                .capacity(10).build();
        check("with no loader a miss completes with null",
                none.getAsync("x").get(5, TimeUnit.SECONDS) == null,
                "the future did not complete with null");
    }
}
