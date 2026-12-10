package lab.u13.drivers;

import java.util.ArrayList;
import java.util.List;
import java.util.Random;
import services.Cache;
import services.CacheBuilder;

/**
 * The two orders of the two wrappers, on one trace. pinning() last puts the pin
 * outermost: Pinning(Admission(rule)). admission() last puts admission outermost:
 * Admission(Pinning(rule)). A short trace is printed for both, then 20,000 seeded
 * operations are run on both and every answer and every state compared.
 */
public class Order {
    public static void main(String[] args) {
        System.out.println("capacity 3, least recently used; a is pinned; then d "
                + "is put twice");
        List<String> outer = trace(new CacheBuilder<String, String>().capacity(3)
                .admission().pinning(), "Pinning(Admission(LRU))");
        List<String> inner = trace(new CacheBuilder<String, String>().capacity(3)
                .pinning().admission(), "Admission(Pinning(LRU))");

        Cache<String, String> one = new CacheBuilder<String, String>().capacity(8)
                .admission().pinning().build();
        Cache<String, String> two = new CacheBuilder<String, String>().capacity(8)
                .pinning().admission().build();
        Random random = new Random(7);
        int ops = 20000;
        int differences = 0;
        for (int i = 0; i < ops; i++) {
            String key = "k" + random.nextInt(20);
            int op = random.nextInt(100);
            Object a;
            Object b;
            if (op < 40) {
                a = one.get(key);
                b = two.get(key);
            } else if (op < 80) {
                one.put(key, "v" + i);
                two.put(key, "v" + i);
                a = b = null;
            } else if (op < 88) {
                a = one.remove(key);
                b = two.remove(key);
            } else if (op < 95) {
                a = one.pin(key);
                b = two.pin(key);
            } else {
                a = one.unpin(key);
                b = two.unpin(key);
            }
            boolean same = java.util.Objects.equals(a, b)
                    && one.keys().equals(two.keys())
                    && one.stats().toString().equals(two.stats().toString());
            if (!same) differences++;
        }
        System.out.println(ops + " seeded operations on both: evicted "
                + one.stats().exits(models.RemovalCause.EVICTED) + " and "
                + two.stats().exits(models.RemovalCause.EVICTED) + ", refused "
                + one.stats().rejected + " and " + two.stats().rejected);
        System.out.println("operations after which the two differed: "
                + differences);
        System.out.println(outer.equals(inner) && differences == 0
                ? "VERDICT: PASS  the two orders gave the same " + outer.size()
                        + " lines and differed after 0 of " + ops + " operations"
                : "VERDICT: FAIL  the two orders differ: " + differences + " of "
                        + ops + " operations, short trace equal: "
                        + outer.equals(inner));
    }

    private static List<String> trace(CacheBuilder<String, String> builder,
            String name) {
        Cache<String, String> cache = builder.build();
        List<String> lines = new ArrayList<>();
        cache.put("a", "1");
        cache.put("b", "2");
        cache.put("c", "3");
        cache.pin("a");
        lines.add("three puts, pin a      keys " + cache.keys());
        cache.put("d", "4");
        lines.add("put d                  keys " + cache.keys() + "  refused "
                + cache.stats().rejected);
        cache.put("d", "4");
        lines.add("put d again            keys " + cache.keys() + "  refused "
                + cache.stats().rejected);
        System.out.println("  " + name);
        for (String line : lines) System.out.println("    " + line);
        return lines;
    }
}
