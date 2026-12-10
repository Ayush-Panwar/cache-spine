import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Random;
import services.Cache;

/**
 * The grader of the rebuild. It uses only what a caller can use: the constructor, get,
 * put, size and keys. It prints every check that passed, or stops at the first that did
 * not, and ends in one VERDICT line. The unit's runner grades the reference stage with
 * it and keeps what it printed in lab/u01/runs/grade-reference.txt.
 */
public final class Grade {
    private static int passed;
    private static final int CHECKS = 7;

    public static void main(String[] args) {
        try {
            run();
        } catch (RuntimeException thrown) {
            System.out.println("FAIL  check " + (passed + 1) + " threw " + thrown);
        }
        System.out.println("VERDICT: " + (passed == CHECKS ? "PASS" : "FAIL")
            + "  " + passed + " of " + CHECKS + " checks");
    }

    private static void run() {
        Cache<String, Integer> cache = new Cache<>(2);
        cache.put("a", 1);
        cache.put("b", 2);
        if (!check("a get returns what was put, and a miss is null",
            Objects.equals(cache.get("a"), 1) && cache.get("zz") == null)) return;

        cache.put("c", 3);
        if (!check("a put into a full cache evicts the least recently used key",
            cache.get("b") == null && cache.keys().equals(List.of("a", "c"))
                && cache.size() == 2)) return;

        cache.put("a", 10);
        cache.put("d", 4);
        if (!check("a put of a key already there is a use, and evicts nobody",
            Objects.equals(cache.get("a"), 10) && cache.get("c") == null
                && cache.keys().equals(List.of("d", "a")))) return;

        Cache<String, Integer> one = new Cache<>(1);
        one.put("a", 1);
        one.put("b", 2);
        one.put("b", 3);
        if (!check("capacity 1 works",
            one.keys().equals(List.of("b")) && Objects.equals(one.get("b"), 3)
                && one.get("a") == null && one.size() == 1)) return;

        if (!check("a capacity below 1 is refused",
            refuses(() -> new Cache<String, Integer>(0))
                && refuses(() -> new Cache<String, Integer>(-1)))) return;

        Cache<String, Integer> full = new Cache<>(2);
        full.put("a", 1);
        full.put("b", 2);
        if (!check("a null key and a null value are refused, and change nothing",
            refuses(() -> full.put(null, 1)) && refuses(() -> full.put("c", null))
                && full.keys().equals(List.of("a", "b")))) return;

        String wrong = null;
        long operations = 0;
        for (long seed = 1; seed <= 6 && wrong == null; seed++) {
            Random random = new Random(seed);
            Cache<Integer, Integer> mine = new Cache<>(8);
            LinkedHashMap<Integer, Integer> model = new LinkedHashMap<>(16, 0.75f, true) {
                @Override
                protected boolean removeEldestEntry(Map.Entry<Integer, Integer> eldest) {
                    return size() > 8;
                }
            };
            for (int i = 0; i < 3000 && wrong == null; i++) {
                int key = random.nextInt(24);
                operations++;
                if (random.nextBoolean()) {
                    Integer got = mine.get(key);
                    Integer want = model.get(key);
                    if (!Objects.equals(got, want)) {
                        wrong = "seed " + seed + " op " + i + ": get " + key + " gave " + got
                            + ", the model has " + want;
                    }
                } else {
                    int value = random.nextInt(1000);
                    mine.put(key, value);
                    model.put(key, value);
                }
                if (wrong == null && !mine.keys().equals(new ArrayList<>(model.keySet()))) {
                    wrong = "seed " + seed + " op " + i + ": keys " + mine.keys()
                        + ", the model has " + model.keySet();
                }
                if (wrong == null && mine.size() != model.size()) {
                    wrong = "seed " + seed + " op " + i + ": size " + mine.size()
                        + ", the model has " + model.size();
                }
            }
        }
        if (wrong != null) System.out.println("      " + wrong);
        check(operations + " random operations agree with a LinkedHashMap model",
            wrong == null);
    }

    private static boolean check(String what, boolean right) {
        if (right) passed++;
        System.out.println((right ? "PASS  " : "FAIL  ") + "check " + (right ? passed : passed + 1)
            + "  " + what);
        return right;
    }

    private static boolean refuses(Runnable call) {
        try {
            call.run();
            return false;
        } catch (IllegalArgumentException thrown) {
            return true;
        }
    }
}
