import services.Cache;

/**
 * The tests for the cache, with no test library: a check that counts, and an exit
 * code. These are the tests most people write first: what was put comes back, and a
 * full cache drops the oldest.
 */
public class CacheTests {
    private static int ran;
    private static int failed;

    private static void check(String name, boolean ok) {
        ran++;
        if (ok) return;
        failed++;
        if (failed <= 5) System.out.println("FAIL  " + name);
    }

    public static void main(String[] args) {
        Cache<String, Integer> cache = new Cache<>(2);
        check("a key never put is a miss", cache.get("x") == null);
        cache.put("a", 1);
        check("what was put comes back", cache.get("a") == 1);
        cache.put("a", 5);
        check("an update replaces the value", cache.get("a") == 5);

        cache.put("b", 2);
        cache.put("c", 3);
        check("full: the oldest leaves", cache.get("a") == null);
        check("the newest two are there", cache.get("b") == 2
                && cache.get("c") == 3);
        check("never more than the capacity", cache.size() == 2);

        check("remove returns the value", cache.remove("b") == 2);
        check("a removed key is a miss", cache.get("b") == null);

        System.out.println(failed == 0 ? ran + " checks, all passed"
                : failed + " of " + ran + " checks failed");
        System.exit(failed == 0 ? 0 : 1);
    }
}
