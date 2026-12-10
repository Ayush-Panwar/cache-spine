import java.util.ArrayList;
import java.util.List;
import java.util.TreeSet;
import models.ConflictException;
import models.ManualClock;
import services.Cache;
import services.CacheBuilder;
import services.Session;

/**
 * The checks of the fifteen-minute rep: a value index on the cache.
 * countOf(value) is the number of live keys that hold the value, keysOf(value)
 * is those keys. Both are true the moment a COMMIT returns and show nothing of a
 * transaction before it.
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
        } catch (RuntimeException e) {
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
        List<String> during = new ArrayList<>();
        List<Cache<String, String>> ref = new ArrayList<>();
        Cache<String, String> store = new CacheBuilder<String, String>()
                .clock(clock).listener(event -> during.add(
                        ref.get(0).countOf("red") + "/"
                        + ref.get(0).countOf("blue"))).build();
        ref.add(store);
        Session<String, String> ann = new Session<>(store);
        Session<String, String> bob = new Session<>(store);
        ann.set("a", "red");
        ann.set("b", "red");
        ann.set("c", "blue");
        String got = store.countOf("red") + " " + store.countOf("blue") + " "
                + store.countOf("green") + " " + new TreeSet<>(store.keysOf("red"));
        check("1  countOf and keysOf after three plain SETs",
                got.equals("2 1 0 [a, b]"), got);
        ann.set("a", "blue");
        got = store.countOf("red") + " " + store.countOf("blue");
        check("2  an overwrite moves the key from the old value to the new",
                got.equals("1 2"), got);
        ann.delete("c");
        got = store.countOf("blue") + " " + new TreeSet<>(store.keysOf("blue"));
        check("3  a DELETE takes the key out", got.equals("1 [a]"), got);

        during.clear();
        ann.begin();
        ann.set("a", "red");
        ann.set("d", "red");
        ann.delete("b");
        got = store.countOf("red") + " " + store.countOf("blue");
        check("4  an open transaction's writes are not in the index",
                got.equals("1 1"), got);
        ann.commit();
        got = store.countOf("red") + " " + store.countOf("blue") + " "
                + new TreeSet<>(store.keysOf("red")) + " " + during;
        check("5  after COMMIT all of them are, and a listener never saw half",
                got.equals("2 0 [a, d] [2/0, 2/0]"), got);

        ann.begin();
        ann.set("e", "red");
        ann.rollback();
        ann.begin();
        ann.set("a", "green");
        bob.set("a", "blue");
        String refused = "accepted";
        try {
            ann.commit();
        } catch (ConflictException conflict) {
            refused = "conflict";
        }
        got = refused + " " + store.countOf("red") + " " + store.countOf("green")
                + " " + store.countOf("blue");
        check("6  a ROLLBACK and a refused COMMIT leave the index alone",
                got.equals("conflict 1 0 1"), got);

        ann.set("t", "red", 5);
        got = String.valueOf(store.countOf("red"));
        clock.advance(5);
        got += " " + store.countOf("red") + " " + new TreeSet<>(store.keysOf("red"));
        check("7  an entry past its deadline is not counted, swept or not",
                got.equals("2 1 [d]"), got);

        Cache<String, String> small = new CacheBuilder<String, String>()
                .capacity(2).build();
        small.put("p", "red");
        small.put("q", "red");
        small.put("r", "red");
        got = small.countOf("red") + " " + new TreeSet<>(small.keysOf("red"));
        check("8  an evicted entry leaves the index", got.equals("2 [q, r]"), got);
        small.clear();
        got = small.countOf("red") + " " + small.keysOf("red").size();
        check("9  clear empties it", got.equals("0 0"), got);
    }
}
