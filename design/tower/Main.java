//@file 1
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
 *   6. The eviction rule is chosen when the cache is built, by object or by    //@2
 *      name, and can be changed while it runs.                                 //@2
 *   7. An entry can have a time to live. An expired entry is never returned,   //@3
 *      and is cleared without being read.                                      //@3
 *   8. It is safe to use from many threads, and has atomic putIfAbsent,        //@4
 *      replace and compute.                                                    //@4
 *   9. Every entry that leaves is reported once, with the cause. Hits,         //@5
 *      misses and exits are counted.                                           //@5
 *  10. The capacity can be a budget in bytes. A put that cannot fit changes    //@6
 *      nothing.                                                                //@6
 *  11. A miss can load the value; one load runs per key however many ask.      //@7
 *  12. A store can sit behind the cache: read on a miss, written through or    //@8
 *      written behind.                                                         //@8
 *  13. Entries can depend on entries. A cycle is refused. A change drops or    //@9
 *      recomputes what depends on it.                                          //@9
 *  14. Eviction can spare entries others depend on, or pick the entry that     //@10
 *      costs least to lose.                                                    //@10
 *  15. Caches can be stacked as levels: a victim moves down, a hit moves up.   //@11
 *  16. Entries can be pinned, and a new key can be made to earn its place.     //@12
 *  17. Named caches come from one manager, and a command line drives one.      //@13
 *  18. A client can group writes in a transaction, nested if it likes: all     //@14
 *      of it is applied, or none.                                              //@14
 *  19. A client can undo and redo its changes.                                 //@15
 *  20. The contents survive a restart: a log of every change, and snapshots.   //@16
 *
 * Out of scope: more than one machine; values kept anywhere but the heap;
 * tables and queries.
 *
 * Ledger: each class, its job, and the stage that added it.
 *   models/
 *     Node             1   one entry: key, value, its links in the order
 *     NodeList         1   the doubly linked list of nodes, one sentinel
 *     Audit            1   a copy of the inside, for the invariant sheet
 *     Clock            3   where the time comes from; ManualClock for tests    //@3
 *     ExpiryHeap       3   deadlines, earliest first                           //@3
 *     RemovalCause     5   why an entry left                                   //@5
 *     RemovalEvent     5   what the listener is told                           //@5
 *     CacheStats       5   the counters                                        //@5
 *     Load             7   one load in flight for one key                      //@7
 *     StoreWrite       8   one write waiting for the store                     //@8
 *     DependencyGraph  9   which entry is computed from which                  //@9
 *     LevelSpec        11  what a level is; LevelStats: what it was asked      //@11
 *     FrequencySketch  12  how often each key was asked for, in fixed memory   //@12
 *     Write            14  one intended change to one key                      //@14
 *     WriteLayer       14  a set of writes not yet in the cache                //@14
 *     Command          15  a change that can take itself back                  //@15
 *   services/
 *     Cache            1   the map, the capacity, get and put
 *     CacheBuilder     3   every option, each with a neutral default           //@3
 *     LeveledCache     11  levels of whole caches                              //@11
 *     CacheManager     13  named caches                                        //@13
 *     CommandLoop      13  one line in, one line out                           //@13
 *     Session          14  one client and its open transactions                //@14
 *     WriteCommand     15  a write-set that can be undone                      //@15
 *     History          15  what was done, and what was undone                  //@15
 *   strategies/                                                                //@2
 *     EvictionPolicy   2   the rule: told of each node, asked which is cold    //@2
 *     LruPolicy        2   and LfuPolicy, FifoPolicy, ClockPolicy: four rules  //@2
 *     Policies         2   a rule by its name                                  //@2
 *     ExpiryPolicy     3   when a deadline moves: after write, after access    //@3
 *     RemovalListener  5   who is told of an exit                              //@5
 *     Weigher          6   what an entry costs of the capacity                 //@6
 *     Loader           7   where a value comes from on a miss                  //@7
 *     WritePolicy      8   when queued writes reach the store: through, behind //@8
 *     PolicyWrapper    10  a rule around a rule: ParentGuard, LeastImpact      //@10
 *     PinningPolicy    12  protection; TinyLfuPolicy: admission                //@12
 *     CommitRule       14  what COMMIT means nested: MergeIntoParent, CommitAll   //@14
 *   repository/                                                                //@8
 *     Store            8   the system of record behind the cache; MapStore     //@8
 *     Journal          16  the log and the snapshot on disk; Codec             //@16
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
