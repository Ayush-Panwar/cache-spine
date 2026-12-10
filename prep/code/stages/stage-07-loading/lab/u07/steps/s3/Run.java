package lab.u07.steps.s3;

import java.util.Set;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.function.Function;
import java.util.function.Supplier;
import strategies.Loader;

/**
 * Step 3. Eight threads miss the same key at the same moment. On step 2's cache
 * each of them calls the loader. On this step's cache one does and seven wait for
 * its answer. Nothing is timed: the loader waits on a latch until all eight threads
 * are parked, and the program counts. Run from the stage root.
 */
public final class Run {
    private static final int THREADS = 8;

    public static void main(String[] args) throws Exception {
        System.out.println("step 2's cache: " + THREADS
                + " threads miss the same key at the same moment");
        AtomicInteger calls2 = new AtomicInteger();
        CountDownLatch release2 = new CountDownLatch(1);
        lab.u07.steps.s2.Cache<String, String> each =
                new lab.u07.steps.s2.CacheBuilder<String, String>()
                        .capacity(10).loader(slow(calls2, release2)).build();
        int answered2 = stampede(each::get, release2, null);
        System.out.println("  loader calls: " + calls2.get()
                + ", threads answered \"loaded\": " + answered2);

        System.out.println("this step's cache: the same " + THREADS + " threads");
        AtomicInteger calls3 = new AtomicInteger();
        CountDownLatch release3 = new CountDownLatch(1);
        Cache<String, String> one = new CacheBuilder<String, String>()
                .capacity(10).loader(slow(calls3, release3)).build();
        String[] inFlight = new String[1];
        int answered3 = stampede(one::get, release3,
                () -> inFlight[0] = one.audit().loading.toString());
        Set<String> after = one.audit().loading;
        System.out.println("  while they wait, loads in flight: " + inFlight[0]);
        System.out.println("  loader calls: " + calls3.get()
                + ", threads answered \"loaded\": " + answered3);
        System.out.println("  afterwards, loads in flight: " + after
                + "; get k again -> " + one.get("k") + ", loader calls: "
                + calls3.get());

        boolean right = calls2.get() == THREADS && answered2 == THREADS
                && calls3.get() == 1 && answered3 == THREADS
                && "[k]".equals(inFlight[0]) && after.isEmpty();
        System.out.println(right
                ? "VERDICT: PASS  " + THREADS + " threads, one key: " + THREADS
                + " loader calls before, 1 after, and all " + THREADS
                + " answered both times"
                : "VERDICT: FAIL  the loader calls are not " + THREADS + " and 1");
    }

    private static Loader<String, String> slow(AtomicInteger calls,
            CountDownLatch release) {
        return key -> {
            calls.incrementAndGet();
            release.await();
            return "loaded";
        };
    }

    /**
     * Starts the threads, waits until every one of them is parked (in the loader,
     * or waiting for the one that is), then lets the loader return.
     */
    private static int stampede(Function<String, String> get,
            CountDownLatch release, Supplier<String> whileWaiting)
            throws Exception {
        AtomicInteger answered = new AtomicInteger();
        Thread[] threads = new Thread[THREADS];
        for (int t = 0; t < THREADS; t++) {
            threads[t] = new Thread(() -> {
                if ("loaded".equals(get.apply("k"))) answered.incrementAndGet();
            });
            threads[t].setDaemon(true);
            threads[t].start();
        }
        for (int i = 0; i < 5000 && waiting(threads) < THREADS; i++) {
            Thread.sleep(1);
        }
        if (whileWaiting != null) whileWaiting.get();
        release.countDown();
        for (Thread thread : threads) thread.join();
        return answered.get();
    }

    private static int waiting(Thread[] threads) {
        int count = 0;
        for (Thread thread : threads) {
            if (thread.getState() == Thread.State.WAITING) count++;
        }
        return count;
    }
}
