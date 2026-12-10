import java.util.ArrayList;
import java.util.List;
import java.util.Random;
import services.Cache;
import services.CacheBuilder;

/**
 * Grades the ten-minute rep: cache.resize(n) changes the budget of a live cache.
 * Through the builder, put, peek, keys, resize and what the listener is told.
 * Six checks; it stops at the first one that does not hold and says which.
 */
public final class Absorb {
    private static int passed;
    private static final int CHECKS = 6;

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

    private static Cache<String, String> five(List<String> heard) {
        Cache<String, String> cache = new CacheBuilder<String, String>()
                .capacity(10)
                .weigher((key, value) -> value.length())
                .listener(event -> heard.add(event.toString()))
                .build();
        for (String key : new String[] {"a", "b", "c", "d", "e"}) {
            cache.put(key, key + key);
        }
        return cache;
    }

    private static void run() {
        List<String> heard = new ArrayList<>();
        Cache<String, String> cache = five(heard);
        cache.resize(5);
        check("1 shrink the budget from 10 to 5: the coldest leave until it "
                + "fits", cache.keys().toString().equals("[d, e]"),
                "five entries of 2, resize(5): keys " + cache.keys()
                        + ", expected [d, e]");
        check("2 every one of those exits is told, once, as an eviction",
                heard.toString().equals("[EVICTED a=aa, EVICTED b=bb, "
                        + "EVICTED c=cc]"), "the listener heard " + heard);

        heard.clear();
        cache.put("f", "ff");
        check("3 the new budget is the budget from then on",
                cache.keys().toString().equals("[e, f]")
                        && heard.toString().equals("[EVICTED d=dd]"),
                "put f of 2 under a budget of 5: keys " + cache.keys()
                        + ", told " + heard);

        heard.clear();
        cache.resize(10);
        cache.put("g", "gg");
        cache.put("h", "hh");
        check("4 growing the budget evicts nothing, and the room is usable",
                cache.keys().toString().equals("[e, f, g, h]")
                        && heard.isEmpty(),
                "resize(10), two more puts: keys " + cache.keys() + ", told "
                        + heard);

        boolean refused = false;
        try {
            cache.resize(0);
        } catch (IllegalArgumentException expected) {
            refused = true;
        }
        check("5 a budget of zero is refused, as it is at construction, and "
                + "nothing changes", refused
                && cache.keys().toString().equals("[e, f, g, h]"),
                "resize(0) " + (refused ? "threw, but keys " + cache.keys()
                        : "did not throw IllegalArgumentException"));

        String wrong = random();
        check("6 20,000 random operations with a resize now and then: never "
                + "over the budget of the moment", wrong == null,
                String.valueOf(wrong));
    }

    private static String random() {
        int budget = 12;
        Cache<Integer, Integer> cache = new CacheBuilder<Integer, Integer>()
                .capacity(budget)
                .weigher((key, value) -> value)
                .build();
        Random random = new Random(63);
        for (int i = 0; i < 20000; i++) {
            if (random.nextInt(40) == 0) {
                budget = 4 + random.nextInt(16);
                cache.resize(budget);
            } else {
                cache.put(random.nextInt(10), 1 + random.nextInt(4));
            }
            long held = 0;
            for (Integer k : cache.keys()) held += cache.peek(k);
            if (held > budget) {
                return "operation " + i + ": the cache holds " + held
                        + " under a budget of " + budget;
            }
        }
        return null;
    }
}
