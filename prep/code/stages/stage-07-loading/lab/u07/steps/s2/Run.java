package lab.u07.steps.s2;

import java.lang.management.ManagementFactory;
import java.lang.management.ThreadInfo;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.function.Function;
import strategies.Loader;

/**
 * Step 2. A loader that is slow. On step 1's cache it is called while the lock is
 * held, so a reader of a DIFFERENT key, one that is already cached, has to wait for
 * it. On this step's cache the loader is called after the lock is released. Nothing
 * is timed: the slow loader waits on a latch, and who waits for whom is read from
 * the JVM. Run from the stage root.
 */
public final class Run {
    public static void main(String[] args) throws Exception {
        System.out.println("step 1's cache: the loader runs under the lock");
        CountDownLatch in1 = new CountDownLatch(1);
        CountDownLatch release1 = new CountDownLatch(1);
        lab.u07.steps.s1.Cache<String, String> under =
                new lab.u07.steps.s1.CacheBuilder<String, String>()
                        .capacity(10).loader(slow(in1, release1)).build();
        under.put("hot", "1");
        String blockedBy = whoBlocks(under::get, in1, release1);
        System.out.println("  thread loading: get slow, and its loader has not"
                + " returned");
        System.out.println("  thread reader:  get hot, a key that is cached");
        System.out.println("  the reader is " + blockedBy);

        System.out.println("this step's cache: the loader runs after the unlock");
        CountDownLatch in2 = new CountDownLatch(1);
        CountDownLatch release2 = new CountDownLatch(1);
        Cache<String, String> outside = new CacheBuilder<String, String>()
                .capacity(10).loader(slow(in2, release2)).build();
        outside.put("hot", "1");
        String free = whoBlocks(outside::get, in2, release2);
        System.out.println("  the same two threads");
        System.out.println("  the reader is " + free);

        boolean right = blockedBy.equals("WAITING for a lock held by loading")
                && free.equals("answered: get hot -> 1, while the loader was still"
                + " running");
        System.out.println(right
                ? "VERDICT: PASS  under the lock the reader waited for the load;"
                + " after the unlock it did not"
                : "VERDICT: FAIL  the two caches did not differ as the page says");
    }

    private static Loader<String, String> slow(CountDownLatch in,
            CountDownLatch release) {
        return key -> {
            in.countDown();
            release.await();
            return "loaded";
        };
    }

    /** What happens to a reader of "hot" while another thread is loading "slow". */
    private static String whoBlocks(Function<String, String> get, CountDownLatch in,
            CountDownLatch release) throws Exception {
        Thread loading = new Thread(() -> get.apply("slow"), "loading");
        AtomicInteger answered = new AtomicInteger();
        String[] got = new String[1];
        Thread reader = new Thread(() -> {
            got[0] = get.apply("hot");
            answered.incrementAndGet();
        }, "reader");
        loading.setDaemon(true);
        reader.setDaemon(true);
        loading.start();
        in.await();
        reader.start();
        String seen = "neither answered nor seen waiting";
        for (int i = 0; i < 5000; i++) {
            if (answered.get() == 1) {
                seen = "answered: get hot -> " + got[0]
                        + ", while the loader was still running";
                break;
            }
            ThreadInfo info = ManagementFactory.getThreadMXBean()
                    .getThreadInfo(reader.getId());
            if (info != null && info.getThreadState() == Thread.State.WAITING
                    && info.getLockOwnerName() != null) {
                seen = "WAITING for a lock held by " + info.getLockOwnerName();
                break;
            }
            Thread.sleep(1);
        }
        release.countDown();
        loading.join();
        reader.join();
        return seen;
    }
}
