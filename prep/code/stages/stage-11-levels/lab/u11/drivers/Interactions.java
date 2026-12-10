package lab.u11.drivers;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Random;
import java.util.Set;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.atomic.AtomicBoolean;
import lab.u11.steps.Out;
import models.LevelSpec;
import models.ManualClock;
import services.LeveledCache;

/**
 * The levels against the five concerns under them, each forced once, on the
 * finished stage: exits, expiry, threads, dependencies, the loader.
 */
public final class Interactions {
    private static boolean all = true;

    public static void main(String[] args) throws Exception {
        exits();
        expiry();
        threads();
        dependencies();
        loader();
        Out.line(all
                ? "VERDICT: PASS  5 meetings, each as the page says"
                : "VERDICT: FAIL  a meeting did not go as the page says");
    }

    private static LevelSpec spec(int capacity) {
        return new LevelSpec(capacity, "LRU", 1, 1);
    }

    private static void exits() {
        List<String> heard = new ArrayList<>();
        LeveledCache<String, String> cache = new LeveledCache<>(3, i -> spec(2),
                new ManualClock(), event -> heard.add(event.toString()), null, 5);
        for (String key : new String[] {"a", "b", "c", "d", "e", "f"}) {
            cache.put(key, key.toUpperCase());
        }
        for (String key : new String[] {"a", "b", "c", "d", "e", "f"}) {
            cache.get(key);
        }
        Out.line("levels and exits: six puts fill three levels of two, then "
                + "each key is read once");
        Out.line("  L1 " + cache.keys(0) + " L2 " + cache.keys(1) + " L3 "
                + cache.keys(2) + "   told: " + heard);
        boolean quiet = heard.isEmpty();
        cache.put("a", "A2");
        cache.put("g", "G");
        Out.line("  put a=A2, put g   L1 " + cache.keys(0) + " L2 " + cache.keys(1)
                + " L3 " + cache.keys(2) + "   told: " + heard);
        boolean ok = quiet && heard.size() == 1
                && heard.get(0).startsWith("EVICTED");
        Out.line("  " + (ok ? "ok" : "NOT AS EXPECTED") + ": moves told nothing; "
                + "the one entry that left the levels was told once");
        all &= ok;
    }

    private static void expiry() {
        ManualClock clock = new ManualClock();
        List<String> heard = new ArrayList<>();
        LeveledCache<String, String> cache = new LeveledCache<>(2, i -> spec(1),
                clock, event -> heard.add(event.toString()), null, 5);
        cache.put("t", "T", 5);
        clock.advance(5);
        cache.put("u", "U");
        Out.line("levels and expiry: t has 5 ticks; 5 ticks pass unread; then a "
                + "put needs t's slot");
        Out.line("  L1 " + cache.keys(0) + " levels " + cache.levels()
                + "   told: " + heard);
        boolean ok = heard.size() == 1 && heard.get(0).endsWith("t=T")
                && (cache.levels() == 1 || !cache.keys(1).contains("t"));
        Out.line("  " + (ok ? "ok" : "NOT AS EXPECTED") + ": an entry past its "
                + "deadline is not handed down; it is told as an exit, once");
        all &= ok;
    }

    private static void threads() throws Exception {
        List<String> seen = new CopyOnWriteArrayList<>();
        AtomicBoolean asked = new AtomicBoolean();
        LeveledCache<Integer, Integer>[] box = newBox();
        LeveledCache<Integer, Integer> cache = new LeveledCache<>(3, i -> spec(4),
                new ManualClock(), event -> {
                    // Told under the lock, this thread's helper could never get in.
                    if (!asked.compareAndSet(false, true)) return;
                    Thread helper = new Thread(() -> box[0].levels(), "helper");
                    helper.setDaemon(true);
                    helper.start();
                    try {
                        helper.join(10_000);
                    } catch (InterruptedException e) {
                        Thread.currentThread().interrupt();
                    }
                    seen.add(helper.isAlive() ? "blocked" : "got in");
                }, null, 5);
        box[0] = cache;
        int threads = 4;
        int each = 2000;
        CountDownLatch start = new CountDownLatch(1);
        List<Thread> pool = new ArrayList<>();
        for (int t = 0; t < threads; t++) {
            Random random = new Random(11 + t);
            Thread worker = new Thread(() -> {
                try {
                    start.await();
                } catch (InterruptedException e) {
                    return;
                }
                for (int i = 0; i < each; i++) {
                    int key = random.nextInt(20);
                    int op = random.nextInt(10);
                    if (op < 5) cache.get(key);
                    else if (op < 9) cache.put(key, i);
                    else cache.remove(key);
                }
            });
            pool.add(worker);
            worker.start();
        }
        start.countDown();
        for (Thread worker : pool) worker.join();
        Set<Integer> once = new HashSet<>();
        boolean twice = false;
        int held = 0;
        for (int level = 0; level < cache.levels(); level++) {
            for (Integer key : cache.keys(level)) {
                held++;
                if (!once.add(key)) twice = true;
            }
        }
        Out.line("levels and threads: " + threads + " threads, " + each
                + " operations each, 20 keys, three levels of four");
        Out.line("  a key in two levels afterwards: " + twice + "; entries held "
                + "within 12 slots: " + (held <= 12));
        Out.line("  the outside listener, asked while it was being told, saw "
                + "another thread: " + seen);
        boolean ok = !twice && held <= 12 && seen.equals(List.of("got in"));
        Out.line("  " + (ok ? "ok" : "NOT AS EXPECTED") + ": one key, one level, "
                + "and the listener is told with the lock released");
        all &= ok;
    }

    @SuppressWarnings("unchecked")
    private static LeveledCache<Integer, Integer>[] newBox() {
        return new LeveledCache[1];
    }

    private static void dependencies() {
        List<String> heard = new ArrayList<>();
        LeveledCache<String, String> cache = new LeveledCache<>(2, i -> spec(1),
                new ManualClock(), event -> heard.add(event.toString()), null, 5);
        cache.put("parent", "1");
        cache.put("child", "2");
        cache.addDependency("child", "parent");
        Out.line("levels and dependencies: child (L1) is computed from parent "
                + "(L2); two levels of one");
        Out.line("  L1 " + cache.keys(0) + " L2 " + cache.keys(1));
        cache.put("x", "X");
        Out.line("  put x                 L1 " + cache.keys(0) + " L2 "
                + cache.keys(1) + "   told: " + heard);
        boolean ok = heard.equals(List.of("EVICTED parent=1", "DEPENDENCY child=2"))
                && cache.keys(1).isEmpty();
        Out.line("  " + (ok ? "ok" : "NOT AS EXPECTED") + ": x pushed child down, "
                + "which pushed parent out; child, now in L2, left with it");
        all &= ok;
    }

    private static void loader() {
        List<String> loaded = new ArrayList<>();
        LeveledCache<String, String> cache = new LeveledCache<>(3, i -> spec(1),
                new ManualClock(), null, key -> {
                    loaded.add(key);
                    return key.equals("none") ? null : "loaded " + key;
                }, 5);
        cache.put("a", "A");
        cache.put("b", "B");
        cache.put("c", "C");
        String a = cache.get("a");
        long cost = cache.lastTime();
        String z = cache.get("z");
        String again = cache.get("z");
        String none = cache.get("none");
        Out.line("levels and the loader: a is in L3 of three levels of one");
        Out.line("  get a -> " + a + " (time " + cost + ")   get z -> " + z
                + "   get z -> " + again + "   get none -> " + none);
        Out.line("  loader called for " + loaded);
        boolean ok = "A".equals(a) && loaded.equals(List.of("z", "none"))
                && "loaded z".equals(again) && none == null;
        Out.line("  " + (ok ? "ok" : "NOT AS EXPECTED") + ": a hit at the last "
                + "level is a hit; only a miss at every level loads, once");
        all &= ok;
    }
}
