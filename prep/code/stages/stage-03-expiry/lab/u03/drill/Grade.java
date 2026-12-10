import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Objects;
import java.util.Random;
import models.ManualClock;
import services.Cache;
import services.CacheBuilder;
import strategies.LruPolicy;

/**
 * Grades a rebuilt stage three through what a caller can see and nothing else: the
 * builder, the two older constructors, get, put with and without a time to live,
 * size, keys and sweep, with a ManualClock moved by hand. Ten checks; it stops at
 * the first one that does not hold and says which.
 */
public final class Grade {
    private static final int CHECKS = 10;
    private static int passed;

    public static void main(String[] args) {
        try {
            run();
            System.out.println("VERDICT: PASS  " + passed + " of " + CHECKS
                    + " checks");
        } catch (Wrong wrong) {
            System.out.println("  NOT YET  " + wrong.getMessage());
            System.out.println("VERDICT: FAIL  " + passed + " of " + CHECKS
                    + " checks; stopped at the first that did not hold");
        } catch (RuntimeException thrown) {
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

    private static CacheBuilder<String, String> with(int capacity, ManualClock clock) {
        return new CacheBuilder<String, String>().capacity(capacity).clock(clock);
    }

    private static void run() {
        String core = core();
        check("1 new Cache(capacity) is still LRU: 20,000 operations agree with a "
                + "LinkedHashMap", core == null, String.valueOf(core));

        ManualClock clock = new ManualClock();
        Cache<String, String> cache = with(3, clock).build();
        cache.put("a", "1", 10);
        cache.put("c", "3");
        clock.advance(9);
        String early = cache.get("a");
        clock.advance(1);
        String onTime = cache.get("a");
        clock.advance(1_000_000);
        check("2 a time to live: returned one tick before the deadline, not at it; "
                + "none: never expires",
                "1".equals(early) && onTime == null && "3".equals(cache.get("c")),
                "tick 9 gave " + early + ", tick 10 gave " + onTime);

        clock = new ManualClock();
        cache = with(3, clock).build();
        cache.put("a", "1");
        cache.put("b", "2", 5);
        cache.put("c", "3");
        cache.get("b");
        clock.advance(5);
        cache.put("d", "4");
        check("3 an expired entry nobody read leaves before any live one",
                "1".equals(cache.get("a")) && cache.get("b") == null
                        && cache.size() == 3,
                "after put d on a full cache with b dead, get a gave "
                        + cache.get("a") + " and size is " + cache.size());

        clock = new ManualClock();
        cache = with(2, clock).policy("LFU").build();
        cache.put("a", "1", 5);
        cache.get("a");
        cache.get("a");
        clock.advance(5);
        cache.put("a", "2");
        cache.put("b", "3");
        cache.put("c", "4");
        check("4 an expired entry that is put again is a new entry: under LFU its "
                + "count starts again", cache.get("a") == null
                        && "3".equals(cache.get("b")),
                "a kept the count it had before it expired, so b left instead");

        clock = new ManualClock();
        cache = with(3, clock).build();
        cache.put("x", "1", 10);
        clock.advance(8);
        cache.put("x", "2", 10);
        clock.advance(4);
        cache.put("y", "9");
        String at12 = cache.get("x");
        clock.advance(6);
        String at18 = cache.get("x");
        check("5 an update moves the deadline: put at 0 and at 8 for 10, alive at "
                + "12, gone at 18", "2".equals(at12) && at18 == null,
                "tick 12 gave " + at12 + ", tick 18 gave " + at18);

        clock = new ManualClock();
        cache = with(3, clock).build();
        cache.put("k", "old", 5);
        clock.advance(2);
        cache.put("k", "new");
        clock.advance(3);
        cache.put("w", "9");
        String kept = cache.get("k");
        cache.put("j", "old", 5);
        clock.advance(5);
        cache.get("j");
        cache.put("j", "new");
        cache.put("v", "9");
        check("6 a key put again outlives the deadline its earlier value had",
                "new".equals(kept) && "new".equals(cache.get("j")),
                "get k gave " + kept + ", get j gave " + cache.get("j"));

        clock = new ManualClock();
        cache = with(10, clock).build();
        cache.put("a", "1", 5);
        cache.put("b", "2", 5);
        cache.put("c", "3", 5);
        cache.put("p", "4");
        clock.advance(5);
        int before = cache.size();
        int first = cache.sweep(2);
        int second = cache.sweep(10);
        check("7 sweep clears the dead, at most as many as it is told, and says how "
                + "many", before == 4 && first == 2 && second == 1
                        && cache.size() == 1,
                "size " + before + ", sweep(2) gave " + first + ", sweep(10) gave "
                        + second + ", size " + cache.size());

        clock = new ManualClock();
        Cache<String, String> sliding = with(3, clock).expireAfterAccess(10).build();
        sliding.put("s", "1");
        ManualClock clock2 = new ManualClock();
        Cache<String, String> fixed = with(3, clock2).expireAfterWrite(10).build();
        fixed.put("s", "1");
        clock.advance(8);
        clock2.advance(8);
        sliding.get("s");
        fixed.get("s");
        clock.advance(8);
        clock2.advance(8);
        String slid = sliding.get("s");
        String stayed = fixed.get("s");
        clock.advance(10);
        check("8 expire after access: a read starts the time again; expire after "
                + "write: it does not", "1".equals(slid) && stayed == null
                        && sliding.get("s") == null,
                "at tick 16 after a read at 8: after access gave " + slid
                        + ", after write gave " + stayed);

        Cache<String, String> open = new CacheBuilder<String, String>().build();
        for (int i = 0; i < 1000; i++) open.put("k" + i, "v");
        Cache<String, String> ruled = new Cache<>(2, new LruPolicy<>());
        ruled.put("a", "1");
        ruled.put("b", "2");
        ruled.get("a");
        ruled.put("c", "3");
        boolean refused = false;
        try {
            new CacheBuilder<String, String>().policy("NEWEST");
        } catch (IllegalArgumentException expected) {
            refused = true;
        }
        check("9 builder: no capacity evicts nothing; new Cache(n, rule) works; "
                + "unknown rule refused", open.size() == 1000
                        && String.valueOf(ruled.keys()).equals("[a, c]") && refused,
                "size " + open.size() + ", keys " + ruled.keys() + ", refused "
                        + refused);

        String dead = neverReturned();
        check("10 30,000 random operations, 4 rules, 2 policies: no expired value "
                + "is ever returned", dead == null,
                String.valueOf(dead));
    }

    private static String core() {
        Random random = new Random(7);
        Cache<Integer, Integer> cache = new Cache<>(8);
        LinkedHashMap<Integer, Integer> model = new LinkedHashMap<>(16, 0.75f,
                true) {
            @Override
            protected boolean removeEldestEntry(Map.Entry<Integer, Integer> eldest) {
                return size() > 8;
            }
        };
        for (int i = 0; i < 20000; i++) {
            int key = random.nextInt(24);
            if (random.nextBoolean()) {
                if (!Objects.equals(cache.get(key), model.get(key))) {
                    return "operation " + i + ": get " + key + " differs";
                }
            } else {
                cache.put(key, i);
                model.put(key, i);
            }
            if (!cache.keys().equals(new ArrayList<>(model.keySet()))) {
                return "operation " + i + ": keys " + cache.keys() + ", a "
                        + "LinkedHashMap has " + model.keySet();
            }
        }
        return null;
    }

    private static String neverReturned() {
        String[] rules = {"LRU", "LFU", "FIFO", "CLOCK"};
        int each = 30000 / (rules.length * 2);
        for (String rule : rules) {
            for (boolean sliding : new boolean[] {false, true}) {
                Random random = new Random(11);
                ManualClock clock = new ManualClock();
                CacheBuilder<Integer, Integer> builder =
                        new CacheBuilder<Integer, Integer>().capacity(8).policy(rule)
                        .clock(clock);
                if (sliding) builder.expireAfterAccess(7);
                Cache<Integer, Integer> cache = builder.build();
                Map<Integer, long[]> model = new HashMap<>();
                for (int i = 0; i < each; i++) {
                    int key = random.nextInt(24);
                    int op = random.nextInt(100);
                    long now = clock.now();
                    if (op < 45) {
                        Integer got = cache.get(key);
                        long[] known = model.get(key);
                        if (got == null) continue;
                        if (known == null || known[0] != got) {
                            return rule + ": get " + key + " gave " + got
                                    + ", which was not the last value written";
                        }
                        if (known[2] <= now) {
                            return rule + ": get " + key + " at tick " + now
                                    + " gave a value that expired at " + known[2];
                        }
                        if (sliding && known[1] > 0) known[2] = now + known[1];
                    } else if (op < 80) {
                        long ttl = random.nextInt(3) == 0 ? 1 + random.nextInt(20)
                                : -1;
                        if (ttl > 0) {
                            cache.put(key, i, ttl);
                        } else {
                            cache.put(key, i);
                            ttl = sliding ? 7 : 0;
                        }
                        model.put(key, new long[] {i, ttl,
                            ttl == 0 ? Long.MAX_VALUE : now + ttl});
                    } else if (op < 95) {
                        clock.advance(1 + random.nextInt(5));
                    } else {
                        cache.sweep(1 + random.nextInt(4));
                    }
                }
            }
        }
        return null;
    }
}
