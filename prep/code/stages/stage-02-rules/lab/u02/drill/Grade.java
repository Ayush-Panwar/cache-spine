import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Random;
import services.Cache;
import strategies.Policies;

/**
 * Grades a rebuilt stage two through what a caller can see and nothing else: the two
 * constructors, get, put, size, keys, setPolicy and Policies.byName. It never looks
 * inside a rule. Eight checks; it stops at the first one that does not hold and says
 * which.
 */
public final class Grade {
    private static int passed;

    public static void main(String[] args) {
        try {
            run();
            System.out.println("VERDICT: PASS  " + passed + " of 8 checks");
        } catch (Wrong wrong) {
            System.out.println("  NOT YET  " + wrong.getMessage());
            System.out.println("VERDICT: FAIL  " + passed + " of 8 checks; stopped at "
                    + "the first that did not hold");
        } catch (RuntimeException thrown) {
            System.out.println("  NOT YET  the cache threw " + thrown);
            System.out.println("VERDICT: FAIL  " + passed + " of 8 checks; stopped at "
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
        check("1 new Cache(capacity) is still LRU: 20,000 operations agree with a "
                + "LinkedHashMap", model() == null,
                String.valueOf(model()));

        Cache<String, Integer> cache = named(2, "LRU");
        cache.put("a", 1);
        cache.put("b", 2);
        cache.get("a");
        cache.put("c", 3);
        check("2 LRU by name: a read saves the entry",
                cache.get("b") == null && Objects.equals(cache.get("a"), 1),
                "after put a, b, get a, put c the keys are " + cache.keys());

        cache = named(2, "FIFO");
        cache.put("a", 1);
        cache.put("b", 2);
        cache.get("a");
        cache.put("a", 10);
        cache.put("c", 3);
        check("3 FIFO: neither a read nor an update saves the entry",
                cache.get("a") == null && Objects.equals(cache.get("b"), 2),
                "after put a, b, get a, put a=10, put c the keys are " + cache.keys());

        cache = named(3, "LFU");
        cache.put("a", 1);
        cache.put("b", 2);
        cache.put("c", 3);
        cache.get("a");
        cache.get("a");
        cache.get("b");
        cache.put("d", 4);
        boolean leastUsed = cache.keys().equals(List.of("d", "b", "a"));
        cache = named(3, "LFU");
        cache.put("a", 1);
        cache.put("b", 2);
        cache.put("c", 3);
        cache.get("b");
        cache.get("a");
        cache.get("c");
        cache.put("d", 4);
        check("4 LFU: the least used leaves; among equals, the one used longest ago",
                leastUsed && cache.keys().equals(List.of("d", "a", "c")),
                "the least used did not leave, or the tie went the wrong way: keys "
                        + cache.keys() + ", wanted [d, a, c]");

        cache = named(2, "CLOCK");
        cache.put("a", 1);
        cache.put("b", 2);
        cache.get("a");
        cache.put("c", 3);
        boolean secondChance = cache.size() == 2;
        cache.put("d", 4);
        check("5 CLOCK: a read gives a second chance, and only one",
                secondChance && cache.get("a") == null && cache.get("b") == null
                        && Objects.equals(cache.get("c"), 3),
                "after put a, b, get a, put c, put d the cache should hold c and d");

        check("6 a rule by name: lower case is accepted, an unknown name is refused",
                Policies.byName("lfu") != null && refuses(() -> Policies.byName("NEWEST")),
                "byName took a name that is not a rule, or refused lfu");

        cache = new Cache<>(3);
        cache.put("a", 1);
        cache.put("b", 2);
        cache.put("c", 3);
        cache.get("a");
        List<String> before = cache.keys();
        cache.setPolicy(Policies.byName("LFU"));
        List<String> after = cache.keys();
        cache.get("b");
        cache.get("b");
        cache.put("d", 4);
        check("7 setPolicy on a live cache: the order is inherited, then the new rule "
                + "decides", before.equals(after) && cache.size() == 3
                        && cache.get("c") == null
                        && cache.keys().equals(List.of("a", "d", "b")),
                "keys before the switch " + before + ", after " + after
                        + ", and after get b, get b, put d " + cache.keys());

        check("8 20,000 random operations, every rule, the rule switched now and then",
                random() == null, String.valueOf(random()));
    }

    private static boolean refuses(Runnable action) {
        try {
            action.run();
            return false;
        } catch (IllegalArgumentException | NullPointerException refused) {
            return true;
        }
    }

    /** Null when every answer matched; otherwise the first difference. */
    private static String model() {
        final int capacity = 8;
        Random random = new Random(7);
        Cache<Integer, Integer> cache = new Cache<>(capacity);
        LinkedHashMap<Integer, Integer> model = new LinkedHashMap<>(16, 0.75f, true) {
            @Override
            protected boolean removeEldestEntry(Map.Entry<Integer, Integer> eldest) {
                return size() > capacity;
            }
        };
        for (int i = 0; i < 20_000; i++) {
            int key = random.nextInt(24);
            if (random.nextBoolean()) {
                Integer got = cache.get(key);
                Integer want = model.get(key);
                if (!Objects.equals(got, want)) {
                    return "operation " + i + ": get " + key + " gave " + got
                            + ", the model has " + want;
                }
            } else {
                int value = random.nextInt(1000);
                cache.put(key, value);
                model.put(key, value);
            }
            if (cache.size() != model.size()
                    || !cache.keys().equals(new ArrayList<>(model.keySet()))) {
                return "operation " + i + ": keys " + cache.keys() + ", the model has "
                        + model.keySet();
            }
        }
        return null;
    }

    /**
     * Any rule, switched at random. What must hold whatever the rule: never more than
     * the capacity, keys() lists each entry once, a get returns the last value written
     * or null, and a key just written is there.
     */
    private static String random() {
        final int capacity = 8;
        String[] rules = {"LRU", "LFU", "FIFO", "CLOCK"};
        Random random = new Random(9);
        Map<Integer, Integer> written = new HashMap<>();
        Cache<Integer, Integer> cache = new Cache<>(capacity);
        for (int i = 0; i < 20_000; i++) {
            int key = random.nextInt(24);
            int op = random.nextInt(100);
            if (op < 45) {
                Integer got = cache.get(key);
                if (got != null && !got.equals(written.get(key))) {
                    return "operation " + i + ": get " + key + " gave " + got
                            + ", last written " + written.get(key);
                }
            } else if (op < 97) {
                int value = random.nextInt(1000);
                cache.put(key, value);
                written.put(key, value);
                if (!Objects.equals(cache.get(key), value)) {
                    return "operation " + i + ": put " + key + " and it is not there";
                }
            } else {
                cache.setPolicy(Policies.byName(rules[random.nextInt(rules.length)]));
            }
            List<Integer> keys = cache.keys();
            if (cache.size() > capacity || keys.size() != cache.size()
                    || new HashSet<>(keys).size() != keys.size()) {
                return "operation " + i + ": size " + cache.size() + ", keys " + keys;
            }
        }
        return null;
    }
}
