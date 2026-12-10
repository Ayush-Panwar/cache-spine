//@file 2
import services.Cache;
import strategies.LfuPolicy;
import strategies.Policies;

/**
 * The eviction rule behind one interface: four rules on one trace, a rule by name,
 * a rule changed while it runs.
 */
public class RulesMain {
    public static void main(String[] args) {
        System.out.println("one trace, capacity 2: put a, put b, get a, get a, get "
                + "b, put c");
        for (String name : new String[] {"LRU", "LFU", "FIFO", "CLOCK"}) {
            Cache<String, Integer> cache = new Cache<>(2, Policies.byName(name));
            cache.put("a", 1);
            cache.put("b", 2);
            cache.get("a");
            cache.get("a");
            cache.get("b");
            cache.put("c", 3);
            String left = cache.get("a") == null ? "a" : "b";
            System.out.printf("  %-6s evicted %s%n", name, left);
        }

        System.out.println("a rule nobody wrote");
        try {
            Policies.byName("NEWEST");
        } catch (IllegalArgumentException refused) {
            System.out.println("  refused: " + refused.getMessage());
        }

        System.out.println("the rule changed on a live cache: LRU, then LFU");
        Cache<String, Integer> cache = new Cache<>(3);
        cache.put("a", 1);
        cache.put("b", 2);
        cache.put("c", 3);
        cache.get("a");
        System.out.println("  under LRU             keys " + cache.keys());
        cache.setPolicy(new LfuPolicy<>());
        System.out.println("  switched to LFU       keys " + cache.keys()
                + "   the order is inherited, every count starts at 1");
        cache.get("b");
        cache.get("b");
        cache.put("d", 4);
        System.out.println("  get b, get b, put d   keys " + cache.keys()
                + "   c left: the coldest of the entries used once");
    }
}
