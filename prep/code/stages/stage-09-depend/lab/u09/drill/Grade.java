import java.util.ArrayList;
import java.util.List;
import services.Cache;
import services.CacheBuilder;

/**
 * Grades a rebuilt stage nine through what a caller can see and nothing else: the
 * builder, put, get, peek, keys, size, remove, clear, addDependency, stats and
 * what the listener is told. It never looks at the graph. Thirteen checks; it
 * stops at the first one that does not hold and says which.
 */
public final class Grade {
    private static int passed;
    private static final int CHECKS = 13;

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
            System.out.println("  NOT YET  the cache threw " + thrown);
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

    /** price, tax, total from both, invoice from total; ten slots. */
    private static Cache<String, Integer> family(List<String> heard) {
        Cache<String, Integer> cache = new CacheBuilder<String, Integer>()
                .capacity(10)
                .listener(event -> heard.add(event.cause + " " + event.key))
                .build();
        cache.put("price", 100);
        cache.put("tax", 18);
        cache.put("total", 118);
        cache.put("invoice", 118);
        cache.addDependency("total", "price");
        cache.addDependency("total", "tax");
        cache.addDependency("invoice", "total");
        return cache;
    }

    private static boolean refuses(Cache<String, ?> cache, String child,
            String parent) {
        try {
            cache.addDependency(child, parent);
            return false;
        } catch (IllegalStateException refused) {
            return true;
        }
    }

    private static void run() {
        Cache<String, Integer> plain = new Cache<>(2);
        plain.put("a", 1);
        plain.put("a", 2);
        plain.put("b", 3);
        check("with no dependency declared, a put drops nothing",
                plain.keys().equals(List.of("a", "b")) && plain.peek("a") == 2,
                "keys " + plain.keys());

        List<String> heard = new ArrayList<>();
        Cache<String, Integer> cache = family(heard);
        check("an edge to an entry that is not in the cache is refused",
                refuses(cache, "total", "missing")
                        && refuses(cache, "missing", "total"),
                "addDependency did not throw IllegalStateException");

        cache.put("price", 200);
        check("a change drops what was computed from it, directly or not",
                cache.keys().equals(List.of("tax", "price")),
                "after put price the keys are " + cache.keys());
        check("each dropped entry is told once, with the cause DEPENDENCY",
                heard.equals(List.of("REPLACED price", "DEPENDENCY total",
                        "DEPENDENCY invoice")),
                "the listener heard " + heard);

        cache.put("total", 218);
        cache.put("price", 300);
        check("an entry that left took its edges with it",
                cache.peek("total") != null && cache.peek("total") == 218,
                "total was put again with no edge declared, and a put of price "
                        + "dropped it");

        heard.clear();
        Cache<String, Integer> second = family(heard);
        second.remove("tax");
        check("an entry that is removed takes its dependents with it",
                second.keys().equals(List.of("price")) && heard.equals(List.of(
                        "REMOVED tax", "DEPENDENCY total", "DEPENDENCY invoice")),
                "keys " + second.keys() + ", heard " + heard);

        heard.clear();
        Cache<String, Integer> third = family(heard);
        boolean ring = refuses(third, "price", "invoice");
        boolean itself = refuses(third, "tax", "tax");
        third.put("price", 300);
        check("an edge that would close a cycle is refused, and stores nothing",
                ring && itself && third.peek("price") != null
                        && third.keys().equals(List.of("tax", "price")),
                "ring refused " + ring + ", self refused " + itself
                        + ", keys after put price " + third.keys());

        heard.clear();
        Cache<String, Integer> fourth = family(heard);
        check("two ways down to the same entry is not a cycle",
                !refuses(fourth, "invoice", "price"),
                "invoice from price was refused");

        heard.clear();
        fourth.clear();
        check("clear tells every entry once",
                fourth.size() == 0 && heard.size() == 4,
                "size " + fourth.size() + ", heard " + heard);

        heard.clear();
        Cache<String, Integer> small = new CacheBuilder<String, Integer>()
                .capacity(4)
                .listener(event -> heard.add(event.cause + " " + event.key))
                .build();
        small.put("price", 100);
        small.put("total", 118);
        small.put("invoice", 128);
        small.put("other", 1);
        small.addDependency("total", "price");
        small.addDependency("invoice", "total");
        small.put("x", 2);
        check("a victim leaves with everything computed from it",
                small.keys().equals(List.of("other", "x")) && heard.equals(
                        List.of("EVICTED price", "DEPENDENCY total",
                                "DEPENDENCY invoice")),
                "keys " + small.keys() + ", heard " + heard);

        heard.clear();
        Cache<String, String> weighed = new CacheBuilder<String, String>()
                .capacity(10).weigher((key, value) -> value.length())
                .listener(event -> heard.add(event.cause + " " + event.key))
                .build();
        weighed.put("price", "ppp");
        weighed.put("total", "ttt");
        weighed.put("other", "oooo");
        weighed.addDependency("total", "price");
        weighed.put("total", "tttttt");
        check("a put never evicts what its own entry is computed from",
                "tttttt".equals(weighed.peek("total"))
                        && weighed.peek("price") != null
                        && weighed.peek("other") == null,
                "keys " + weighed.keys() + ", heard " + heard);

        List<String> loads = new ArrayList<>();
        List<Cache<String, Integer>> self = new ArrayList<>();
        Cache<String, Integer> live = new CacheBuilder<String, Integer>()
                .capacity(10).recomputeDependents()
                .loader(key -> {
            Cache<String, Integer> c = self.get(0);
            Integer value = null;
            if (key.equals("total")) value = c.get("price") + c.get("tax");
            if (key.equals("invoice")) {
                value = c.get("total") + c.get("price") / 10;
            }
            loads.add(key + "=" + value);
            return value;
        })
                .build();
        self.add(live);
        live.put("price", 100);
        live.put("tax", 18);
        live.put("total", 118);
        live.put("invoice", 128);
        live.addDependency("invoice", "price");
        live.addDependency("invoice", "total");
        live.addDependency("total", "price");
        live.addDependency("total", "tax");
        live.put("price", 200);
        check("with recomputeDependents each entry is loaded once, after what "
                + "it depends on",
                loads.equals(List.of("total=218", "invoice=238")),
                "the loads were " + loads);
        loads.clear();
        live.put("tax", 20);
        check("recomputed entries keep their edges",
                loads.equals(List.of("total=220", "invoice=240"))
                        && live.peek("invoice") == 240,
                "after a second change the loads were " + loads);
    }
}
