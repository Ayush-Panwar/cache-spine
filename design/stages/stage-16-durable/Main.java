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
 *   7. An entry can have a time to live. An expired entry is never returned,
 *      and is cleared without being read.
 *   8. It is safe to use from many threads, and has atomic putIfAbsent,
 *      replace and compute.
 *   9. Every entry that leaves is reported once, with the cause. Hits,
 *      misses and exits are counted.
 *  10. The capacity can be a budget in bytes. A put that cannot fit changes
 *      nothing.
 *  11. A miss can load the value; one load runs per key however many ask.
 *  12. A store can sit behind the cache: read on a miss, written through or
 *      written behind.
 *  13. Entries can depend on entries. A cycle is refused. A change drops or
 *      recomputes what depends on it.
 *  14. Eviction can spare entries others depend on, or pick the entry that
 *      costs least to lose.
 *  15. Caches can be stacked as levels: a victim moves down, a hit moves up.
 *  16. Entries can be pinned, and a new key can be made to earn its place.
 *  17. Named caches come from one manager, and a command line drives one.
 *  18. A client can group writes in a transaction, nested if it likes: all
 *      of it is applied, or none.
 *  19. A client can undo and redo its changes.
 *  20. The contents survive a restart: a log of every change, and snapshots.
 *
 * Out of scope: more than one machine; values kept anywhere but the heap;
 * tables and queries.
 *
 * Ledger: each class, its job, and the stage that added it.
 *   models/
 *     Node             1   one entry: key, value, its links in the order
 *     NodeList         1   the doubly linked list of nodes, one sentinel
 *     Audit            1   a copy of the inside, for the invariant sheet
 *     Clock            3   where the time comes from; ManualClock for tests
 *     ExpiryHeap       3   deadlines, earliest first
 *     RemovalCause     5   why an entry left
 *     RemovalEvent     5   what the listener is told
 *     CacheStats       5   the counters
 *     Load             7   one load in flight for one key
 *     StoreWrite       8   one write waiting for the store
 *     DependencyGraph  9   which entry is computed from which
 *     LevelSpec        11  what a level is; LevelStats: what it was asked
 *     FrequencySketch  12  how often each key was asked for, in fixed memory
 *     Write            14  one intended change to one key
 *     WriteLayer       14  a set of writes not yet in the cache
 *     Command          15  a change that can take itself back
 *   services/
 *     Cache            1   the map, the capacity, get and put
 *     CacheBuilder     3   every option, each with a neutral default
 *     LeveledCache     11  levels of whole caches
 *     CacheManager     13  named caches
 *     CommandLoop      13  one line in, one line out
 *     Session          14  one client and its open transactions
 *     WriteCommand     15  a write-set that can be undone
 *     History          15  what was done, and what was undone
 *   strategies/
 *     EvictionPolicy   2   the rule: told of each node, asked which is cold
 *     LruPolicy        2   and LfuPolicy, FifoPolicy, ClockPolicy: four rules
 *     Policies         2   a rule by its name
 *     ExpiryPolicy     3   when a deadline moves: after write, after access
 *     RemovalListener  5   who is told of an exit
 *     Weigher          6   what an entry costs of the capacity
 *     Loader           7   where a value comes from on a miss
 *     WritePolicy      8   when queued writes reach the store: through, behind
 *     PolicyWrapper    10  a rule around a rule: ParentGuard, LeastImpact
 *     PinningPolicy    12  protection; TinyLfuPolicy: admission
 *     CommitRule       14  what COMMIT means nested: MergeIntoParent, CommitAll
 *   repository/
 *     Store            8   the system of record behind the cache; MapStore
 *     Journal          16  the log and the snapshot on disk; Codec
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
