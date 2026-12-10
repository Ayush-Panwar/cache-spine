package lab.u08.steps.s1;

/**
 * Step 1. The cache of unit seven, unchanged, used as the only place a value
 * lives. The run shows what that costs: an evicted value is gone, and so is
 * everything when the process starts again.
 */
public final class Run {
    public static void main(String[] args) {
        Cache<String, String> cache = new Cache<>(2);
        cache.put("a", "1");
        cache.put("b", "2");
        cache.put("c", "3");
        System.out.println("new Cache(2); put a, b, c      keys " + cache.keys());
        String a = cache.get("a");
        System.out.println("  get a -> " + a
                + "                 it was evicted, and nothing else had it");

        Cache<String, String> restarted = new Cache<>(2);
        String c = restarted.get("c");
        System.out.println("the process starts again        keys "
                + restarted.keys());
        System.out.println("  get c -> " + c
                + "                 the newest write is gone too");

        boolean shown = a == null && c == null && cache.keys().size() == 2;
        System.out.println(shown
                ? "VERDICT: PASS  3 values written, " + cache.keys().size()
                        + " readable, 0 after a restart: the cache is the only copy"
                : "VERDICT: FAIL  the cache did not lose what the page says");
    }
}
