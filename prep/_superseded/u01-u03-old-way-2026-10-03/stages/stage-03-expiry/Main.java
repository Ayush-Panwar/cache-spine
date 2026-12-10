import services.Cache;

/*
 * A CACHE THAT FORGETS THE LEAST RECENTLY USED ENTRY
 *
 * Requirements
 *   R1  get(key) returns the value, or null for a miss. put(key, value) stores a
 *       new key or replaces the value of a held one.
 *   R2  The cache holds at most `capacity` entries. The capacity is given once,
 *       when the cache is made, and must be at least 1.
 *   R3  A put of a new key into a full cache first removes the least recently used
 *       entry. A get that hits, and every put, count as a use.
 *   R4  get and put are O(1): no loop, at any size.
 *   R5  A null key or a null value is refused, so null from get is always a miss.
 *   R6  (stage 2) Who leaves is decided by a rule given when the cache is made,
 *       as an object or by name: lru, lfu, fifo or clock. With no rule given,
 *       R3 holds.
 *   R7  (stage 2) The rule of a running cache can be changed. Every entry
 *       stays, and the new rule starts from the order the old rule held.
 *   R8  (stage 3) An entry can have a time to live, in ticks of a clock handed
 *       to the cache: one for the whole cache, or one named by a single put.
 *       From its deadline on, get returns null for it. With none, it never
 *       expires.
 *   R9  (stage 3) The time to live counts from the last write, or, if the cache
 *       is made so, from the last use: a read then moves the deadline too.
 *   R10 (stage 3) An expired entry is never returned and never counts as a use.
 *       It leaves before any live entry is evicted. sweep(maxWork) clears
 *       expired entries on request, in bounded work.
 *
 * Out of scope here: more than one thread, removing a key by hand, sizes in
 * bytes, loading on a miss, statistics.
 *
 * Ledger (one line per class)
 *   Main                        this file: R1 to R5, and the core demo
 *   RulesMain                   (stage 2) the demo that checks R6 and R7
 *   ExpiryMain                  (stage 3) the demo that checks R8, R9 and R10
 *   models/Entry                one key, its value, and (stage 3) its deadline
 *   models/ExpiryHeap           (stage 3) the deadlines, earliest first
 *   services/Cache              the map; get, put, setPolicy, sweep; it tells
 *                               the rule, and (stage 3) drops what has expired
 *   strategies/EvictionPolicy   (stage 2) the seam: what a cache asks of any rule
 *   strategies/LruPolicy        (stage 2) the list that was inside Cache in stage 1
 *   strategies/FifoPolicy       (stage 2) a queue; a use changes nothing
 *   strategies/LfuPolicy        (stage 2) a count per key; ties leave by recency
 *   strategies/ClockPolicy      (stage 2) a ring and a bit; a read sets the bit
 *   strategies/Policies         (stage 2) a rule made from its name
 *   strategies/ExpiryPolicy     (stage 3) the seam: which events move a deadline
 *   strategies/AfterWrite       (stage 3) the deadline is set by a write only
 *   strategies/AfterAccess      (stage 3) every use starts the time to live again
 */
public class Main {
    static int failed = 0;

    static void check(String requirement, boolean held, String what) {
        if (!held) failed++;
        System.out.printf("   %s %-6s %s%n", requirement, held ? "ok" : "BROKEN",
            what);
    }

    static boolean refuses(Runnable action) {
        try {
            action.run();
            return false;
        } catch (RuntimeException e) {
            return true;
        }
    }

    public static void main(String[] args) {
        Cache<String, Integer> cache = new Cache<>(3);
        System.out.println("capacity 3");

        cache.put("A", 1);
        cache.put("B", 2);
        cache.put("C", 3);
        System.out.println("put A=1, B=2, C=3      order, hottest first: "
            + cache.audit().get("listKeys"));
        check("R1", Integer.valueOf(1).equals(cache.get("A")), "get(A) is 1");
        System.out.println("get(A)                 order, hottest first: "
            + cache.audit().get("listKeys"));

        cache.put("D", 4);
        System.out.println("put D=4                order, hottest first: "
            + cache.audit().get("listKeys"));
        check("R3", cache.get("B") == null, "B, the least recently used, left");
        check("R2", cache.size() == 3, "size is 3 of 3");

        cache.put("C", 30);
        System.out.println("put C=30               order, hottest first: "
            + cache.audit().get("listKeys"));
        check("R1", Integer.valueOf(30).equals(cache.get("C")), "C is now 30");
        check("R2", cache.size() == 3, "replacing a value did not grow the cache");

        cache.put("E", 5);
        System.out.println("put E=5                order, hottest first: "
            + cache.audit().get("listKeys"));
        check("R3", cache.get("A") == null && cache.get("C") != null,
            "A left; C stayed, because replacing its value counted as a use");

        check("R1", cache.get("Z") == null, "get(Z) is null: a miss");
        check("R5", refuses(() -> cache.put(null, 1)), "put(null, 1) refused");
        check("R5", refuses(() -> cache.put("F", null)), "put(F, null) refused");
        check("R5", refuses(() -> cache.get(null)), "get(null) refused");
        check("R2", refuses(() -> new Cache<String, Integer>(0)),
            "capacity 0 refused");
        System.out.println("   R4 has no run here: get and put contain no loop");

        System.out.println();
        System.out.println("VERDICT: " + (failed == 0 ? "PASS" : "FAIL")
            + " the demo checked R1, R2, R3 and R5; " + failed + " checks broken");
    }
}
