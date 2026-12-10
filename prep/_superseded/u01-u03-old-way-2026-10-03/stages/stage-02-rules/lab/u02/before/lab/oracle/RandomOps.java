package lab.oracle;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;
import services.Cache;

/**
 * The oracle. It drives the cache through named edges, then through thousands of
 * random operations from fixed seeds. After EVERY operation it checks the invariant
 * sheet, and compares the cache with a slow model that is easy to believe: a plain
 * list of keys, searched on every use. It ends in one VERDICT line.
 *
 * stage.sh records what this prints as lab/entries/oracle.txt.
 */
public class RandomOps {

    /** The slow model: the order of use as a list of keys, coldest first. */
    static class Model {
        final int capacity;
        final List<Integer> order = new ArrayList<>();
        final Map<Integer, Integer> values = new HashMap<>();

        Model(int capacity) {
            this.capacity = capacity;
        }

        Integer get(int key) {
            if (!values.containsKey(key)) return null;
            order.remove(Integer.valueOf(key));
            order.add(key);
            return values.get(key);
        }

        void put(int key, int value) {
            if (values.containsKey(key)) {
                order.remove(Integer.valueOf(key));
            } else if (values.size() == capacity) {
                values.remove(order.remove(0));
            }
            order.add(key);
            values.put(key, value);
        }

        List<Integer> hottestFirst() {
            List<Integer> out = new ArrayList<>(order);
            java.util.Collections.reverse(out);
            return out;
        }
    }

    /** Where it broke (which edge or seed, after which call) and what was wrong. */
    static class Broken extends RuntimeException {
        final String where;

        Broken(String where, String what) {
            super(what);
            this.where = where;
        }
    }

    static long operations = 0;

    /** One operation on both, then every check. `value` null means the op is a get. */
    static void step(Cache<Integer, Integer> cache, Model model, int key, Integer value) {
        String op = value == null ? "get(" + key + ")" : "put(" + key + ", " + value + ")";
        operations++;
        if (value == null) {
            Integer got = cache.get(key);
            Integer want = model.get(key);
            if (got == null ? want != null : !got.equals(want)) {
                throw new Broken("after " + op, "it returned " + got
                    + " and the model says " + want);
            }
        } else {
            cache.put(key, value);
            model.put(key, value);
        }
        Map<String, Object> audit = cache.audit();
        String sheet = Invariants.check(audit);
        if (sheet != null) throw new Broken("after " + op, sheet);
        if (cache.size() != model.values.size()) {
            throw new Broken("after " + op, "size() is " + cache.size()
                + " and the model holds " + model.values.size());
        }
        if (!model.hottestFirst().equals(audit.get("listKeys"))) {
            throw new Broken("after " + op, "the order is " + audit.get("listKeys")
                + " and the model says " + model.hottestFirst());
        }
    }

    static boolean refuses(Runnable action) {
        try {
            action.run();
            return false;
        } catch (IllegalArgumentException | NullPointerException e) {
            return true;
        }
    }

    static void require(boolean held, String what) {
        if (!held) throw new Broken("", what);
    }

    // ------------------------------------------------------------ the named edges

    static void capacityZeroRefused() {
        require(refuses(() -> new Cache<Integer, Integer>(0)), "capacity 0 was accepted");
        require(refuses(() -> new Cache<Integer, Integer>(-1)), "capacity -1 was accepted");
    }

    static void nullRefusedAndNothingChanges() {
        Cache<Integer, Integer> cache = new Cache<>(2);
        Model model = new Model(2);
        step(cache, model, 1, 10);
        require(refuses(() -> cache.put(null, 5)), "put(null, 5) was accepted");
        require(refuses(() -> cache.put(2, null)), "put(2, null) was accepted");
        require(refuses(() -> cache.get(null)), "get(null) was accepted");
        require(cache.size() == 1, "a refused call changed the size to " + cache.size());
        step(cache, model, 1, null);
    }

    static void missChangesNothing() {
        Cache<Integer, Integer> cache = new Cache<>(2);
        Model model = new Model(2);
        step(cache, model, 9, null);
        step(cache, model, 1, 10);
        step(cache, model, 2, 20);
        step(cache, model, 9, null);
        step(cache, model, 3, 30);
        step(cache, model, 1, null);
    }

    static void capacityOne() {
        Cache<Integer, Integer> cache = new Cache<>(1);
        Model model = new Model(1);
        step(cache, model, 1, 10);
        step(cache, model, 2, 20);
        step(cache, model, 1, null);
        step(cache, model, 2, null);
        step(cache, model, 2, 21);
        step(cache, model, 3, 30);
    }

    static void replacingCountsAsUse() {
        Cache<Integer, Integer> cache = new Cache<>(2);
        Model model = new Model(2);
        step(cache, model, 1, 10);
        step(cache, model, 2, 20);
        step(cache, model, 1, 11);
        step(cache, model, 3, 30);
        step(cache, model, 1, null);
        step(cache, model, 2, null);
    }

    static void readSavesTheColdest() {
        Cache<Integer, Integer> cache = new Cache<>(3);
        Model model = new Model(3);
        step(cache, model, 1, 10);
        step(cache, model, 2, 20);
        step(cache, model, 3, 30);
        step(cache, model, 1, null);
        step(cache, model, 4, 40);
        step(cache, model, 1, null);
        step(cache, model, 2, null);
    }

    static void fullCacheLosesExactlyOne() {
        Cache<Integer, Integer> cache = new Cache<>(3);
        Model model = new Model(3);
        for (int k = 1; k <= 7; k++) step(cache, model, k, k * 10);
        for (int k = 1; k <= 7; k++) step(cache, model, k, null);
    }

    static int edges = 0;

    static void edge(String name, Runnable body) {
        try {
            body.run();
        } catch (Broken e) {
            throw new Broken("edge \"" + name + "\" " + e.where, e.getMessage());
        } catch (RuntimeException e) {
            throw new Broken("edge \"" + name + "\"", "it threw " + e);
        }
        edges++;
        System.out.println("edge  " + name + ": ok");
    }

    // ------------------------------------------------------------ the random runs

    static void seed(int seed) {
        int capacity = 1 + seed % 8;
        int keys = capacity * 2 + 1;
        Random random = new Random(seed);
        Cache<Integer, Integer> cache = new Cache<>(capacity);
        Model model = new Model(capacity);
        int gets = 0, puts = 0;
        try {
            for (int i = 0; i < 4000; i++) {
                int key = random.nextInt(keys);
                if (random.nextInt(100) < 55) {
                    step(cache, model, key, null);
                    gets++;
                } else {
                    step(cache, model, key, random.nextInt(1000));
                    puts++;
                }
            }
        } catch (Broken e) {
            throw new Broken("seed " + seed + " (capacity " + capacity + ") " + e.where,
                e.getMessage());
        } catch (RuntimeException e) {
            throw new Broken("seed " + seed + " (capacity " + capacity + ")",
                "it threw " + e);
        }
        System.out.println("seed  " + seed + ": capacity " + capacity + ", " + gets
            + " gets and " + puts + " puts: ok");
    }

    public static void main(String[] args) {
        int seeds = 0;
        try {
            edge("capacity zero is refused", RandomOps::capacityZeroRefused);
            edge("null is refused and changes nothing",
                RandomOps::nullRefusedAndNothingChanges);
            edge("a full cache loses exactly one", RandomOps::fullCacheLosesExactlyOne);
            edge("a read saves the coldest key", RandomOps::readSavesTheColdest);
            edge("replacing a value counts as a use", RandomOps::replacingCountsAsUse);
            edge("capacity one", RandomOps::capacityOne);
            edge("a miss changes nothing", RandomOps::missChangesNothing);
            for (int s = 1; s <= 8; s++) {
                seed(s);
                seeds++;
            }
        } catch (Broken e) {
            System.out.println("broken in " + e.where.trim());
            System.out.println("  " + e.getMessage());
            System.out.println("VERDICT: FAIL " + e.where.trim());
            return;
        }
        System.out.println("VERDICT: PASS " + edges + " edges, " + seeds + " seeds, "
            + operations + " operations; the sheet and the model held after each one");
    }
}
