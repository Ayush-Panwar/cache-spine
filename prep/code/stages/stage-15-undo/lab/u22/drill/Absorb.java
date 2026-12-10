import models.ManualClock;
import services.Cache;
import services.CacheBuilder;
import services.Session;

/**
 * The checks of the fifteen-minute rep: cache.getAsOf(key, tick), the value a key
 * held at that tick. Through the public methods only; nothing here reads how the
 * past is kept.
 */
public class Absorb {
    private static int passed;
    private static int failed;

    private static void check(String name, boolean ok, String got) {
        if (ok) passed++;
        else failed++;
        System.out.println((ok ? "ok    " : "FAIL  ") + name
                + (ok ? "" : "   got " + got));
    }

    public static void main(String[] args) {
        try {
            run();
        } catch (Exception e) {
            failed++;
            System.out.println("FAIL  a check threw " + e);
        }
        System.out.println(failed == 0
                ? "VERDICT: PASS  " + passed + " of " + passed + " checks"
                : "VERDICT: FAIL  " + failed + " of " + (passed + failed)
                        + " checks failed");
    }

    private static void run() {
        ManualClock clock = new ManualClock();
        Cache<String, String> c = new CacheBuilder<String, String>().clock(clock)
                .build();
        Session<String, String> s = new Session<>(c);
        clock.advance(2);
        s.set("x", "1");
        clock.advance(3);
        s.set("x", "2");
        String got = c.getAsOf("x", 1) + " " + c.getAsOf("x", 2) + " "
                + c.getAsOf("x", 4) + " " + c.getAsOf("x", 5) + " "
                + c.getAsOf("x", 100);
        check("1  the latest write at or before the tick; nothing before the first",
                got.equals("null 1 1 2 2"), got);

        clock.advance(3);
        s.delete("x");
        got = c.getAsOf("x", 7) + " " + c.getAsOf("x", 8) + " " + c.getAsOf("x", 9);
        check("2  after a delete at tick 8 the key reads as gone from tick 8 on",
                got.equals("2 null null"), got);

        s.set("t", "v", 10);
        clock.advance(20);
        got = c.getAsOf("t", 17) + " " + c.getAsOf("t", 18);
        check("3  a value with a deadline at tick 18 is gone as of 18, swept or "
                + "not", got.equals("v null"), got);

        s.set("u7/email", "a@x");
        clock.advance(1);
        s.set("u7/phone", "555");
        s.set("u7/email", "b@x");
        got = c.getAsOf("u7/email", 28) + " " + c.getAsOf("u7/email", 29) + " "
                + c.getAsOf("u7/phone", 28) + " " + c.getAsOf("u7/phone", 29);
        check("4  a key and a sub-key are one composite key: each pair has its "
                + "own past", got.equals("a@x b@x null 555"), got);

        clock.advance(1);
        s.begin();
        s.set("k", "waiting");
        clock.advance(5);
        got = c.getAsOf("k", 35) + " ";
        s.commit();
        got += c.getAsOf("k", 34) + " " + c.getAsOf("k", 35);
        check("5  a transaction's write is in the past from its COMMIT, not from "
                + "its SET", got.equals("null null waiting"), got);

        s.begin();
        s.set("r", "never");
        s.rollback();
        got = "" + c.getAsOf("r", 35);
        check("6  a rolled-back write was never there", got.equals("null"), got);

        clock.advance(5);
        s.set("h", "a");
        clock.advance(2);
        s.set("h", "b");
        clock.advance(3);
        s.undo();
        got = c.getAsOf("h", 41) + " " + c.getAsOf("h", 43) + " "
                + c.getAsOf("h", 45) + " " + c.get("h");
        check("7  an undo is a change at the time of the undo: it does not "
                + "rewrite the past", got.equals("a b a a"), got);

        ManualClock clock2 = new ManualClock();
        Cache<String, String> small = new CacheBuilder<String, String>().capacity(1)
                .clock(clock2).build();
        small.put("a", "1");
        clock2.advance(3);
        small.put("b", "2");
        got = small.getAsOf("a", 2) + " " + small.getAsOf("a", 3) + " "
                + small.getAsOf("b", 3);
        check("8  capacity on: an evicted entry reads as gone from the tick it "
                + "was evicted", got.equals("1 null 2"), got);
    }
}
