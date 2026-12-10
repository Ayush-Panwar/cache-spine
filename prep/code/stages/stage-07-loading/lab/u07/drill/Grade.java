import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.atomic.AtomicInteger;
import models.ManualClock;
import models.RemovalCause;
import services.Cache;
import services.CacheBuilder;

/**
 * Grades a rebuilt stage seven through what a caller can see: the builder with its
 * loader and rememberAbsent, get, put, remove, clear, peek, containsKey, size and
 * stats. Twelve checks; it stops at the first one that does not hold. Where threads
 * are involved the order is forced with latches; a wait that should end and does
 * not is given a few seconds before the check gives up.
 */
public final class Grade {
    private static int passed;
    private static final int CHECKS = 12;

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

    private static Thread daemon(Runnable body) {
        Thread thread = new Thread(body);
        thread.setDaemon(true);
        thread.start();
        return thread;
    }

    private static void parked(Thread... threads) throws InterruptedException {
        for (int i = 0; i < 3000; i++) {
            int waiting = 0;
            for (Thread thread : threads) {
                if (thread.getState() == Thread.State.WAITING) waiting++;
            }
            if (waiting == threads.length) return;
            Thread.sleep(1);
        }
    }

    private static void run() throws Exception {
        // 1
        Cache<String, String> plain = new CacheBuilder<String, String>()
                .capacity(2).build();
        plain.put("a", "1");
        check("with no loader it is the cache it was: a miss is null",
                plain.get("x") == null && "1".equals(plain.get("a"))
                        && plain.size() == 1,
                "get of a missing key gave " + plain.get("x"));

        // 2
        AtomicInteger calls = new AtomicInteger();
        Cache<String, String> cache = new CacheBuilder<String, String>()
                .capacity(10)
                .loader(key -> "v" + calls.incrementAndGet())
                .build();
        String one = cache.get("a");
        String two = cache.get("a");
        check("a miss loads and stores; a hit does not load",
                "v1".equals(one) && "v1".equals(two) && calls.get() == 1
                        && cache.size() == 1 && cache.stats().loads == 1,
                "two gets gave " + one + ", " + two + " with " + calls.get()
                        + " loader calls, stats().loads " + cache.stats().loads);

        // 3
        AtomicInteger slowCalls = new AtomicInteger();
        CountDownLatch release = new CountDownLatch(1);
        Cache<String, String> shared = new CacheBuilder<String, String>()
                .capacity(10)
                .loader(key -> {
                    slowCalls.incrementAndGet();
                    release.await();
                    return "loaded";
                })
                .build();
        AtomicInteger answered = new AtomicInteger();
        Thread[] threads = new Thread[8];
        for (int t = 0; t < 8; t++) {
            threads[t] = daemon(() -> {
                if ("loaded".equals(shared.get("k"))) answered.incrementAndGet();
            });
        }
        parked(threads);
        release.countDown();
        for (Thread thread : threads) thread.join(3000);
        check("8 threads miss one key: one loader call, all 8 answered",
                slowCalls.get() == 1 && answered.get() == 8,
                slowCalls.get() + " loader calls, " + answered.get()
                        + " threads answered");

        // 4
        CountDownLatch in = new CountDownLatch(1);
        CountDownLatch go = new CountDownLatch(1);
        Cache<String, String> busy = new CacheBuilder<String, String>()
                .capacity(10)
                .loader(key -> {
                    in.countDown();
                    go.await();
                    return "loaded";
                })
                .build();
        busy.put("hot", "1");
        Thread loading = daemon(() -> busy.get("slow"));
        in.await();
        String[] hot = new String[1];
        Thread reader = daemon(() -> hot[0] = busy.get("hot"));
        reader.join(3000);
        boolean free = "1".equals(hot[0]);
        go.countDown();
        loading.join(3000);
        check("the loader is not called under the lock: another key is read"
                + " meanwhile", free, "a get of a cached key waited for the load");

        // 5
        AtomicInteger failCalls = new AtomicInteger();
        CountDownLatch failIn = new CountDownLatch(1);
        CountDownLatch failGo = new CountDownLatch(1);
        Cache<String, String> failing = new CacheBuilder<String, String>()
                .capacity(10)
                .loader(key -> {
                    if (failCalls.incrementAndGet() > 1) return "back";
                    failIn.countDown();
                    failGo.await();
                    throw new IOException("down");
                })
                .build();
        List<String> caught = new ArrayList<>();
        Runnable ask = () -> {
            try {
                failing.get("k");
            } catch (IllegalStateException failed) {
                synchronized (caught) {
                    caught.add(String.valueOf(failed.getCause()));
                }
            }
        };
        Thread leader = daemon(ask);
        failIn.await();
        Thread waiter = daemon(ask);
        parked(waiter);
        failGo.countDown();
        leader.join(3000);
        waiter.join(3000);
        check("a failed load: every asker is told, with the cause; nothing"
                + " stored; it is counted",
                caught.size() == 2 && caught.get(0).contains("down")
                        && caught.get(1).contains("down") && failing.size() == 0
                        && failing.stats().loadFailures == 1,
                caught.size() + " of 2 askers were told; causes " + caught
                        + "; loadFailures " + failing.stats().loadFailures);
        check("a failure is not remembered: the next get asks the loader again",
                "back".equals(failing.get("k")) && failCalls.get() == 2,
                "the next get did not load");

        // 7
        List<Cache<String, String>> self = new ArrayList<>();
        Cache<String, String> raced = new CacheBuilder<String, String>()
                .capacity(10)
                .loader(key -> {
                    if (key.equals("p")) self.get(0).put(key, "written");
                    if (key.equals("r")) self.get(0).remove(key);
                    if (key.equals("c")) self.get(0).clear();
                    return "loaded";
                })
                .build();
        self.add(raced);
        String gotP = raced.get("p");
        check("a put during the load wins: the get returns it and the cache holds"
                + " it", "written".equals(gotP) && "written".equals(raced.peek("p")),
                "get returned " + gotP + ", the cache holds " + raced.peek("p"));
        String gotR = raced.get("r");
        String heldR = raced.peek("r");
        String gotC = raced.get("c");
        check("a remove or a clear during the load: the loaded value is returned"
                + " and not stored",
                "loaded".equals(gotR) && heldR == null && "loaded".equals(gotC)
                        && raced.peek("c") == null,
                "after a remove the cache holds " + heldR + ", after a clear "
                        + raced.peek("c"));

        // 9
        List<Cache<String, String>> own = new ArrayList<>();
        Cache<String, String> asks = new CacheBuilder<String, String>()
                .capacity(10)
                .loader(key -> key.equals("outer")
                        ? "outer of " + own.get(0).get("inner")
                        : key.equals("inner") ? "inner" : own.get(0).get(key))
                .build();
        own.add(asks);
        String ended;
        try {
            ended = "returned " + asks.get("self");
        } catch (IllegalStateException refused) {
            ended = "refused";
        } catch (StackOverflowError deep) {
            ended = "a stack overflow";
        }
        String outer = "refused".equals(ended) ? asks.get("outer") : null;
        check("a loader asking for its own key is refused; asking for another"
                + " key works",
                "refused".equals(ended) && "outer of inner".equals(outer),
                "its own key ended in " + ended + "; another key gave " + outer);

        // 10
        Cache<String, String> small = new CacheBuilder<String, String>()
                .capacity(10)
                .weigher((key, value) -> value.length())
                .loader(key -> "abcdefghijklmnopqrstuvwxyz")
                .build();
        small.put("a", "aaaa");
        String big = small.get("big");
        check("a loaded value heavier than the budget is returned and not kept;"
                + " nothing else changes",
                big != null && big.length() == 26 && small.size() == 1
                        && "aaaa".equals(small.peek("a"))
                        && small.stats().rejected == 1,
                "the caller got " + big + ", size " + small.size() + ", rejected "
                        + small.stats().rejected);

        // 11
        ManualClock clock = new ManualClock();
        AtomicInteger asked = new AtomicInteger();
        Cache<String, String> absent = new CacheBuilder<String, String>()
                .capacity(10).clock(clock).rememberAbsent(10)
                .loader(key -> {
                    asked.incrementAndGet();
                    return null;
                })
                .build();
        absent.get("x");
        absent.get("x");
        boolean once = asked.get() == 1 && !absent.containsKey("x");
        clock.advance(10);
        absent.get("x");
        AtomicInteger askedPlain = new AtomicInteger();
        Cache<String, String> forgets = new CacheBuilder<String, String>()
                .capacity(10)
                .loader(key -> {
                    askedPlain.incrementAndGet();
                    return null;
                })
                .build();
        forgets.get("x");
        forgets.get("x");
        check("rememberAbsent(10): 1 loader call in 10 ticks, containsKey false;"
                + " else every get asks",
                once && asked.get() == 2 && askedPlain.get() == 2
                        && forgets.size() == 0,
                "loader calls " + asked.get() + " with rememberAbsent, "
                        + askedPlain.get() + " without");

        // 12
        ManualClock tick = new ManualClock();
        List<Cache<String, String>> back = new ArrayList<>();
        Cache<String, String> gap = new CacheBuilder<String, String>()
                .capacity(10).clock(tick)
                .listener(event -> {
                    if (event.cause == RemovalCause.EXPIRED) {
                        back.get(0).put(event.key, "written back");
                    }
                })
                .loader(key -> "loaded")
                .build();
        back.add(gap);
        gap.put("k", "first", 5);
        tick.advance(5);
        String gotGap = gap.get("k");
        check("a write that lands between the miss and the loader is not"
                + " overwritten",
                "written back".equals(gap.peek("k")),
                "a listener wrote k back when it expired; the get returned "
                        + gotGap + " and the cache holds " + gap.peek("k"));
    }
}
