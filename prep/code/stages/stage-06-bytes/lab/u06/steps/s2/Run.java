package lab.u06.steps.s2;

import java.util.List;
import lab.oracle.Invariants;

/**
 * Step 2. The cache is handed a weigher, each node carries its weight, and the
 * cache keeps the total. Nothing is bounded by it yet: the eviction still counts
 * entries. The run shows the total following every path an entry takes (in,
 * updated, removed, cleared), and then the total going over the budget.
 */
public final class Run {
    public static void main(String[] args) {
        Cache<String, String> cache = new CacheBuilder<String, String>()
                .capacity(10)
                .weigher((key, value) -> value.length())
                .build();
        System.out.println("capacity(10) and a weigher: an entry weighs the "
                + "length of its value");
        cache.put("a", "aaa");
        cache.put("b", "bbb");
        line("put a, put b, 3 bytes each", cache);
        cache.put("a", "a");
        line("put a again, 1 byte", cache);
        cache.remove("b");
        line("remove b", cache);
        cache.clear();
        line("clear", cache);
        boolean follows = cache.audit().weight == 0;

        cache.put("a", "aaa");
        cache.put("b", "bbb");
        cache.put("c", "ccc");
        cache.put("d", "ddddd");
        line("put a, b, c of 3, d of 5", cache);
        long weight = cache.audit().weight;
        List<String> broken = Invariants.check(cache.audit());
        System.out.println("the sheet: " + broken);

        Cache<String, String> plain = new Cache<>(2);
        plain.put("a", "a long value");
        plain.put("b", "another long value");
        plain.put("c", "c");
        System.out.println("no weigher, new Cache(2), three puts      keys "
                + plain.keys() + "   weight " + plain.audit().weight);

        boolean shown = follows && weight == 14 && broken.size() == 1
                && broken.get(0).startsWith("I9") && plain.audit().weight == 2;
        System.out.println(shown
                ? "VERDICT: PASS  weight " + weight + ", budget 10: "
                        + "counted, not bounded; no weigher: weight "
                        + plain.audit().weight + ", 2 entries"
                : "VERDICT: FAIL  the weight was not what the page says");
    }

    private static void line(String what, Cache<String, String> cache) {
        System.out.println(String.format("  %-28s keys %-14s weight %d", what,
                cache.keys(), cache.audit().weight));
    }
}
