import java.util.ArrayList;
import java.util.Collections;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.Random;
import models.CacheStats;
import models.ManualClock;
import models.RemovalCause;
import services.Cache;
import services.CacheBuilder;

/**
 * Grades a rebuilt stage five through what a caller can see: the builder, get, put,
 * remove, peek, containsKey, clear, sweep, size, keys, stats and the listener. Ten
 * checks; it stops at the first one that does not hold.
 */
public final class Grade {
    private static int passed;
    private static final int CHECKS = 10;

    public static void main(String[] args) {
        try {
            run();
            System.out.println("VERDICT: PASS  " + passed + " of " + CHECKS
                    + " checks");
        } catch (Wrong wrong) {
            System.out.println("  NOT YET  " + wrong.getMessage());
            System.out.println("VERDICT: FAIL  " + passed + " of " + CHECKS
                    + " checks; stopped at the first that did not hold");
        } catch (Exception thrown) {
            System.out.println("  NOT YET  it threw " + thrown);
            System.out.println("VERDICT: FAIL  " + passed + " of " + CHECKS
                    + " checks; stopped at the first that did not hold");
        }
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
        // 1
        Cache<String, String> plain = new Cache<>(2);
        plain.put("a", "1");
        plain.put("b", "2");
        plain.get("a");
        plain.put("c", "3");
        check("1 with no listener it is the cache it was: least recently used",
                plain.keys().toString().equals("[a, c]"),
                "after put a, b, get a, put c it holds " + plain.keys());

        // 2
        ManualClock clock = new ManualClock();
        List<String> heard = new ArrayList<>();
        Cache<String, String> cache = new CacheBuilder<String, String>()
                .capacity(2).clock(clock)
                .listener(event -> heard.add(event.cause + " " + event.key + "="
                        + event.value))
                .build();
        cache.put("a", "1");
        cache.put("b", "2");
        cache.put("c", "3");
        cache.put("b", "20");
        String old = cache.remove("b");
        cache.put("t", "9", 5);
        clock.advance(5);
        cache.sweep(10);
        cache.clear();
        check("2 five ways to leave, each told with its cause",
                heard.toString().equals("[EVICTED a=1, REPLACED b=2, REMOVED b=20,"
                        + " EXPIRED t=9, CLEARED c=3]"),
                "the listener heard " + heard);

        // 3
        cache.put("t", "9", 5);
        clock.advance(5);
        heard.clear();
        String late = cache.remove("t");
        check("3 remove returns the old value; an expired key gives null and is"
                + " told EXPIRED",
                "20".equals(old) && late == null
                        && heard.toString().equals("[EXPIRED t=9]")
                        && cache.remove("nobody") == null,
                "remove b gave " + old + ", remove of the expired t gave " + late
                        + " and the listener heard " + heard);

        // 4
        Cache<String, String> quiet = new CacheBuilder<String, String>()
                .capacity(2).build();
        quiet.put("a", "1");
        quiet.put("b", "2");
        boolean there = quiet.containsKey("a") && !quiet.containsKey("z")
                && "1".equals(quiet.peek("a")) && quiet.peek("z") == null;
        CacheStats before = quiet.stats();
        check("4 peek and containsKey answer, are not a use and are not counted",
                there && quiet.keys().toString().equals("[a, b]")
                        && before.hits == 0 && before.misses == 0,
                "after them the order is " + quiet.keys() + " and the cache"
                        + " counted " + before.hits + " hits, " + before.misses
                        + " misses");

        // 5
        quiet.get("a");
        quiet.get("a");
        quiet.get("b");
        quiet.get("z");
        CacheStats s = quiet.stats();
        check("5 hits, misses and the hit rate",
                s.hits == 3 && s.misses == 1 && s.hitRate() == 0.75,
                "3 hits and 1 miss were counted as " + s.hits + " and " + s.misses
                        + ", rate " + s.hitRate());

        // 6 and 7
        randomOps();

        // 8
        boolean[] finished = {false};
        Cache<String, String>[] holder = newHolder();
        Cache<String, String> probed = new CacheBuilder<String, String>()
                .capacity(1)
                .listener(event -> {
                    Thread other = new Thread(() -> holder[0].size());
                    other.setDaemon(true);
                    other.start();
                    try {
                        other.join(3_000);
                    } catch (InterruptedException stop) {
                        Thread.currentThread().interrupt();
                    }
                    finished[0] = !other.isAlive();
                })
                .build();
        holder[0] = probed;
        probed.put("a", "1");
        probed.put("b", "2");
        check("8 the listener is not called under the lock: another thread reads"
                + " the cache meanwhile",
                finished[0],
                "a thread started by the listener could not read the cache until"
                        + " the listener returned");

        // 9
        List<String> seen = new ArrayList<>();
        Cache<String, String>[] self = newHolder();
        Cache<String, String> echo = new CacheBuilder<String, String>()
                .capacity(1)
                .listener(event -> {
                    CacheStats now = self[0].stats();
                    seen.add(now.inserts + "=" + self[0].size() + "+"
                            + now.left());
                })
                .build();
        self[0] = echo;
        echo.put("a", "1");
        echo.put("b", "2");
        check("9 a listener that reads the cache back sees the put finished",
                seen.toString().equals("[2=1+1]"),
                "it saw inserts=live+left as " + seen);

        // 10
        ManualClock clock10 = new ManualClock();
        List<String> got = new ArrayList<>();
        int[] calls = {0};
        Cache<String, String> rude = new CacheBuilder<String, String>()
                .capacity(5).clock(clock10)
                .listener(event -> {
                    if (calls[0]++ == 0) throw new IllegalStateException("no");
                    got.add(event.key);
                })
                .build();
        rude.put("t1", "1", 5);
        rude.put("t2", "2", 6);
        rude.put("t3", "3", 7);
        clock10.advance(10);
        int swept = rude.sweep(10);
        check("10 a listener that throws: the call returns, the rest are told,"
                + " the failure is counted",
                swept == 3 && got.toString().equals("[t2, t3]")
                        && rude.stats().listenerFailures == 1,
                "sweep returned " + swept + ", the listener then heard " + got
                        + ", failures counted "
                        + rude.stats().listenerFailures);
    }

    @SuppressWarnings("unchecked")
    private static Cache<String, String>[] newHolder() {
        return (Cache<String, String>[]) new Cache[1];
    }

    /** 20,000 random operations: the counters add up, and told equals counted. */
    private static void randomOps() {
        ManualClock clock = new ManualClock();
        Map<RemovalCause, Long> told = new EnumMap<>(RemovalCause.class);
        List<String> twice = Collections.synchronizedList(new ArrayList<>());
        Cache<Integer, Integer> cache = new CacheBuilder<Integer, Integer>()
                .capacity(8).clock(clock)
                .listener(event -> told.merge(event.cause, 1L, Long::sum))
                .build();
        Random random = new Random(5);
        String sum = null;
        for (int i = 0; i < 20_000 && sum == null; i++) {
            int key = random.nextInt(24);
            int op = random.nextInt(100);
            if (op < 40) cache.get(key);
            else if (op < 70) cache.put(key, i);
            else if (op < 80) cache.put(key, i, 1 + random.nextInt(20));
            else if (op < 88) cache.remove(key);
            else if (op < 92) cache.peek(key);
            else if (op < 95) cache.sweep(4);
            else if (op < 96) cache.clear();
            else clock.advance(random.nextInt(10));
            CacheStats s = cache.stats();
            if (s.inserts != cache.size() + s.left()) {
                sum = "after operation " + i + ": inserts " + s.inserts
                        + ", live " + cache.size() + ", left " + s.left();
            }
        }
        check("6 inserts = live + left after each of 20,000 random operations",
                sum == null, String.valueOf(sum));
        CacheStats s = cache.stats();
        String differ = null;
        for (RemovalCause cause : RemovalCause.values()) {
            if (told.getOrDefault(cause, 0L) != s.exits(cause)) {
                differ = cause + ": told " + told.getOrDefault(cause, 0L)
                        + ", counted " + s.exits(cause);
            }
        }
        check("7 over those operations every exit was told exactly once, for"
                + " every cause", differ == null && twice.isEmpty(),
                String.valueOf(differ));
    }
}
