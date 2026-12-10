package lab.u05.steps.s3;

import java.lang.management.ManagementFactory;
import java.lang.management.ThreadInfo;
import java.lang.management.ThreadMXBean;
import java.util.ArrayList;
import java.util.List;
import java.util.TreeMap;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;

/**
 * Step 3. Two listeners that are reasonable to write, on step 2's cache, which calls
 * the listener while it holds its lock: one writes to the cache, one takes a lock of
 * its own. Then both on this step's cache, which queues the event under the lock and
 * calls the listener after it. Nothing here is timed: the order is forced with
 * latches, and the deadlock is read from the JVM. Run from the stage root.
 */
public final class Run {
    public static void main(String[] args) throws Exception {
        System.out.println("step 2's cache: the listener runs under the lock");

        // 1. a listener that writes to the cache it listens to
        List<lab.u05.steps.s2.Cache<String, String>> self2 = new ArrayList<>();
        lab.u05.steps.s2.Cache<String, String> under =
                new lab.u05.steps.s2.CacheBuilder<String, String>()
                        .capacity(2)
                        .listener(event -> self2.get(0).put("last", event.key))
                        .build();
        self2.add(under);
        under.put("a", "1");
        under.put("b", "2");
        under.put("c", "3");
        int sizeUnder = under.size();
        System.out.println("  a listener that writes the key that left back into"
                + " the cache, as \"last\"");
        System.out.println("    put a, put b, put c: holds " + under.keys()
                + ", size " + sizeUnder + ", capacity 2");

        // 2. a listener that takes a lock another thread holds
        Object ledger2 = new Object();
        CountDownLatch holding2 = new CountDownLatch(1);
        CountDownLatch inListener2 = new CountDownLatch(1);
        lab.u05.steps.s2.Cache<String, String> stuck =
                new lab.u05.steps.s2.CacheBuilder<String, String>()
                        .capacity(1)
                        .listener(event -> {
                            inListener2.countDown();
                            synchronized (ledger2) {
                                ledger2.hashCode();
                            }
                        })
                        .build();
        stuck.put("a", "1");
        Thread auditor2 = daemon("auditor", () -> {
            synchronized (ledger2) {
                holding2.countDown();
                await(inListener2);
                stuck.size();
            }
        });
        Thread writer2 = daemon("writer", () -> {
            await(holding2);
            stuck.put("b", "2");
        });
        auditor2.start();
        writer2.start();
        ThreadMXBean jvm = ManagementFactory.getThreadMXBean();
        long[] ids = null;
        for (int i = 0; i < 1000 && ids == null; i++) {
            Thread.sleep(10);
            ids = jvm.findDeadlockedThreads();
        }
        System.out.println("  a listener that takes its own lock; another thread"
                + " holds it and reads the cache");
        int deadlocked = ids == null ? 0 : ids.length;
        System.out.println("    the JVM reports " + deadlocked
                + " deadlocked threads:");
        TreeMap<String, String> report = new TreeMap<>();
        if (ids != null) {
            for (ThreadInfo info : jvm.getThreadInfo(ids)) {
                String lock = info.getLockInfo().getClassName();
                lock = lock.substring(lock.lastIndexOf('.') + 1);
                report.put(info.getThreadName(), "      " + info.getThreadName()
                        + " is " + info.getThreadState() + ", waiting for a "
                        + lock + " held by " + info.getLockOwnerName());
            }
        }
        for (String line : report.values()) System.out.println(line);

        System.out.println("this step's cache: the event is queued under the lock,"
                + " the listener runs after it");
        List<Cache<String, String>> self3 = new ArrayList<>();
        Cache<String, String> after = new CacheBuilder<String, String>()
                .capacity(2)
                .listener(event -> self3.get(0).put("last", event.key))
                .build();
        self3.add(after);
        after.put("a", "1");
        after.put("b", "2");
        after.put("c", "3");
        int sizeAfter = after.size();
        System.out.println("  the listener that writes back");
        System.out.println("    put a, put b, put c: holds " + after.keys()
                + ", size " + sizeAfter + ", capacity 2");

        Object ledger3 = new Object();
        CountDownLatch holding3 = new CountDownLatch(1);
        CountDownLatch inListener3 = new CountDownLatch(1);
        Cache<String, String> free = new CacheBuilder<String, String>()
                .capacity(1)
                .listener(event -> {
                    inListener3.countDown();
                    synchronized (ledger3) {
                        ledger3.hashCode();
                    }
                })
                .build();
        free.put("a", "1");
        Thread auditor3 = daemon("auditor-3", () -> {
            synchronized (ledger3) {
                holding3.countDown();
                await(inListener3);
                free.size();
            }
        });
        Thread writer3 = daemon("writer-3", () -> {
            await(holding3);
            free.put("b", "2");
        });
        auditor3.start();
        writer3.start();
        auditor3.join(10_000);
        writer3.join(10_000);
        boolean finished = !auditor3.isAlive() && !writer3.isAlive();
        System.out.println("  the listener that takes its own lock, the same two"
                + " threads");
        System.out.println("    both threads finished: " + (finished ? "yes" : "no")
                + ", the cache holds " + free.keys());

        boolean right = sizeUnder == 3 && deadlocked == 2 && sizeAfter == 2
                && finished;
        System.out.println(right
                ? "VERDICT: PASS  under the lock: size 3 of 2, 2 threads deadlocked;"
                        + " after it: size 2, none"
                : "VERDICT: FAIL  step 3 did not behave as the page says");
    }

    private static Thread daemon(String name, Runnable body) {
        Thread thread = new Thread(body, name);
        thread.setDaemon(true);
        return thread;
    }

    private static void await(CountDownLatch latch) {
        try {
            latch.await(10, TimeUnit.SECONDS);
        } catch (InterruptedException stop) {
            Thread.currentThread().interrupt();
        }
    }
}
