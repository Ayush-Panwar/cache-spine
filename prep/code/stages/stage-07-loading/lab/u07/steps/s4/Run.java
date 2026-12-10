package lab.u07.steps.s4;

import java.io.IOException;
import java.util.TreeSet;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.function.Function;
import strategies.Loader;

/**
 * Step 4. The loader throws. Eight threads are asking for the key when it does. On
 * step 3's cache the one that ran the loader gets the exception and the other seven
 * wait for an answer nobody will give. On this step's cache all eight are told, the
 * failure is counted, nothing is stored, and the next get asks the loader again.
 * Nothing is timed: latches force the order and the program counts. Run from the
 * stage root.
 */
public final class Run {
    private static final int THREADS = 8;
    private static final TreeSet<String> messages = new TreeSet<>();

    public static void main(String[] args) throws Exception {
        System.out.println("step 3's cache: " + THREADS
                + " threads ask for k, and the loader throws");
        AtomicInteger calls3 = new AtomicInteger();
        CountDownLatch release3 = new CountDownLatch(1);
        lab.u07.steps.s3.Cache<String, String> stuck =
                new lab.u07.steps.s3.CacheBuilder<String, String>()
                        .capacity(10).loader(failing(calls3, release3)).build();
        int[] before = ask(stuck::get, release3);
        System.out.println("  loader calls: " + calls3.get()
                + "; threads that were told it failed: " + before[0]
                + "; threads still waiting: " + before[1]);
        System.out.println("  loads still registered for k: "
                + stuck.audit().loading + "  (nothing will ever answer them)");

        System.out.println("this step's cache: the same " + THREADS + " threads");
        messages.clear();
        AtomicInteger calls4 = new AtomicInteger();
        CountDownLatch release4 = new CountDownLatch(1);
        Cache<String, String> told = new CacheBuilder<String, String>()
                .capacity(10).loader(failing(calls4, release4)).build();
        int[] after = ask(told::get, release4);
        System.out.println("  loader calls: " + calls4.get()
                + "; threads that were told it failed: " + after[0]
                + "; threads still waiting: " + after[1]);
        for (String message : messages) System.out.println("    " + message);
        System.out.println("  stored: " + told.size() + "; loads registered: "
                + told.audit().loading + "; failures counted: "
                + told.stats().loadFailures + ", loads counted: "
                + told.stats().loads);
        String again = told.get("k");
        System.out.println("  the next get asks again: get k -> " + again);
        System.out.println("    loader calls: " + calls4.get() + ", stored: "
                + told.size()
                + ", loads counted: " + told.stats().loads);

        boolean right = before[0] == 1 && before[1] == THREADS - 1
                && after[0] == THREADS && after[1] == 0 && calls4.get() == 2
                && told.stats().loadFailures == 1 && told.stats().loads == 1
                && "the database is back".equals(again);
        System.out.println(right
                ? "VERDICT: PASS  a failed load: 1 of " + THREADS
                + " told and " + (THREADS - 1) + " left waiting before;"
                + " all " + THREADS + " told after"
                : "VERDICT: FAIL  the failed load did not behave as the page says");
    }

    /** Fails the first time it is asked, after the latch; answers after that. */
    private static Loader<String, String> failing(AtomicInteger calls,
            CountDownLatch release) {
        return key -> {
            if (calls.incrementAndGet() > 1) return "the database is back";
            release.await();
            throw new IOException("database down");
        };
    }

    /**
     * Eight threads get k. Returns how many were told of the failure, and how many
     * are still parked once the thread that ran the loader has been told.
     */
    private static int[] ask(Function<String, String> get, CountDownLatch release)
            throws Exception {
        AtomicInteger told = new AtomicInteger();
        Thread[] threads = new Thread[THREADS];
        for (int t = 0; t < THREADS; t++) {
            threads[t] = new Thread(() -> {
                try {
                    get.apply("k");
                } catch (IllegalStateException failed) {
                    synchronized (messages) {
                        messages.add("a caller caught: " + failed.getMessage()
                                + " (cause: " + failed.getCause().getMessage()
                                + ")");
                    }
                    told.incrementAndGet();
                }
            });
            threads[t].setDaemon(true);
            threads[t].start();
        }
        for (int i = 0; i < 5000 && waiting(threads) < THREADS; i++) {
            Thread.sleep(1);
        }
        release.countDown();
        // wait until nothing moves any more: every thread is done or parked
        for (int i = 0; i < 5000; i++) {
            if (told.get() >= 1 && told.get() + waiting(threads) == THREADS
                    && done(threads) == told.get()) {
                break;
            }
            Thread.sleep(1);
        }
        Thread.sleep(50);
        return new int[] {told.get(), waiting(threads)};
    }

    private static int waiting(Thread[] threads) {
        int count = 0;
        for (Thread thread : threads) {
            if (thread.getState() == Thread.State.WAITING) count++;
        }
        return count;
    }

    private static int done(Thread[] threads) {
        int count = 0;
        for (Thread thread : threads) {
            if (thread.getState() == Thread.State.TERMINATED) count++;
        }
        return count;
    }
}
