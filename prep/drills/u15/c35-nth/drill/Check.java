import java.util.List;
import java.util.Objects;
import models.ManualClock;
import services.Cache;
import services.CacheBuilder;
import strategies.FifoPolicy;
import strategies.LfuPolicy;

/**
 * Grades card C35, the n-th item and the N most recent: K nth(int n),
 * List<K> recent(int count) and int weightOf(K key) on Cache.
 * grade.sh runs it on your folder. run-all.sh records it on the reference answer
 * into runs/reference.txt and on the wrong version into runs/wrong.txt.
 * The word in brackets is the way in or out, or the rule, that the check is about.
 */
public final class Check {
    static int passed;
    static int failed;

    static void check(String what, Object got, Object want) {
        boolean ok = Objects.equals(got, want);
        if (ok) passed++; else failed++;
        System.out.println((ok ? "  ok     " : "  WRONG  ") + what);
        System.out.println("             " + got
                + (ok ? "" : "   (expected " + want + ")"));
    }

    public static void main(String[] args) throws Exception {
        try {
            checks();
        } catch (Throwable thrown) {
            failed++;
            System.out.println("  WRONG  it threw " + thrown);
        }
        System.out.println("VERDICT: " + (failed == 0 ? "PASS" : "FAIL") + "  "
                + passed + " of " + (passed + failed) + " checks");
    }

    static void checks() throws Exception {
        ManualClock clock = new ManualClock();
        Cache<String, String> c = new CacheBuilder<String, String>().capacity(4)
                .policy(() -> new FifoPolicy<>()).clock(clock).build();
        c.put("a", "1");
        c.put("b", "2");
        c.put("c", "3");
        c.get("a");
        check("[fifo] a, b, c received, a read since. nth(1)", c.nth(1), "a");
        check("[fifo] nth(3)", c.nth(3), "c");
        check("[fifo] nth(4): there are three", c.nth(4), null);
        check("[fifo] nth(0)", c.nth(0), null);
        check("[fifo] recent(2), newest first", c.recent(2), List.of("c", "b"));
        check("[fifo] recent(10): all three", c.recent(10), List.of("c", "b", "a"));

        c.put("d", "4");
        c.put("e", "5");
        check("[evicted] e pushed out a: nth(1) is the oldest still held",
                c.nth(1), "b");
        check("[evicted] recent(2)", c.recent(2), List.of("e", "d"));

        c.remove("b");
        check("[removed] remove(b): nth(1)", c.nth(1), "c");

        Cache<String, String> timed = new CacheBuilder<String, String>().capacity(4)
                .policy(() -> new FifoPolicy<>()).clock(clock).build();
        timed.put("y", "1");
        timed.put("x", "2", 5);
        timed.put("z", "3", 5);
        clock.advance(5);
        check("[expired] x and z past their deadline, nothing swept: nth(2)",
                timed.nth(2), null);
        check("[expired] recent(2) is the live ones only", timed.recent(2),
                List.of("y"));
        check("[expired] weightOf(x)", timed.weightOf("x"), 0);

        Cache<String, String> lru = new CacheBuilder<String, String>().capacity(3)
                .build();
        lru.put("a", "1");
        lru.put("b", "2");
        lru.put("c", "3");
        lru.get("a");
        check("[lru] the order is the rule's: a was read, so nth(1)", lru.nth(1), "b");
        check("[lru] recent(1)", lru.recent(1), List.of("a"));

        Cache<String, String> pinned = new CacheBuilder<String, String>().capacity(3)
                .pinning().build();
        pinned.put("a", "1");
        pinned.put("b", "2");
        check("[wrapped] a rule inside a wrapper: recent(1)", pinned.recent(1),
                List.of("b"));

        Cache<String, String> lfu = new CacheBuilder<String, String>().capacity(3)
                .policy(() -> new LfuPolicy<>()).build();
        lfu.put("a", "1");
        lfu.put("b", "2");
        lfu.put("c", "3");
        lfu.get("a");
        lfu.get("a");
        lfu.get("b");
        check("[lfu] a rule with no single list: recent(1) is the last to leave",
                lfu.recent(1), List.of("a"));
        check("[lfu] nth(1) is the least used", lfu.nth(1), "c");

        Cache<String, String> bytes = new CacheBuilder<String, String>().capacity(10)
                .weigher((key, value) -> value.length()).build();
        bytes.put("k", "abc");
        check("[size] weightOf(k) with a weigher of the length", bytes.weightOf("k"), 3);
        check("[size] weightOf of a key not held", bytes.weightOf("nobody"), 0);
    }
}
