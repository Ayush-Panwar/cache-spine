package lab.oracle;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Random;
import java.util.function.Supplier;
import services.Cache;

/**
 * The oracle. First the edges an interviewer asks for by name, then random
 * operations from fixed seeds. After EVERY operation it checks the whole
 * invariant sheet, and it checks each answer against a model too slow to be
 * wrong. It ends in one line: VERDICT: PASS ... or VERDICT: FAIL ...
 */
public final class RandomOps {
    private static final long[] SEEDS = {11, 12, 13, 14, 15, 16, 17, 18};
    private static final int OPS_PER_SEED = 2_000;

    private static int edges;
    private static int operations;

    public static void main(String[] args) {
        String broke = namedEdges();
        for (long seed : SEEDS) {
            if (broke == null) broke = randomRun(seed);
        }
        if (broke == null) {
            System.out.println("VERDICT: PASS " + edges + " named edges and "
                + operations + " random operations; the sheet held after each");
        } else {
            System.out.println("VERDICT: FAIL " + broke);
            System.exit(1);
        }
    }

    // -------------------------------------------------------- the named edges

    private static String namedEdges() {
        String broke = null;
        broke = edge(broke, "capacity 0 is refused", () ->
            refused(() -> new Cache<Integer, String>(0)) ? null : "accepted");
        broke = edge(broke, "a negative capacity is refused", () ->
            refused(() -> new Cache<Integer, String>(-1)) ? null : "accepted");
        broke = edge(broke, "a miss returns null", () -> {
            Cache<Integer, String> c = new Cache<>(2);
            if (c.get(7) != null) return "get(7) on an empty cache had a value";
            return sheet(c);
        });
        broke = edge(broke, "a null key is refused, on get and on put", () -> {
            Cache<Integer, String> c = new Cache<>(2);
            if (!refused(() -> c.get(null))) return "get(null) was accepted";
            if (!refused(() -> c.put(null, "x"))) return "put(null, x) accepted";
            return c.size() == 0 ? sheet(c) : "a refused put changed the size";
        });
        broke = edge(broke, "a null value is refused, and nothing changes", () -> {
            Cache<Integer, String> c = new Cache<>(2);
            c.put(1, "A");
            c.put(2, "B");
            if (!refused(() -> c.put(3, null))) return "put(3, null) accepted";
            if (!refused(() -> c.put(1, null))) return "put(1, null) accepted";
            if (!Objects.equals(c.get(1), "A")) return "key 1 lost its value";
            return order(c, List.of(2, 1));
        });
        broke = edge(broke, "capacity 1: each new key evicts the last", () -> {
            Cache<Integer, String> c = new Cache<>(1);
            c.put(1, "A");
            c.put(2, "B");
            if (c.get(1) != null) return "key 1 is still held";
            return Objects.equals(c.get(2), "B") ? sheet(c) : "key 2 is not held";
        });
        broke = edge(broke, "the same key put twice is one entry", () -> {
            Cache<Integer, String> c = new Cache<>(3);
            c.put(1, "A");
            c.put(1, "A2");
            if (c.size() != 1) return "size is " + c.size() + ", wanted 1";
            return Objects.equals(c.get(1), "A2") ? sheet(c) : "old value is back";
        });
        broke = edge(broke, "an update on a full cache evicts nothing", () -> {
            Cache<Integer, String> c = new Cache<>(3);
            c.put(1, "A");
            c.put(2, "B");
            c.put(3, "C");
            c.put(3, "C2");
            if (c.size() != 3) return "size " + c.size() + ", wanted 3";
            return order(c, List.of(1, 2, 3));
        });
        broke = edge(broke, "a get counts as a use", () -> {
            Cache<Integer, String> c = new Cache<>(2);
            c.put(1, "A");
            c.put(2, "B");
            c.get(1);
            c.put(3, "C");
            if (c.get(1) == null) return "key 1 left although it was just read";
            return c.get(2) == null ? sheet(c) : "key 2 should have left";
        });
        broke = edge(broke, "an update counts as a use", () -> {
            Cache<Integer, String> c = new Cache<>(2);
            c.put(1, "A");
            c.put(2, "B");
            c.put(1, "A2");
            c.put(3, "C");
            if (c.get(1) == null) return "key 1 left although it was just written";
            return c.get(2) == null ? sheet(c) : "key 2 should have left";
        });
        return broke;
    }

    private static String edge(String before, String name, Supplier<String> body) {
        if (before != null) return before;
        edges++;
        String wrong;
        try {
            wrong = body.get();
        } catch (RuntimeException e) {
            wrong = "it threw " + e;
        }
        String mark = wrong == null ? "ok    edge  " : "FAIL  edge  ";
        System.out.println(mark + name);
        return wrong == null ? null : "edge \"" + name + "\": " + wrong;
    }

    private static boolean refused(Runnable action) {
        try {
            action.run();
            return false;
        } catch (RuntimeException e) {
            return true;
        }
    }

    private static String sheet(Cache<?, ?> cache) {
        return Invariants.firstBroken(cache);
    }

    private static String order(Cache<Integer, String> cache, List<Integer> want) {
        List<Integer> got = cache.audit().ruleKeysColdFirst();
        if (!got.equals(want)) {
            return "coldest first is " + got + ", wanted " + want;
        }
        return sheet(cache);
    }

    // ------------------------------------------------------ random operations

    /** The model: LRU with a list that is searched. O(n), and plainly right. */
    private static final class Model {
        final int capacity;
        final List<Integer> coldFirst = new ArrayList<>();
        final Map<Integer, String> values = new HashMap<>();

        Model(int capacity) { this.capacity = capacity; }

        String get(Integer key) {
            if (!values.containsKey(key)) return null;
            coldFirst.remove(key);
            coldFirst.add(key);
            return values.get(key);
        }

        void put(Integer key, String value) {
            if (!values.containsKey(key) && values.size() == capacity) {
                values.remove(coldFirst.remove(0));
            }
            coldFirst.remove(key);
            coldFirst.add(key);
            values.put(key, value);
        }
    }

    private static String randomRun(long seed) {
        Random random = new Random(seed);
        int capacity = 1 + (int) (seed % 8);
        int keys = capacity * 2 + 1;
        Cache<Integer, String> cache = new Cache<>(capacity);
        Model model = new Model(capacity);

        for (int i = 1; i <= OPS_PER_SEED; i++) {
            Integer key = random.nextInt(keys);
            String op;
            String wrong = null;
            try {
                if (random.nextInt(10) < 6) {
                    String value = "v" + i;
                    op = "put(" + key + ", " + value + ")";
                    cache.put(key, value);
                    model.put(key, value);
                } else {
                    op = "get(" + key + ")";
                    String got = cache.get(key);
                    String want = model.get(key);
                    if (!Objects.equals(got, want)) {
                        wrong = "returned " + got + ", the model says " + want;
                    }
                }
            } catch (RuntimeException e) {
                op = "an operation on key " + key;
                wrong = "threw " + e;
            }
            operations++;
            if (wrong == null) wrong = Invariants.firstBroken(cache);
            List<Integer> order = cache.audit().ruleKeysColdFirst();
            if (wrong == null && !order.equals(model.coldFirst)) {
                wrong = "coldest first is " + order + ", the model says "
                    + model.coldFirst;
            }
            if (wrong != null) {
                System.out.println("FAIL  seed " + seed + "  capacity " + capacity
                    + "  operation " + i + "  " + op);
                return "seed " + seed + ", operation " + i + ", " + op + ": "
                    + wrong;
            }
        }
        System.out.println("ok    seed " + seed + "  capacity " + capacity + "  "
            + OPS_PER_SEED + " operations");
        return null;
    }
}
