import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;
import lab.oracle.Invariants;
import models.ManualClock;
import services.Cache;
import services.CacheBuilder;

/**
 * The tests for the cache, with no test library: a check that counts, and an exit
 * code. Three layers. The edges, each named for the rule it holds. One replay
 * against a model that cannot be wrong. Then seeded random operations against the
 * same model, with the invariant sheet read after every one.
 *
 *   java CacheTests           every layer
 *   java CacheTests edges     one layer: edges, replay or random
 */
public class CacheTests {
    private static int ran;
    private static int failed;

    private static void check(String name, boolean ok) {
        ran++;
        if (ok) return;
        failed++;
        if (failed <= 5) System.out.println("FAIL  " + name);
    }

    public static void main(String[] args) {
        String layer = args.length == 0 ? "all" : args[0];
        if (layer.equals("all") || layer.equals("edges")) edges();
        if (layer.equals("all") || layer.equals("replay")) replay();
        if (layer.equals("all") || layer.equals("random")) random();
        System.out.println(failed == 0 ? ran + " checks, all passed"
                : failed + " of " + ran + " checks failed");
        System.exit(failed == 0 ? 0 : 1);
    }

    // ---- layer 1: the edges, one test a rule ----

    private static void edges() {
        Cache<String, Integer> cache = new Cache<>(2);
        check("a key never put is a miss", cache.get("a") == null);

        cache.put("a", 1);
        cache.put("b", 2);
        cache.put("c", 3);
        check("full: the least recently used leaves", cache.get("a") == null
                && cache.get("b") == 2 && cache.get("c") == 3);
        check("never more than the capacity", cache.size() == 2);

        cache = new Cache<>(2);
        cache.put("a", 1);
        cache.put("b", 2);
        cache.get("a");
        cache.put("c", 3);
        check("a read is a use", cache.peek("a") != null
                && cache.peek("b") == null);

        cache = new Cache<>(2);
        cache.put("a", 1);
        cache.put("b", 2);
        cache.put("a", 9);
        check("an update evicts nobody", cache.size() == 2
                && cache.peek("b") != null && cache.peek("a") == 9);
        cache.put("c", 3);
        check("an update is a use", cache.peek("a") != null
                && cache.peek("b") == null);

        cache = new Cache<>(2);
        cache.put("a", 1);
        cache.put("b", 2);
        check("remove returns the value", cache.remove("a") == 1);
        check("remove of an absent key returns null", cache.remove("a") == null);
        cache.put("c", 3);
        check("a removed entry gives its room back", cache.size() == 2
                && cache.peek("b") != null && cache.peek("c") != null);

        boolean refused = false;
        try {
            cache.put(null, 1);
        } catch (IllegalArgumentException e) {
            refused = true;
        }
        check("a null key is refused and nothing changes", refused
                && cache.size() == 2 && cache.peek("b") != null);

        cache = new Cache<>(1);
        cache.put("a", 1);
        cache.put("b", 2);
        check("a capacity of one keeps the newest", cache.peek("a") == null
                && cache.peek("b") == 2);

        ManualClock clock = new ManualClock();
        Cache<String, Integer> timed = new CacheBuilder<String, Integer>()
                .capacity(2).clock(clock).build();
        timed.put("t", 1, 10);
        clock.advance(9);
        check("one tick before its deadline an entry is live", timed.get("t") == 1);
        clock.advance(1);
        check("at its deadline an entry is gone", timed.get("t") == null
                && !timed.containsKey("t"));
    }

    // ---- layer 2: one replay against a model ----

    /** The model: the library's own map in access order, cut to the capacity. */
    private static Map<String, Integer> model(int capacity) {
        return new LinkedHashMap<>(16, 0.75f, true) {
            protected boolean removeEldestEntry(Map.Entry<String, Integer> e) {
                return size() > capacity;
            }
        };
    }

    private static void replay() {
        String[] script = {"put a", "put b", "get a", "put c", "get b", "put a",
            "put d", "remove c", "put e", "get a", "put f", "remove x", "get d"};
        run(new Cache<>(2), model(2), List.of(script), false);
    }

    // ---- layer 3: random operations, the model and the invariant sheet ----

    private static void random() {
        Random random = new Random(9);
        List<String> ops = new ArrayList<>();
        String[] verbs = {"put", "put", "get", "get", "remove"};
        for (int i = 0; i < 20000; i++) {
            ops.add(verbs[random.nextInt(verbs.length)] + " k"
                    + random.nextInt(8));
        }
        run(new Cache<>(4), model(4), ops, true);
    }

    /** One operation at a time on both; they must agree after every one. */
    private static void run(Cache<String, Integer> cache,
            Map<String, Integer> model, List<String> ops, boolean sheet) {
        int value = 0;
        for (String op : ops) {
            String verb = op.split(" ")[0];
            String key = op.split(" ")[1];
            Integer got = null;
            Integer want = null;
            if (verb.equals("put")) {
                cache.put(key, ++value);
                model.put(key, value);
            } else if (verb.equals("get")) {
                got = cache.get(key);
                want = model.get(key);
            } else {
                got = cache.remove(key);
                want = model.remove(key);
            }
            check(op + " returns what the model returns", got == null
                    ? want == null : got.equals(want));
            check(op + " leaves the keys the model has, in its order",
                    cache.keys().equals(new ArrayList<>(model.keySet())));
            if (sheet) {
                check(op + " breaks no invariant",
                        Invariants.check(cache.audit()).isEmpty());
            }
        }
    }
}
