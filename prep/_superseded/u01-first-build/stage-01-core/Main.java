import java.util.List;
import java.util.Objects;
import services.Cache;
import strategies.LruPolicy;

/*
 * A CACHE WITH A CAPACITY: the core.
 *
 * REQUIREMENTS
 *   R1  get(key) and put(key, value), each in O(1).
 *   R2  At most `capacity` entries. A put of a new key into a full cache evicts
 *       one entry first; an update of a held key evicts nothing.
 *   R3  The entry that leaves is the least recently used. A get and a put both
 *       count as a use.
 *   R4  The rule is a seam: the cache asks a policy who could leave, and the
 *       policy is told of every insert, read, write and removal.
 *   R5  A miss is null, and null is never a value: a null key or value is
 *       refused. A capacity below 1 is refused.
 *
 * OUT OF SCOPE HERE (each is a later stage on this same cache)
 *   other rules, expiry, threads, remove and listeners, a byte budget, loading.
 *
 * LEDGER (one line per class)
 *   models/Entry               a key, its value, and the rule's two links
 *   models/Audit               a read-only copy of both halves, for tests
 *   strategies/EvictionPolicy  the seam: told of four events, asked for candidates
 *   strategies/LruPolicy       one rule: a ring of entries, coldest first
 *   services/Cache             the index, the capacity; decides, then mutates
 *   Main                       this contract and the core demo
 */
public final class Main {
    private static int checks;
    private static int held;

    public static void main(String[] args) {
        Cache<Integer, String> cache = new Cache<>(3, new LruPolicy<>());

        cache.put(1, "A");
        cache.put(2, "B");
        cache.put(3, "C");
        check("R2 R4  three puts into capacity 3, coldest first",
            cache.audit().ruleKeysColdFirst(), List.of(1, 2, 3));

        check("R3     get(1) returns its value", cache.get(1), "A");
        check("R3     and the get made 1 the hottest",
            cache.audit().ruleKeysColdFirst(), List.of(2, 3, 1));

        cache.put(4, "D");
        check("R2 R3  put(4) into the full cache evicted 2, the coldest",
            cache.audit().ruleKeysColdFirst(), List.of(3, 1, 4));
        check("R5     get(2) is now a miss", cache.get(2), null);

        cache.put(3, "C2");
        check("R2     put(3) again is an update: nothing leaves",
            cache.audit().ruleKeysColdFirst(), List.of(1, 4, 3));
        check("R2     size stays at capacity", cache.size(), 3);

        check("R5     a null value is refused", refused(() -> cache.put(5, null)),
            "NullPointerException");
        check("R5     a null key is refused", refused(() -> cache.get(null)),
            "NullPointerException");
        check("R5     and the refused put changed nothing",
            cache.audit().ruleKeysColdFirst(), List.of(1, 4, 3));
        check("R5     capacity 0 is refused",
            refused(() -> new Cache<Integer, String>(0)),
            "IllegalArgumentException");

        System.out.println();
        System.out.println("R1 is not a line of output: get and put hold no loop"
            + " over the entries.");
        System.out.println("VERDICT: " + (held == checks ? "PASS " : "FAIL ") + held
            + " of " + checks + " checks held");
    }

    private static void check(String what, Object got, Object want) {
        checks++;
        boolean same = Objects.equals(got, want);
        if (same) held++;
        System.out.println((same ? "ok     " : "WRONG  ") + what + ": " + got
            + (same ? "" : "  (wanted " + want + ")"));
    }

    private static String refused(Runnable action) {
        try {
            action.run();
            return "accepted";
        } catch (RuntimeException e) {
            return e.getClass().getSimpleName();
        }
    }
}
