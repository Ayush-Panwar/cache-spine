import java.util.Objects;
import models.ManualClock;
import services.Cache;
import services.CacheBuilder;
import services.Session;

/**
 * Grades card C13, the value as of a time: V getAsOf(K key, long tick) on Cache.
 * grade.sh runs it on your folder. run-all.sh records it on the reference answer
 * into runs/reference.txt and on the wrong version into runs/wrong.txt.
 * The word in brackets is the way in or out that the check is about.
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
        Cache<String, String> c = new CacheBuilder<String, String>().capacity(2)
                .clock(clock).build();
        c.put("k", "v1");
        clock.advance(10);
        c.put("k", "v2");
        clock.advance(10);
        check("[written] v1 at tick 0, v2 at tick 10. As of 0", c.getAsOf("k", 0), "v1");
        check("[written] as of 9: the last write at or before", c.getAsOf("k", 9), "v1");
        check("[written] as of 10", c.getAsOf("k", 10), "v2");
        check("[written] as of 999: no deadline, so still v2", c.getAsOf("k", 999), "v2");
        check("[written] as of -1: before the first write", c.getAsOf("k", -1), null);
        check("[written] a key never written", c.getAsOf("nobody", 5), null);

        c.compute("k", (key, old) -> old + "+");
        check("[written] compute at tick 20 is a write too", c.getAsOf("k", 20), "v2+");
        check("[written] and the tick before it still reads v2", c.getAsOf("k", 19), "v2");

        c.put("t", "x", 5);
        check("[expired] t=x at tick 20 for 5 ticks. As of 24", c.getAsOf("t", 24), "x");
        check("[expired] as of 25: it had stopped being live", c.getAsOf("t", 25), null);
        clock.advance(5);
        check("[expired] at tick 25 the entry has left, and its past with it",
                c.getAsOf("t", 24), null);

        Session<String, String> session = new Session<>(c);
        session.begin();
        session.set("k", "tx");
        check("[commit] a write in an open transaction has no time yet",
                c.getAsOf("k", 25), "v2+");
        clock.advance(5);
        session.commit();
        check("[commit] it is written at the tick of the COMMIT, 30",
                c.getAsOf("k", 30), "tx");
        check("[commit] and not at the tick of the SET", c.getAsOf("k", 29), "v2+");

        c.remove("k");
        check("[removed] remove(k): no past", c.getAsOf("k", 10), null);
        c.put("k", "again");
        check("[removed] written again at 30: a new entry, a new history",
                c.getAsOf("k", 10), null);

        c.put("a", "1");
        c.put("b", "2");
        check("[evicted] capacity 2: k was pushed out, and has no past",
                c.getAsOf("k", 30), null);
    }
}
