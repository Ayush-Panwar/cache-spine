import java.util.HashSet;
import java.util.Set;
import java.util.concurrent.atomic.AtomicInteger;
import models.ManualClock;
import services.Cache;
import services.CacheBuilder;

/**
 * Grades the ten-minute rep: K getRandom() on the cache of stage four. It answers
 * with a key that is held and live at that moment, any of them, or null when there
 * is none. Six checks through the public methods only; it stops at the first that
 * does not hold. It cannot see whether your method is constant time: say that
 * yourself.
 */
public final class Absorb {
    private static int passed;

    public static void main(String[] args) {
        try {
            run();
            System.out.println("VERDICT: PASS  " + passed + " of 6 checks");
        } catch (Wrong wrong) {
            System.out.println("  NOT YET  " + wrong.getMessage());
            System.out.println("VERDICT: FAIL  " + passed + " of 6 checks; stopped at "
                    + "the first that did not hold");
        } catch (Exception thrown) {
            System.out.println("  NOT YET  the cache threw " + thrown);
            System.out.println("VERDICT: FAIL  " + passed + " of 6 checks; stopped at "
                    + "the first that did not hold");
        }
        System.exit(0);
    }

    private static final class Wrong extends RuntimeException {
        Wrong(String message) {
            super(message);
        }
    }

    private static void check(String name, boolean holds, String otherwise) {
        if (!holds) throw new Wrong(name + ": " + otherwise);
        passed++;
        System.out.println("  ok  " + name);
    }

    private static void run() throws Exception {
        Cache<Integer, Integer> cache = new Cache<>(8);
        check("an empty cache answers null", cache.getRandom() == null,
                "getRandom() on an empty cache answered " + cache.getRandom());

        cache.put(5, 5);
        boolean only = true;
        for (int i = 0; i < 50; i++) only &= Integer.valueOf(5).equals(cache.getRandom());
        check("one key held: it is the answer every time", only,
                "with only key 5 held, something else came back");

        for (int key = 0; key < 20; key++) cache.put(key, key);
        Set<Integer> held = new HashSet<>(cache.keys());
        boolean inside = true;
        for (int i = 0; i < 500; i++) inside &= held.contains(cache.getRandom());
        check("after 12 evictions, never an evicted key", inside && held.size() == 8,
                "a key that keys() does not hold came back");

        Set<Integer> drawn = new HashSet<>();
        for (int i = 0; i < 2000; i++) drawn.add(cache.getRandom());
        check("every held key comes up in 2,000 draws", drawn.equals(held),
                drawn.size() + " of 8 keys were ever drawn");

        ManualClock clock = new ManualClock();
        Cache<Integer, Integer> timed = new CacheBuilder<Integer, Integer>()
                .capacity(8).clock(clock).build();
        for (int key = 0; key < 4; key++) timed.put(key, key, 5);
        for (int key = 4; key < 8; key++) timed.put(key, key);
        clock.advance(6);
        boolean live = true;
        for (int i = 0; i < 500; i++) {
            Integer key = timed.getRandom();
            live &= key != null && key >= 4;
        }
        check("never an expired key", live,
                "keys 0 to 3 expired at tick 5; one of them came back at tick 6");

        Cache<Integer, Integer> shared = new Cache<>(16);
        AtomicInteger threw = new AtomicInteger();
        Thread[] threads = new Thread[6];
        for (int t = 0; t < 6; t++) {
            int id = t;
            threads[t] = new Thread(() -> {
                try {
                    for (int i = 0; i < 5000; i++) {
                        shared.put((i * 7 + id * 13) % 64, i);
                        shared.getRandom();
                    }
                } catch (Throwable problem) {
                    threw.incrementAndGet();
                }
            });
            threads[t].setDaemon(true);
            threads[t].start();
        }
        boolean ended = true;
        for (Thread thread : threads) {
            thread.join(20_000);
            ended &= !thread.isAlive();
        }
        Set<Integer> now = ended ? new HashSet<>(shared.keys()) : new HashSet<>();
        boolean sound = ended && threw.get() == 0 && now.size() == 16
                && shared.size() == 16;
        for (int i = 0; sound && i < 500; i++) sound = now.contains(shared.getRandom());
        check("6 threads putting and drawing: nothing throws, and it is still right",
                sound, threw.get() + " threads threw, or a draw came from outside "
                        + "keys(), or a thread hung");
    }
}
