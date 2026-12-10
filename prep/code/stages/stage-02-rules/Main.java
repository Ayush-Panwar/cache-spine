import services.Cache;

/**
 * An in-memory cache.
 *
 * Requirements
 *   1. get(key) returns the value, or null when the key is not there.
 *      put(key, value) stores it.
 *   2. It holds at most `capacity` entries. A put into a full cache first
 *      evicts the least recently used entry.
 *   3. A get, and a put of a key already there, both count as a use.
 *   4. get and put are O(1).
 *   5. A capacity below 1, a null key and a null value are refused.
 *   6. The eviction rule is chosen when the cache is built, by object or by
 *      name, and can be changed while it runs.
 *
 * Out of scope: more than one machine; values kept anywhere but the heap;
 * tables and queries.
 *
 * Ledger: each class, its job, and the stage that added it.
 *   models/
 *     Node             1   one entry: key, value, its links in the order
 *     NodeList         1   the doubly linked list of nodes, one sentinel
 *     Audit            1   a copy of the inside, for the invariant sheet
 *   services/
 *     Cache            1   the map, the capacity, get and put
 *   strategies/
 *     EvictionPolicy   2   the rule: told of each node, asked which is cold
 *     LruPolicy        2   and LfuPolicy, FifoPolicy, ClockPolicy: four rules
 *     Policies         2   a rule by its name
 */
public class Main {
    public static void main(String[] args) {
        System.out.println("the core: capacity 2, the least recently used entry "
                + "leaves first");
        Cache<String, Integer> cache = new Cache<>(2);
        cache.put("a", 1);
        cache.put("b", 2);
        System.out.println("put a=1, put b=2      keys " + cache.keys());
        System.out.println("get a -> " + cache.get("a") + "            keys "
                + cache.keys());
        cache.put("c", 3);
        System.out.println("put c=3               keys " + cache.keys()
                + "   b was the least recently used");
        System.out.println("get b -> " + cache.get("b"));
        cache.put("a", 10);
        System.out.println("put a=10              keys " + cache.keys()
                + "   an update is a use");
        System.out.println("get a -> " + cache.get("a"));
        System.out.println("size " + cache.size());
        try {
            new Cache<String, Integer>(0);
        } catch (IllegalArgumentException refused) {
            System.out.println("new Cache(0)          refused: "
                    + refused.getMessage());
        }
        try {
            cache.put(null, 1);
        } catch (IllegalArgumentException refused) {
            System.out.println("put(null, 1)          refused: "
                    + refused.getMessage());
        }
    }
}
