import java.util.HashMap;
import java.util.Map;
import java.util.Random;
import models.ManualClock;
import services.Cache;
import services.CacheBuilder;

/**
 * Grades the ten-minute rep: getAverage() on the cache of stage three, the average
 * of the values of the entries that are alive. Six checks through the builder, put,
 * get, keys and getAverage only; it stops at the first that does not hold.
 */
public final class Absorb {
    private static final int CHECKS = 6;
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

    private static void check(String name, double got, double want) {
        if (Math.abs(got - want) > 1e-9) {
            throw new Wrong(name + ": getAverage() gave " + got + ", the live "
                    + "entries average " + want);
        }
        passed++;
        System.out.println("  ok  " + name);
    }

    private static Cache<String, Integer> cache(int capacity, ManualClock clock) {
        return new CacheBuilder<String, Integer>().capacity(capacity).clock(clock)
                .build();
    }

    private static void run() {
        ManualClock clock = new ManualClock();
        Cache<String, Integer> cache = cache(3, clock);
        check("1 an empty cache averages 0", cache.getAverage(), 0);

        cache.put("a", 10);
        cache.put("b", 20);
        cache.put("c", 30);
        check("2 three entries: 10, 20, 30", cache.getAverage(), 20);

        cache.put("a", 40);
        check("3 an update counts the new value and not the old", cache.getAverage(),
                30);

        cache.put("d", 100);
        check("4 an evicted entry is not counted (b left; 40, 30, 100)",
                cache.getAverage(), 170.0 / 3);

        clock = new ManualClock();
        cache = cache(3, clock);
        cache.put("a", 10);
        cache.put("b", 20, 5);
        cache.put("c", 60);
        clock.advance(5);
        check("5 an expired entry nobody read is not counted (10 and 60)",
                cache.getAverage(), 35);

        String random = random();
        if (random != null) throw new Wrong("6 random operations: " + random);
        passed++;
        System.out.println("  ok  6 5,000 random operations: the average is always "
                + "that of the keys that are alive");
    }

    /**
     * The model knows each key's last value and deadline. Which keys the cache
     * still holds is asked of the cache (keys()), because the model does not know
     * what was evicted; of those, the ones whose deadline has passed do not count.
     */
    private static String random() {
        Random random = new Random(5);
        ManualClock clock = new ManualClock();
        Cache<String, Integer> cache = cache(6, clock);
        Map<String, long[]> model = new HashMap<>();
        for (int i = 0; i < 5000; i++) {
            String key = "k" + random.nextInt(16);
            int op = random.nextInt(100);
            if (op < 50) {
                int value = random.nextInt(1000);
                long ttl = random.nextInt(3) == 0 ? 1 + random.nextInt(10) : 0;
                cache.put(key, value, ttl);
                model.put(key, new long[] {value,
                    ttl == 0 ? Long.MAX_VALUE : clock.now() + ttl});
            } else if (op < 70) {
                cache.get(key);
            } else if (op < 85) {
                clock.advance(1 + random.nextInt(4));
            }
            double got = cache.getAverage();
            double sum = 0;
            int alive = 0;
            for (String held : cache.keys()) {
                long[] known = model.get(held);
                if (known[1] > clock.now()) {
                    sum += known[0];
                    alive++;
                }
            }
            double want = alive == 0 ? 0 : sum / alive;
            if (Math.abs(got - want) > 1e-6) {
                return "operation " + i + ", tick " + clock.now()
                        + ": getAverage() gave " + got + ", the live entries average "
                        + want;
            }
        }
        return null;
    }
}
