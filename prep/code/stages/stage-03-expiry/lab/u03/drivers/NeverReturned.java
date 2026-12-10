package lab.u03.drivers;

import java.util.HashMap;
import java.util.Map;
import java.util.Random;
import models.ManualClock;
import services.Cache;
import services.CacheBuilder;

/**
 * I4: no expired entry is ever returned. Random operations on the finished cache,
 * under every rule and both expiry policies, beside a model that knows each key's
 * last value and its deadline. A get may return null at any time (the entry may
 * have been evicted). What it may never return is a value whose deadline has
 * passed, or a value that was not the last one written.
 */
public final class NeverReturned {
    private static final String[] RULES = {"LRU", "LFU", "FIFO", "CLOCK"};
    private static final int OPS = 5000;
    private static long gets;
    private static long hits;
    private static long askedForDead;
    private static long returnedDead;
    private static long wrongValue;

    public static void main(String[] args) {
        for (String rule : RULES) {
            for (boolean sliding : new boolean[] {false, true}) {
                for (long seed = 1; seed <= 3; seed++) run(rule, sliding, seed);
            }
        }
        System.out.println("4 rules, 2 expiry policies, 3 seeds, " + OPS
                + " operations each");
        System.out.println("  gets " + gets + ", of which hits " + hits);
        System.out.println("  gets of a key whose deadline had passed: "
                + askedForDead);
        System.out.println("  of those, returned a value: " + returnedDead);
        System.out.println("  hits with a value that was not the last written: "
                + wrongValue);
        System.out.println(returnedDead == 0 && wrongValue == 0 && askedForDead > 0
                ? "VERDICT: PASS  I4 held: " + askedForDead
                        + " reads of an expired key, 0 returned"
                : "VERDICT: FAIL  I4: " + returnedDead + " expired values returned, "
                        + wrongValue + " wrong values");
    }

    private static void run(String rule, boolean sliding, long seed) {
        Random random = new Random(seed);
        ManualClock clock = new ManualClock();
        CacheBuilder<Integer, Integer> builder = new CacheBuilder<Integer, Integer>()
                .capacity(8).policy(rule).clock(clock);
        if (sliding) builder.expireAfterAccess(7);
        Cache<Integer, Integer> cache = builder.build();
        // per key: the last value, its time to live, its deadline
        Map<Integer, long[]> model = new HashMap<>();
        for (int i = 0; i < OPS; i++) {
            int key = random.nextInt(24);
            int op = random.nextInt(100);
            long now = clock.now();
            if (op < 45) {
                gets++;
                Integer got = cache.get(key);
                long[] known = model.get(key);
                boolean dead = known != null && known[2] <= now;
                if (dead) askedForDead++;
                if (got != null) {
                    hits++;
                    if (dead) returnedDead++;
                    if (known == null || known[0] != got) wrongValue++;
                    if (sliding && known != null && known[1] > 0) {
                        known[2] = now + known[1];
                    }
                }
            } else if (op < 80) {
                int value = random.nextInt(1000);
                if (random.nextInt(3) == 0) {
                    long ttl = 1 + random.nextInt(20);
                    cache.put(key, value, ttl);
                    model.put(key, new long[] {value, ttl, now + ttl});
                } else {
                    cache.put(key, value);
                    long ttl = sliding ? 7 : 0;
                    model.put(key, new long[] {value, ttl,
                        ttl == 0 ? Long.MAX_VALUE : now + ttl});
                }
            } else if (op < 95) {
                clock.advance(1 + random.nextInt(5));
            } else {
                cache.sweep(1 + random.nextInt(4));
            }
        }
    }
}
