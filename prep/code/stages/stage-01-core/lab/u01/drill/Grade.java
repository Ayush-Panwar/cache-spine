import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Random;
import services.Cache;

/**
 * Grades a rebuilt cache through what a caller can see and nothing else: the
 * constructor, get, put, size and keys. It never looks inside. Eight checks; it stops
 * at the first one that does not hold and says which.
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

    private static void run() {
        Cache<String, Integer> cache = new Cache<>(2);
        check("1 a miss is null", cache.get("a") == null && cache.size() == 0,
                "an empty cache answered " + cache.get("a"));

        cache.put("a", 1);
        cache.put("b", 2);
        check("2 what was put is what get returns",
                Objects.equals(cache.get("a"), 1) && Objects.equals(cache.get("b"), 2)
                        && cache.size() == 2,
                "after put a=1, put b=2 the cache holds " + cache.keys());

        cache = new Cache<>(2);
        cache.put("a", 1);
        cache.put("b", 2);
        cache.put("c", 3);
        check("3 a put into a full cache evicts the least recently used",
                cache.get("a") == null && cache.size() == 2
                        && cache.keys().equals(List.of("b", "c")),
                "after put a, b, c at capacity 2 the keys are " + cache.keys());

        cache = new Cache<>(2);
        cache.put("a", 1);
        cache.put("b", 2);
        cache.get("a");
        cache.put("c", 3);
        check("4 a get is a use", cache.get("b") == null
                        && Objects.equals(cache.get("a"), 1),
                "after put a, b, get a, put c the keys are " + cache.keys());

        cache = new Cache<>(2);
        cache.put("a", 1);
        cache.put("b", 2);
        cache.put("a", 10);
        boolean sizeHeld = cache.size() == 2;
        cache.put("c", 3);
        check("5 a put of a key already there is a use, and replaces the value",
                sizeHeld && cache.get("b") == null
                        && Objects.equals(cache.get("a"), 10),
                "after put a, b, a=10, put c the keys are " + cache.keys());

        cache = new Cache<>(3);
        cache.put("a", 1);
        cache.put("b", 2);
        cache.put("c", 3);
        cache.get("a");
        check("6 keys() is coldest first", cache.keys().equals(List.of("b", "c", "a")),
                "after put a, b, c, get a the keys are " + cache.keys()
                        + ", wanted [b, c, a]");

        Cache<String, Integer> two = new Cache<>(2);
        check("7 capacity 0, capacity -1, a null key and a null value are refused",
                refuses(() -> new Cache<String, Integer>(0))
                        && refuses(() -> new Cache<String, Integer>(-1))
                        && refuses(() -> two.put(null, 1))
                        && refuses(() -> two.put("a", null)) && two.size() == 0,
                "one of the four was accepted, or a refused put left something behind");

        check("8 20,000 random gets and puts agree with a LinkedHashMap model",
                model() == null, String.valueOf(model()));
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
}
