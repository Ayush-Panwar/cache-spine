import java.util.ArrayList;
import java.util.List;
import models.ConflictException;
import models.ManualClock;
import services.Cache;
import services.CacheBuilder;
import services.CommandLoop;
import services.Session;
import strategies.CommitAll;

/**
 * The checks of the rebuild: transactions through Session (begin, commit,
 * rollback, get, set, delete, depth, count), the two commit rules, the conflict,
 * and the command line. Each check builds its own store. Nothing here reads how a
 * session keeps its writes.
 */
public class Grade {
    private static int passed;
    private static int failed;

    private static void check(String name, boolean ok, String got) {
        if (ok) passed++;
        else failed++;
        System.out.println((ok ? "ok    " : "FAIL  ") + name
                + (ok ? "" : "   got " + got));
    }

    private static String commit(Session<String, String> session) {
        try {
            session.commit();
            return "accepted";
        } catch (ConflictException refused) {
            return "conflict";
        } catch (IllegalStateException refused) {
            return "refused";
        }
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
        List<String> heard = new ArrayList<>();
        List<String> during = new ArrayList<>();
        List<Cache<String, String>> ref = new ArrayList<>();
        Cache<String, String> store = new CacheBuilder<String, String>()
                .clock(clock).listener(event -> {
                    heard.add(event.toString());
                    during.add(ref.get(0).peek("x") + "/" + ref.get(0).peek("y"));
                }).build();
        ref.add(store);
        Session<String, String> ann = new Session<>(store);
        Session<String, String> bob = new Session<>(store);
        ann.set("x", "1");
        ann.set("y", "1");
        ann.begin();
        ann.set("x", "2");
        ann.set("y", "2");
        String got = ann.get("x") + ann.get("y") + " " + bob.get("x") + bob.get("y");
        check("1  a transaction reads its own writes; another session does not",
                got.equals("22 11"), got);
        check("2  a buffered SET tells the listener nothing",
                heard.isEmpty(), heard.toString());
        ann.rollback();
        got = bob.get("x") + bob.get("y") + " " + heard;
        check("3  ROLLBACK leaves the store as it was and tells nobody",
                got.equals("11 []"), got);
        ann.begin();
        ann.set("x", "2");
        ann.set("y", "2");
        ann.commit();
        check("4  COMMIT is seen whole: a listener reading the store never sees "
                + "half", during.equals(List.of("2/2", "2/2")), during.toString());

        ann.begin();
        ann.delete("x");
        got = ann.get("x") + " " + bob.get("x");
        ann.commit();
        got += " " + bob.get("x");
        check("5  a DELETE inside is the session's own until COMMIT",
                got.equals("null 2 null"), got);

        ann.begin();
        ann.set("t", "v", 10);
        clock.advance(6);
        ann.commit();
        clock.advance(3);
        got = String.valueOf(store.get("t"));
        clock.advance(1);
        got += " " + store.get("t");
        check("6  a time to live counts from the SET, not from the COMMIT",
                got.equals("v null"), got);
        ann.begin();
        ann.set("late", "v", 5);
        clock.advance(5);
        got = String.valueOf(ann.get("late"));
        ann.commit();
        got += " " + store.get("late");
        check("7  a write past its deadline is not read, and never appears",
                got.equals("null null"), got);

        ann.set("hits", "10");
        ann.begin();
        bob.begin();
        ann.set("hits", String.valueOf(Integer.parseInt(ann.get("hits")) + 1));
        bob.set("hits", String.valueOf(Integer.parseInt(bob.get("hits")) + 1));
        bob.set("z", "bob");
        got = commit(ann) + " " + commit(bob) + " " + store.get("hits") + " "
                + store.get("z") + " " + bob.depth();
        check("8  two sessions, one key: the first COMMIT wins, the second is "
                + "refused whole",
                got.equals("accepted conflict 11 null 0"), got);
        ann.begin();
        String price = ann.get("hits");
        bob.set("hits", "50");
        ann.set("copy", price);
        got = commit(ann) + " " + store.get("copy");
        check("9  a key that was only read and then changed is a conflict too",
                got.equals("conflict null"), got);

        ann.begin();
        ann.set("a", "outer");
        ann.begin();
        ann.set("a", "inner");
        ann.set("b", "inner");
        ann.commit();
        got = ann.depth() + " " + ann.get("a") + " " + bob.get("a");
        check("10 nested: an inner COMMIT goes to the transaction around it",
                got.equals("1 inner null"), got);
        ann.begin();
        ann.set("b", "dropped");
        ann.rollback();
        ann.commit();
        got = bob.get("a") + " " + bob.get("b") + " " + ann.depth();
        check("11 nested: an inner ROLLBACK drops only the innermost",
                got.equals("inner inner 0"), got);

        Session<String, String> all = new Session<>(store, new CommitAll<>());
        all.begin();
        all.set("m", "outer");
        all.begin();
        all.set("m", "inner");
        all.set("n", "2");
        int before = all.count();
        all.commit();
        got = all.depth() + " " + bob.get("m") + " " + bob.get("n");
        check("12 CommitAll: one COMMIT saves every open transaction, an inner "
                + "write wins", got.equals("0 inner 2"), got);
        got = before + " " + all.count() + " " + store.size();
        check("13 count() is the store's keys changed by the session's open "
                + "writes", before == store.size() && all.count() == store.size(),
                got);
        String none;
        try {
            all.rollback();
            none = "accepted";
        } catch (IllegalStateException refused) {
            none = refused.getMessage();
        }
        check("14 COMMIT or ROLLBACK with nothing open is refused: no "
                + "transaction", "no transaction".equals(none)
                && commit(all).equals("refused"), none);

        bob.set("p", "40", 5);
        ann.begin();
        String p = ann.get("p");
        clock.advance(5);
        ann.set("q", p);
        got = commit(ann);
        check("15 a key that expires under an open transaction is a conflict",
                got.equals("conflict"), got);

        Cache<String, String> small = new CacheBuilder<String, String>()
                .capacity(2).build();
        Session<String, String> s = new Session<>(small);
        s.set("k", "1");
        s.begin();
        s.set("k", "2");
        small.put("p", "1");
        small.put("q", "1");
        got = commit(s) + " " + small.keys();
        check("16 a key evicted under an open transaction is a conflict",
                got.equals("conflict [p, q]"), got);

        CommandLoop loop = new CommandLoop(new CacheBuilder<String, String>()
                .build());
        List<String> answers = new ArrayList<>();
        for (String line : new String[] {"SET a 1", "BEGIN", "SET a 2", "GET a",
            "DEL a", "GET a", "ROLLBACK", "GET a", "COMMIT"}) {
            answers.add(loop.run(line));
        }
        check("17 the command line: BEGIN, COMMIT, ROLLBACK; SET, GET and DEL "
                + "through the session", answers.equals(List.of("OK", "OK", "OK",
                "2", "1", "(nil)", "OK", "1", "ERR no transaction")),
                answers.toString());
    }
}
