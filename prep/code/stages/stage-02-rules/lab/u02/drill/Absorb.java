import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import java.util.Random;
import services.Cache;
import strategies.Policies;

/**
 * Grades the ten-minute rep: a new rule, most recently used, added to a stage that
 * already has four, and switched to on a live cache. It asks for the rule by its
 * name, "MRU", and reads only what a caller can see. Six checks; it stops at the
 * first one that does not hold.
 */
public final class Absorb {
    private static int passed;

    public static void main(String[] args) {
        try {
            run();
            System.out.println("VERDICT: PASS  " + passed + " of 6 checks");
        } catch (Wrong wrong) {
            System.out.println("  NOT YET  " + wrong.getMessage());
            System.out.println("VERDICT: FAIL  " + passed + " of 6 checks; stopped at "
                    + "the first that did not hold");
        } catch (RuntimeException thrown) {
            System.out.println("  NOT YET  it threw " + thrown);
            System.out.println("VERDICT: FAIL  " + passed + " of 6 checks; stopped at "
                    + "the first that did not hold");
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

    private static Cache<String, Integer> named(int capacity, String rule) {
        return new Cache<>(capacity, Policies.<String, Integer>byName(rule));
    }

    private static void run() {
        check("1 the name MRU gives a rule", Policies.byName("MRU") != null,
                "byName(\"MRU\") returned nothing");

        Cache<String, Integer> cache = named(2, "MRU");
        cache.put("a", 1);
        cache.put("b", 2);
        cache.get("a");
        cache.put("c", 3);
        check("2 the entry used last leaves first",
                cache.get("a") == null && Objects.equals(cache.get("b"), 2)
                        && cache.size() == 2,
                "after put a, b, get a, put c the cache should hold b and c");

        cache = named(3, "MRU");
        cache.put("a", 1);
        cache.put("b", 2);
        cache.put("c", 3);
        cache.put("b", 20);
        cache.put("d", 4);
        check("3 an update is a use", cache.get("b") == null && cache.size() == 3,
                "after put a, b, c, put b=20, put d the cache should have lost b");

        cache = new Cache<>(3);
        cache.put("a", 1);
        cache.put("b", 2);
        cache.put("c", 3);
        cache.get("a");
        cache.setPolicy(Policies.byName("MRU"));
        boolean kept = cache.size() == 3;
        cache.put("d", 4);
        check("4 switched to on a live cache: it inherits the order of use",
                kept && cache.size() == 3 && cache.get("a") == null
                        && Objects.equals(cache.get("b"), 2),
                "after put a, b, c, get a under LRU, a switch to MRU and put d, the "
                        + "entry to leave is a, the one used last");

        String[] old = {"LRU", "LFU", "FIFO", "CLOCK"};
        String[] wanted = {"b", "b", "a", "b"};
        boolean untouched = true;
        for (int i = 0; i < old.length; i++) {
            cache = named(2, old[i]);
            cache.put("a", 1);
            cache.put("b", 2);
            cache.get("a");
            cache.put("c", 3);
            String left = cache.get("a") == null ? "a" : "b";
            untouched &= left.equals(wanted[i]);
        }
        check("5 the four rules that were there still evict what they evicted",
                untouched, "one of LRU, LFU, FIFO, CLOCK changed its victim");

        check("6 20,000 random operations agree with a model of most recently used",
                model() == null, String.valueOf(model()));
    }

    /** The model: a plain list in order of use; the last one in it leaves. */
    private static String model() {
        final int capacity = 8;
        Random random = new Random(5);
        Cache<Integer, Integer> cache = new Cache<>(capacity,
                Policies.<Integer, Integer>byName("MRU"));
        List<Integer> order = new ArrayList<>();
        java.util.Map<Integer, Integer> values = new java.util.HashMap<>();
        for (int i = 0; i < 20_000; i++) {
            Integer key = random.nextInt(24);
            if (random.nextBoolean()) {
                Integer got = cache.get(key);
                Integer want = values.get(key);
                if (want != null) {
                    order.remove(key);
                    order.add(key);
                }
                if (!Objects.equals(got, want)) {
                    return "operation " + i + ": get " + key + " gave " + got
                            + ", the model has " + want;
                }
            } else {
                int value = random.nextInt(1000);
                cache.put(key, value);
                if (values.containsKey(key)) {
                    order.remove(key);
                } else if (order.size() == capacity) {
                    values.remove(order.remove(order.size() - 1));
                }
                order.add(key);
                values.put(key, value);
            }
            if (cache.size() != order.size()) {
                return "operation " + i + ": size " + cache.size() + ", the model has "
                        + order.size();
            }
        }
        return null;
    }
}
