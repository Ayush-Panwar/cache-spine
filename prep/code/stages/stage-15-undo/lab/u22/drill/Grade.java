import java.util.ArrayList;
import java.util.List;
import models.ConflictException;
import models.ManualClock;
import services.Cache;
import services.CacheBuilder;
import services.CommandLoop;
import services.Session;

/**
 * The checks of the rebuild: undo and redo through Session and CommandLoop, on a
 * store with no capacity and once on a cache of capacity 1. Each check builds its
 * own objects. Nothing here reads how a session remembers its changes.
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

    private static Cache<String, String> store() {
        return new CacheBuilder<String, String>().build();
    }

    private static String undo(Session<String, String> s) {
        try {
            return String.valueOf(s.undo());
        } catch (ConflictException refused) {
            return "conflict";
        } catch (IllegalStateException refused) {
            return "illegal";
        }
    }

    private static String redo(Session<String, String> s) {
        try {
            return String.valueOf(s.redo());
        } catch (ConflictException refused) {
            return "conflict";
        } catch (IllegalStateException refused) {
            return "illegal";
        }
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
        Cache<String, String> c = store();
        Session<String, String> s = new Session<>(c);
        s.set("x", "1");
        s.set("x", "2");
        String got = undo(s) + " " + c.get("x");
        check("1  undo of a SET over a value puts the old value back",
                got.equals("true 1"), got);

        got = undo(s) + " " + c.get("x") + " " + undo(s);
        check("2  undo of a first SET removes the key; a third undo answers false",
                got.equals("true null false"), got);

        c = store();
        s = new Session<>(c);
        s.set("x", "1");
        s.delete("x");
        got = undo(s) + " " + c.get("x");
        check("3  undo of a DELETE puts the value back", got.equals("true 1"), got);

        c = store();
        s = new Session<>(c);
        s.set("x", "1");
        s.set("x", "2");
        s.delete("x");
        got = undo(s) + " " + c.get("x") + " " + undo(s) + " " + c.get("x") + " "
                + undo(s) + " " + c.get("x");
        check("4  three undos in a row all apply: an undo does not block the one "
                + "under it",
                got.equals("true 2 true 1 true null"), got);

        got = redo(s) + " " + c.get("x") + " " + redo(s) + " " + c.get("x") + " "
                + redo(s) + " " + c.get("x") + " " + redo(s);
        check("5  three redos walk forward again; a fourth answers false",
                got.equals("true 1 true 2 true null false"), got);

        c = store();
        s = new Session<>(c);
        s.set("total", "10");
        s.set("total", "20");
        s.undo();
        s.set("note", "n");
        got = redo(s) + " " + c.get("total");
        check("6  a new change empties redo, also when it is to another key",
                got.equals("false 10"), got);

        c = store();
        s = new Session<>(c);
        s.set("x", "3");
        s.begin();
        s.set("a", "1");
        s.set("b", "2");
        s.delete("x");
        s.commit();
        got = undo(s) + " " + c.get("a") + " " + c.get("b") + " " + c.get("x");
        check("7  a whole transaction is taken back by one undo",
                got.equals("true null null 3"), got);
        got = redo(s) + " " + c.get("a") + " " + c.get("b") + " " + c.get("x");
        check("8  and put back by one redo", got.equals("true 1 2 null"), got);

        ManualClock clock = new ManualClock();
        c = new CacheBuilder<String, String>().clock(clock).build();
        s = new Session<>(c);
        s.set("t", "v", 10);
        clock.advance(4);
        s.delete("t");
        s.undo();
        clock.advance(5);
        got = c.get("t") + " ";
        clock.advance(1);
        got += c.get("t");
        check("9  an undone delete brings the deadline back as it was, not a fresh "
                + "one", got.equals("v null"), got);

        s.set("u", "v", 5);
        s.delete("u");
        clock.advance(5);
        got = undo(s) + " " + c.get("u");
        check("10 undo of the delete of an entry whose deadline has passed: "
                + "true, and it stays gone", got.equals("true null"), got);

        c = store();
        s = new Session<>(c);
        s.set("x", "1");
        s.begin();
        s.set("x", "2");
        got = undo(s) + " " + redo(s);
        s.rollback();
        got += " " + c.get("x") + " " + undo(s) + " " + c.get("x");
        check("11 in a transaction undo and redo throw IllegalStateException; "
                + "after ROLLBACK undo works",
                got.equals("illegal illegal 1 true null"), got);

        c = store();
        s = new Session<>(c);
        s.begin();
        s.set("y", "1");
        s.rollback();
        got = undo(s);
        check("12 a rolled-back transaction leaves nothing to undo",
                got.equals("false"), got);

        c = store();
        List<String> heard = new ArrayList<>();
        c = new CacheBuilder<String, String>()
                .listener(event -> heard.add(event.toString())).build();
        s = new Session<>(c);
        Session<String, String> bob = new Session<>(c);
        s.set("shared", "mine");
        bob.set("shared", "theirs");
        heard.clear();
        got = undo(s) + " " + c.get("shared") + " " + undo(s) + " " + heard;
        check("13 undo over another session's write: a conflict, twice; "
                + "nothing changed, nobody told",
                got.equals("conflict theirs conflict []"), got);

        got = undo(bob) + " " + c.get("shared") + " " + undo(s) + " "
                + c.get("shared");
        check("14 after the other session undoes its own write, the first undo "
                + "applies", got.equals("true mine true null"), got);

        Cache<String, String> small = new CacheBuilder<String, String>().capacity(1)
                .build();
        Session<String, String> t = new Session<>(small);
        t.set("k", "1");
        t.set("k", "2");
        small.put("other", "x");
        got = undo(t) + " " + small.get("k") + " " + small.get("other");
        check("15 capacity on: undo of a change to an entry the cache evicted is "
                + "refused", got.equals("conflict null x"), got);

        CommandLoop loop = new CommandLoop(store());
        loop.run("SET x 1");
        loop.run("SET x 2");
        got = loop.run("UNDO") + "|" + loop.run("GET x") + "|" + loop.run("REDO")
                + "|" + loop.run("GET x") + "|" + loop.run("REDO");
        check("16 the command line: UNDO and REDO answer OK, and 'nothing to "
                + "redo'", got.equals("OK|1|OK|2|nothing to redo"), got);

        loop.run("BEGIN");
        got = loop.run("UNDO");
        loop.run("ROLLBACK");
        got += "|" + loop.run("UNDO") + "|" + loop.run("UNDO") + "|"
                + loop.run("UNDO");
        check("17 the command line: UNDO inside BEGIN is an ERR line; at the "
                + "end 'nothing to undo'",
                got.startsWith("ERR ") && got.endsWith("|OK|OK|nothing to undo"),
                got);

        c = store();
        s = new Session<>(c);
        s.set("x", "1");
        s.set("x", "2");
        long before = c.version("x");
        s.undo();
        s.redo();
        got = c.get("x") + " " + (c.version("x") == before);
        check("18 undo then redo leaves the key as it found it, write number "
                + "included", got.equals("2 true"), got);
    }
}
