package lab.u03.drill;

import java.util.List;
import java.util.Map;
import java.util.Random;
import services.Cache;
import strategies.AfterAccess;
import strategies.AfterWrite;
import strategies.Policies;

/**
 * Grades getAverage(): the mean of the values of the LIVE entries, 0 when there
 * are none. What it expects is worked out from audit(): the values held, minus the
 * keys whose deadline has come. absorb.sh compiles this against your folder.
 */
public class AverageCheck {
    static long now = 0;
    static int cases = 0;

    static class Broken extends RuntimeException {
        Broken(String what) {
            super(what);
        }
    }

    static double expected(Cache<Integer, Integer> cache) {
        Map<String, Object> audit = cache.audit();
        List<?> keys = (List<?>) audit.get("listKeys");
        List<?> values = (List<?>) audit.get("listValues");
        Map<?, ?> deadlines = (Map<?, ?>) audit.get("deadlines");
        double sum = 0;
        int live = 0;
        for (int i = 0; i < keys.size(); i++) {
            Long deadline = (Long) deadlines.get(keys.get(i));
            if (deadline != null && now >= deadline) continue;
            sum += (Integer) values.get(i);
            live++;
        }
        return live == 0 ? 0 : sum / live;
    }

    static void same(Cache<Integer, Integer> cache, String when) {
        double want = expected(cache);
        double got = cache.getAverage();
        if (Math.abs(want - got) > 1e-9) {
            throw new Broken(when + ": getAverage() is " + got + " and the live "
                + "entries average " + want);
        }
    }

    static Cache<Integer, Integer> cache(int capacity, String rule, boolean access) {
        now = 0;
        return new Cache<>(capacity, Policies.byName(rule), () -> now, 5,
            access ? new AfterAccess() : new AfterWrite());
    }

    static void named(String name, Runnable body) {
        body.run();
        cases++;
        System.out.println("case  " + name + ": ok");
    }

    public static void main(String[] args) {
        try {
            named("an empty cache averages 0", () -> same(cache(3, "lru", false), "empty"));
            named("three live entries", () -> {
                Cache<Integer, Integer> c = cache(3, "lru", false);
                c.put(1, 10);
                c.put(2, 20);
                c.put(3, 60);
                same(c, "after three puts");
                if (Math.abs(c.getAverage() - 30) > 1e-9) throw new Broken("10, 20 and 60 "
                    + "average 30, and getAverage() is " + c.getAverage());
            });
            named("an expired entry nobody has cleared is not counted", () -> {
                Cache<Integer, Integer> c = cache(3, "lru", false);
                c.put(1, 100);
                c.put(2, 20, 0);
                c.put(3, 40, 0);
                now = 6;
                same(c, "at tick 6, with key 1 expired and still held");
                if (Math.abs(c.getAverage() - 30) > 1e-9) throw new Broken("20 and 40 are "
                    + "live and average 30, and getAverage() is " + c.getAverage());
            });
            named("every entry expired: 0", () -> {
                Cache<Integer, Integer> c = cache(3, "lru", false);
                c.put(1, 10);
                c.put(2, 20);
                now = 5;
                same(c, "at tick 5, with both expired");
            });
            named("a replaced value, an eviction and a sweep", () -> {
                Cache<Integer, Integer> c = cache(2, "lru", false);
                c.put(1, 10);
                c.put(1, 30);
                same(c, "after the value of 1 was replaced");
                c.put(2, 50);
                c.put(3, 70);
                same(c, "after 1 was evicted");
                now = 9;
                c.sweep(1);
                same(c, "after sweep(1)");
            });
            int seeds = 0;
            for (String rule : Policies.names()) {
                for (int seed = 1; seed <= 4; seed++) {
                    Random random = new Random(seed);
                    Cache<Integer, Integer> c = cache(1 + seed * 2, rule, seed % 2 == 0);
                    for (int i = 0; i < 2000; i++) {
                        int key = random.nextInt(12);
                        int dice = random.nextInt(10);
                        if (dice < 3) c.get(key);
                        else if (dice < 7) c.put(key, random.nextInt(1000));
                        else if (dice < 8) c.put(key, random.nextInt(1000), random.nextInt(9));
                        else if (dice < 9) now += 1 + random.nextInt(3);
                        else c.sweep(1 + random.nextInt(3));
                        same(c, "seed " + seed + " under " + rule + ", after call " + (i + 1));
                    }
                    seeds++;
                }
            }
            System.out.println("VERDICT: PASS " + cases + " cases, " + seeds
                + " seeds of 2000 calls; getAverage() matched the live entries each time");
        } catch (Broken e) {
            System.out.println("broken: " + e.getMessage());
            System.out.println("VERDICT: FAIL " + e.getMessage());
        }
    }
}
