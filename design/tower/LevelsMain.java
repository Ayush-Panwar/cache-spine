//@file 11
import java.util.ArrayList;
import java.util.List;
import models.LevelSpec;
import models.ManualClock;
import services.LeveledCache;

/**
 * Levels of whole caches: a victim moves down, a hit moves up, the last level
 * grows, and a move is not an exit.
 */
public class LevelsMain {
    public static void main(String[] args) {
        ManualClock clock = new ManualClock();
        List<String> heard = new ArrayList<>();
        LevelSpec[] specs = {
            new LevelSpec(2, "LRU", 1, 2),
            new LevelSpec(2, "LRU", 4, 8),
            new LevelSpec(2, "LFU", 16, 32),
        };
        LeveledCache<String, String> cache = new LeveledCache<>(3, i -> specs[i],
                clock, event -> heard.add(event.toString()), null, 5);

        System.out.println("up to 3 levels of 2 entries each; it starts with one");
        for (String key : new String[] {"a", "b", "c", "d", "e"}) {
            cache.put(key, key.toUpperCase());
        }
        show(cache);
        System.out.println("  five puts, no exit told to the outside: " + heard);

        System.out.println("a hit lower down moves the entry to L1");
        System.out.println("  get a -> " + cache.get("a") + "   time "
                + cache.lastTime() + ": three reads on the way down, then the "
                + "writes of the move");
        show(cache);

        System.out.println("the last level is full and may not grow: now an entry "
                + "really leaves");
        cache.put("f", "F");
        cache.put("g", "G");
        show(cache);
        System.out.println("  told to the outside: " + heard);
        heard.clear();

        System.out.println("a write of a key held lower down: one key, one level");
        cache.put("c", "C2");
        show(cache);
        System.out.println("  told to the outside: " + heard);
        heard.clear();

        System.out.println("delete removes it wherever it is");
        System.out.println("  remove e -> " + cache.remove("e") + "   told: "
                + heard);
        heard.clear();

        System.out.println("a deadline travels with the entry");
        LeveledCache<String, String> timed = new LeveledCache<>(2,
                i -> new LevelSpec(1, "LRU", 1,
                1), clock, event -> heard.add(event.toString()), null, 5);
        timed.put("t", "T", 10);
        timed.put("u", "U");
        clock.advance(10);
        System.out.println("  t demoted to L2 with its deadline; 10 ticks later "
                + "get t -> " + timed.get("t") + "   told: " + heard);

        heard.clear();

        System.out.println("a dependency holds across levels");
        LeveledCache<String, String> linked = new LeveledCache<>(2,
                i -> new LevelSpec(1, "LRU", 1,
                1), clock, event -> heard.add(event.toString()), null, 5);
        linked.put("base", "1");
        linked.put("derived", "2");
        linked.addDependency("derived", "base");
        System.out.println("  derived (L1) is computed from base (L2): L1 "
                + linked.keys(0) + " L2 " + linked.keys(1));
        linked.put("base", "10");
        System.out.println("  put base again        L1 " + linked.keys(0) + " L2 "
                + linked.keys(1) + "   told: " + heard);

        System.out.println("a loader behind the levels: only a miss at every level "
                + "loads");
        List<String> loadedKeys = new ArrayList<>();
        LeveledCache<String, String> loading = new LeveledCache<>(2,
                i -> new LevelSpec(1, "LRU", 1, 1), clock, null, key -> {
            loadedKeys.add(key);
            return "loaded " + key;
        }, 5);
        loading.put("a", "A");
        loading.put("b", "B");
        System.out.println("  get a (it is in L2) -> " + loading.get("a")
                + ", get z -> " + loading.get("z") + ", get z -> "
                + loading.get("z") + "   loader called for " + loadedKeys);

        System.out.println("per level: filled / capacity, and the average time of "
                + "the last 5 reads and writes");
        for (String line : cache.report()) System.out.println("  " + line);
    }

    private static void show(LeveledCache<String, String> cache) {
        StringBuilder line = new StringBuilder(" ");
        for (int i = 0; i < cache.levels(); i++) {
            line.append(" L").append(i + 1).append(' ').append(cache.keys(i));
        }
        System.out.println(line);
    }
}
