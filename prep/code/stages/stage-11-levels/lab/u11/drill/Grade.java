import java.util.ArrayList;
import java.util.List;
import models.LevelSpec;
import models.ManualClock;
import services.LeveledCache;

/**
 * Grades a rebuilt stage eleven through what a caller can see and nothing else:
 * the constructor, put, get, remove, addDependency, levels, keys, lastTime,
 * report, and what the listener and the loader see. Thirteen checks; it stops at
 * the first one that does not hold and says which.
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

    private static final LevelSpec[] THREE = {
        new LevelSpec(2, "LRU", 1, 2),
        new LevelSpec(2, "LRU", 4, 8),
        new LevelSpec(2, "LRU", 16, 32),
    };

    private static LeveledCache<String, String> three(List<String> heard) {
        return new LeveledCache<>(3, i -> THREE[i], new ManualClock(),
                event -> heard.add(event.cause + " " + event.key), null, 5);
    }

    private static int levelOf(LeveledCache<String, String> cache, String key) {
        int found = -1;
        for (int i = 0; i < cache.levels(); i++) {
            if (!cache.keys(i).contains(key)) continue;
            if (found >= 0) return 99;
            found = i;
        }
        return found;
    }

    private static void run() {
        List<String> heard = new ArrayList<>();
        LeveledCache<String, String> cache = three(heard);
        check("it starts with one level", cache.levels() == 1,
                "levels() is " + cache.levels() + " before the first put");
        for (String key : new String[] {"a", "b", "c", "d", "e"}) {
            cache.put(key, key.toUpperCase());
        }
        check("a full level hands its victim down, and the last level grows",
                cache.levels() == 3 && levelOf(cache, "a") == 2
                        && levelOf(cache, "c") == 1 && levelOf(cache, "e") == 0,
                "after five puts into levels of two: levels " + cache.levels()
                        + ", a in " + levelOf(cache, "a") + ", c in "
                        + levelOf(cache, "c") + ", e in " + levelOf(cache, "e"));
        check("a move down is not an exit", heard.isEmpty(),
                "five puts, six slots, and the listener heard " + heard);

        String a = cache.get("a");
        check("a hit lower down moves the entry to L1",
                "A".equals(a) && levelOf(cache, "a") == 0 && heard.isEmpty(),
                "get a gave " + a + ", a is in level index " + levelOf(cache, "a")
                        + " (99 means two levels), heard " + heard);
        check("a get says what it cost", cache.lastTime() == 63,
                "reads of 1, 4, 16 and writes of 2, 8, 32 are 63; lastTime() is "
                        + cache.lastTime());

        cache.put("f", "F");
        cache.put("g", "G");
        check("an entry that leaves the last level is told, once",
                heard.equals(List.of("EVICTED b")) && cache.get("b") == null,
                "seven keys in six slots; the listener heard " + heard);
        heard.clear();

        cache.put("c", "C2");
        check("a write of a key held lower down leaves one copy",
                levelOf(cache, "c") == 0 && "C2".equals(cache.get("c")),
                "c is in level index " + levelOf(cache, "c")
                        + " (99 means two levels)");
        heard.clear();
        int below = levelOf(cache, "e");
        String e = cache.remove("e");
        check("a delete finds the key in any level",
                below > 0 && "E".equals(e) && levelOf(cache, "e") == -1
                        && heard.equals(List.of("REMOVED e")),
                "e was in level index " + below + "; remove gave " + e
                        + ", heard " + heard);

        heard.clear();
        ManualClock clock = new ManualClock();
        LeveledCache<String, String> timed = new LeveledCache<>(2,
                i -> new LevelSpec(1, "LRU", 1, 1), clock,
                event -> heard.add(event.cause + " " + event.key), null, 5);
        timed.put("t", "T", 10);
        timed.put("u", "U");
        clock.advance(9);
        String alive = timed.get("t");
        clock.advance(1);
        String dead = timed.get("t");
        check("a deadline travels with the entry, down and up",
                "T".equals(alive) && dead == null
                        && heard.equals(List.of("EXPIRED t")),
                "t had 10 ticks: at 9 get gave " + alive + ", at 10 " + dead
                        + ", heard " + heard);

        heard.clear();
        LeveledCache<String, String> linked = new LeveledCache<>(2,
                i -> new LevelSpec(1, "LRU", 1, 1), new ManualClock(),
                event -> heard.add(event.cause + " " + event.key), null, 5);
        linked.put("base", "1");
        linked.put("derived", "2");
        linked.addDependency("derived", "base");
        linked.put("base", "10");
        check("a dependency holds across levels",
                heard.equals(List.of("DEPENDENCY derived"))
                        && levelOf(linked, "derived") == -1
                        && levelOf(linked, "base") == 0,
                "base was in L2, derived in L1; after put base the listener "
                        + "heard " + heard);
        boolean refused = false;
        try {
            linked.addDependency("base", "nobody");
        } catch (IllegalStateException expected) {
            refused = true;
        }
        check("an edge to a key in no level is refused", refused,
                "addDependency(base, nobody) did not throw "
                        + "IllegalStateException");

        List<String> loaded = new ArrayList<>();
        LeveledCache<String, String> loading = new LeveledCache<>(2,
                i -> new LevelSpec(1, "LRU", 1, 1), new ManualClock(), null,
                key -> {
                    loaded.add(key);
                    return "loaded " + key;
                }, 5);
        loading.put("a", "A");
        loading.put("b", "B");
        String low = loading.get("a");
        String z = loading.get("z");
        String again = loading.get("z");
        check("only a miss at every level loads, once",
                "A".equals(low) && "loaded z".equals(z) && "loaded z".equals(again)
                        && loaded.equals(List.of("z")),
                "get a (in L2) gave " + low + "; the loader was called for "
                        + loaded);

        LeveledCache<String, String> counted = three(new ArrayList<>());
        for (String key : new String[] {"a", "b", "c"}) counted.put(key, "v");
        List<String> report = counted.report();
        check("each level reports how full it is and its average times",
                report.size() == 2
                        && report.get(0).equals("L1  2/2  avg read 0.00  avg write "
                                + "2.00")
                        && report.get(1).equals("L2  1/2  avg read 0.00  avg write "
                                + "8.00"),
                "after three puts report() is " + report);
    }
}
