import java.util.ArrayList;
import java.util.List;
import models.LevelSpec;
import models.ManualClock;
import services.LeveledCache;

/**
 * Grades the fifteen-minute rep: a level added and a level removed while the
 * cache runs, as LeveledCache.grow() and LeveledCache.shrink(). Seven checks,
 * through what a caller can see; it stops at the first that does not hold.
 */
public final class Absorb {
    private static int passed;
    private static final int CHECKS = 7;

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

    private static LeveledCache<String, String> levels(int max,
            List<String> heard) {
        return new LeveledCache<>(max, i -> new LevelSpec(1, "LRU", 1, 1),
                new ManualClock(), event -> heard.add(event.cause + " "
                + event.key), null, 5);
    }

    private static void run() {
        List<String> heard = new ArrayList<>();
        LeveledCache<String, String> cache = levels(1, heard);
        cache.put("a", "A");
        cache.put("b", "B");
        boolean dropped = heard.equals(List.of("EVICTED a"));
        heard.clear();
        int now = cache.grow();
        check("grow adds a level now, past the limit it was built with",
                dropped && now == 2 && cache.levels() == 2,
                "one level allowed; grow() returned " + now + ", levels() is "
                        + cache.levels());
        cache.put("c", "C");
        check("the new level takes the next victim",
                heard.isEmpty() && cache.keys(1).contains("b")
                        && "B".equals(cache.get("b")),
                "after put c the listener heard " + heard + " and L2 holds "
                        + cache.keys(1));

        heard.clear();
        List<String> low = cache.keys(1);
        now = cache.shrink();
        check("shrink removes the bottom level and tells what was in it",
                now == 1 && cache.levels() == 1 && low.size() == 1
                        && heard.equals(List.of("EVICTED " + low.get(0)))
                        && cache.get(low.get(0)) == null,
                "L2 held " + low + "; shrink() returned " + now + ", heard "
                        + heard);

        heard.clear();
        String top = cache.keys(0).get(0);
        cache.put("d", "D");
        check("after shrink the cache does not grow back by itself",
                cache.levels() == 1 && heard.equals(List.of("EVICTED " + top)),
                "a put into the one level left: levels() is " + cache.levels()
                        + ", heard " + heard);

        boolean refused = false;
        try {
            cache.shrink();
        } catch (IllegalStateException expected) {
            refused = true;
        }
        check("the last level cannot be removed",
                refused && cache.levels() == 1 && cache.keys(0).contains("d"),
                "shrink() on one level must throw IllegalStateException and "
                        + "change nothing");

        heard.clear();
        LeveledCache<String, String> linked = levels(2, heard);
        linked.put("parent", "1");
        linked.put("child", "2");
        linked.addDependency("child", "parent");
        linked.shrink();
        check("what was computed from an entry that left with its level leaves "
                + "too",
                heard.equals(List.of("EVICTED parent", "DEPENDENCY child"))
                        && linked.keys(0).isEmpty(),
                "parent was in L2, child in L1; after shrink the listener heard "
                        + heard + " and L1 holds " + linked.keys(0));

        heard.clear();
        LeveledCache<String, String> wide = levels(2, heard);
        wide.grow();
        wide.grow();
        for (String key : new String[] {"a", "b", "c", "d", "e"}) {
            wide.put(key, key);
        }
        List<String> all = new ArrayList<>();
        for (int i = 0; i < wide.levels(); i++) all.addAll(wide.keys(i));
        check("grown levels are used in order, one key in one level",
                wide.levels() == 3 && all.size() == 3
                        && heard.equals(List.of("EVICTED a", "EVICTED b")),
                "three levels of one after two grows; five puts; levels "
                        + wide.levels() + ", keys " + all + ", heard " + heard);
    }
}
