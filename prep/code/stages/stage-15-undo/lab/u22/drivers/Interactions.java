package lab.u22.drivers;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.atomic.AtomicInteger;
import models.ConflictException;
import models.ManualClock;
import services.Cache;
import services.CacheBuilder;
import services.Session;

/**
 * Undo and redo against every earlier concern, one meeting per run:
 *
 *   java lab.u22.drivers.Interactions expiry | transact | other | evicted | exits
 *                                     | threads
 *
 * Nothing is timed. Each run ends in one VERDICT line.
 */
public class Interactions {
    public static void main(String[] args) throws Exception {
        switch (args[0]) {
            case "expiry": expiry(); break;
            case "transact": transact(); break;
            case "other": other(); break;
            case "evicted": evicted(); break;
            case "exits": exits(); break;
            case "threads": threads(); break;
            default: verdict(false, "");
        }
    }

    private static String attempt(Session<String, String> s, boolean undo) {
        try {
            return String.valueOf(undo ? s.undo() : s.redo());
        } catch (RuntimeException refused) {
            return refused.getMessage();
        }
    }

    private static void verdict(boolean ok, String pass) {
        System.out.println(ok ? "VERDICT: PASS  " + pass
                : "VERDICT: FAIL  the run is not the one the page describes");
    }

    /** F25: undoing the delete of an entry whose deadline has since passed. */
    private static void expiry() {
        ManualClock clock = new ManualClock();
        List<String> heard = new ArrayList<>();
        Cache<String, String> store = new CacheBuilder<String, String>()
                .clock(clock)
                .listener(event -> heard.add(event.toString())).build();
        Session<String, String> s = new Session<>(store);
        System.out.println("the deadline comes back as it was");
        s.set("t", "v", 10);
        clock.advance(4);
        s.delete("t");
        s.undo();
        System.out.println("  tick 0: SET t v to live 10.  tick 4: DEL t, undo");
        clock.advance(5);
        String at9 = store.get("t");
        clock.advance(1);
        String at10 = store.get("t");
        System.out.println("  tick 9: t = " + at9 + "     tick 10: t = " + at10);
        System.out.println("  the listener heard " + heard);

        System.out.println("the deadline has passed by the time of the undo");
        heard.clear();
        s.set("u", "v", 5);
        s.delete("u");
        System.out.println("  tick 10: SET u v to live 5, DEL u   heard " + heard);
        clock.advance(5);
        int before = heard.size();
        String undo = attempt(s, true);
        String u = store.get("u");
        System.out.println("  tick 15: undo -> " + undo + "    u = " + u
                + "    in the cache: " + store.containsKey("u"));
        System.out.println("  heard since the undo: " + heard.subList(before,
                heard.size()));
        String redo = attempt(s, false);
        System.out.println("  redo -> " + redo + "             u = "
                + store.get("u"));
        verdict("v".equals(at9) && at10 == null && undo.equals("true") && u == null
                && heard.size() == before && redo.equals("true"),
                "t came back with its old deadline, tick 10; u, "
                + "undone past its own, stayed gone");
    }

    /** I26: only committed changes are on the pile. */
    private static void transact() {
        Cache<String, String> store = new CacheBuilder<String, String>().build();
        Session<String, String> s = new Session<>(store);
        Session<String, String> bob = new Session<>(store);
        s.set("x", "1");
        s.begin();
        s.set("x", "2");
        String inUndo = attempt(s, true);
        String inRedo = attempt(s, false);
        System.out.println("SET x 1; BEGIN, SET x 2");
        System.out.println("  undo -> " + inUndo);
        System.out.println("  redo -> " + inRedo);
        s.rollback();
        String afterRollback = store.get("x");
        System.out.println("  ROLLBACK                 x = " + afterRollback);
        String out = attempt(s, true);
        System.out.println("  undo -> " + out + "             x = " + store.get("x")
                + "   the committed SET x 1 was taken back");

        System.out.println("a transaction that never reached the store leaves "
                + "nothing on the pile");
        s.begin();
        s.set("y", "1");
        s.rollback();
        String rolled = attempt(s, true);
        System.out.println("  BEGIN, SET y 1, ROLLBACK;   undo -> " + rolled);
        s.set("z", "0");
        s.begin();
        s.set("z", "1");
        bob.set("z", "9");
        String commit;
        try {
            s.commit();
            commit = "applied";
        } catch (ConflictException refused) {
            commit = "refused";
        }
        String afterRefused = attempt(s, true);
        System.out.println("  SET z 0; BEGIN, SET z 1; bob: SET z 9; COMMIT "
                + commit);
        System.out.println("  undo -> " + afterRefused);
        System.out.println("  z = " + store.get("z") + "   the pile's top is "
                + "still SET z 0, and bob has changed z since");
        verdict(inUndo.startsWith("undo inside a transaction")
                && inRedo.startsWith("redo inside a transaction")
                && "1".equals(afterRollback) && out.equals("true")
                && rolled.equals("false") && commit.equals("refused")
                && afterRefused.startsWith("conflict on z"),
                "undo and redo refused in a transaction; a dropped or "
                + "refused one put 0 on a pile");
    }

    /** Undo against another session's write. */
    private static void other() {
        Cache<String, String> store = new CacheBuilder<String, String>().build();
        Session<String, String> ann = new Session<>(store);
        Session<String, String> bob = new Session<>(store);
        ann.set("a", "1");
        ann.set("shared", "mine");
        bob.set("shared", "theirs");
        System.out.println("ann: SET a 1, SET shared mine.   bob: SET shared "
                + "theirs");
        String first = attempt(ann, true);
        System.out.println("  ann undo -> " + first);
        String kept = store.get("shared");
        System.out.println("  shared = " + kept + ", a = " + store.get("a"));
        String again = attempt(ann, true);
        System.out.println("  ann undo -> " + again);
        System.out.println("  the refused command is still on top of ann's pile, "
                + "and SET a 1 is under it, out of reach");
        String bobUndo = attempt(bob, true);
        System.out.println("  bob undo -> " + bobUndo + "    shared = "
                + store.get("shared") + ", at write " + store.version("shared")
                + ": the number ann's SET gave it");
        String third = attempt(ann, true);
        String shared = store.get("shared");
        String fourth = attempt(ann, true);
        System.out.println("  ann undo -> " + third + "    shared = " + shared);
        System.out.println("  ann undo -> " + fourth + "    a = "
                + store.get("a"));
        verdict(first.startsWith("conflict on shared") && "theirs".equals(kept)
                && again.startsWith("conflict on shared") && bobUndo.equals("true")
                && third.equals("true") && shared == null && fourth.equals("true")
                && store.get("a") == null,
                "ann's undo was refused 2 times; after "
                + "bob's own undo, ann's 2 undos applied");
    }

    /** Capacity on: an entry the cache evicted, and an undo that needs room. */
    private static void evicted() {
        List<String> heard = new ArrayList<>();
        Cache<String, String> small = new CacheBuilder<String, String>().capacity(1)
                .listener(event -> heard.add(event.toString())).build();
        Session<String, String> t = new Session<>(small);
        t.set("k", "1");
        t.set("k", "2");
        small.put("other", "x");
        System.out.println("a cache of capacity 1. SET k 1, SET k 2; then put "
                + "other, which evicts k");
        System.out.println("  heard " + heard);
        String undo = attempt(t, true);
        System.out.println("  undo -> " + undo);
        System.out.println("  k = " + small.get("k") + ", other = "
                + small.get("other"));

        System.out.println("an undo that puts an entry back needs room like any "
                + "write");
        heard.clear();
        Cache<String, String> tiny = new CacheBuilder<String, String>().capacity(1)
                .listener(event -> heard.add(event.toString())).build();
        Session<String, String> u = new Session<>(tiny);
        u.set("k", "1");
        u.delete("k");
        tiny.put("other", "x");
        heard.clear();
        String back = attempt(u, true);
        System.out.println("  SET k 1, DEL k; put other; undo -> " + back);
        System.out.println("  k = " + tiny.get("k") + ", other = "
                + tiny.get("other") + "    heard " + heard);
        verdict(undo.startsWith("conflict on k") && small.get("k") == null
                && back.equals("true") && "1".equals(tiny.get("k"))
                && heard.equals(List.of("EVICTED other=x")),
                "an undo of an evicted entry was refused; an "
                + "undo that put k back evicted 1 entry");
    }

    /** Exits: what the listener hears at an undo, a redo and a refused undo. */
    private static void exits() {
        List<String> heard = new ArrayList<>();
        Cache<String, String> store = new CacheBuilder<String, String>()
                .listener(event -> heard.add(event.toString())).build();
        Session<String, String> s = new Session<>(store);
        Session<String, String> bob = new Session<>(store);
        String[] ops = {"SET x 1", "SET x 2", "undo", "undo", "redo", "redo"};
        List<String> each = new ArrayList<>();
        for (String op : ops) {
            int from = heard.size();
            if (op.startsWith("SET")) s.set("x", op.substring(6));
            else attempt(s, op.equals("undo"));
            String told = heard.subList(from, heard.size()).toString();
            each.add(told);
            System.out.println(String.format("  %-8s x = %-5s heard %s", op,
                    store.get("x"), told));
        }
        bob.set("x", "9");
        int from = heard.size();
        String refused = attempt(s, true);
        String told = heard.subList(from, heard.size()).toString();
        System.out.println("  bob: SET x 9; undo -> " + refused);
        System.out.println("           x = " + store.get("x") + "     heard "
                + told);
        verdict(each.get(2).equals("[REPLACED x=2]")
                && each.get(3).equals("[REMOVED x=1]") && each.get(4).equals("[]")
                && each.get(5).equals("[REPLACED x=1]") && told.equals("[]"),
                "3 values pushed out by undo and redo, each told once; "
                + "a refused undo told nobody");
    }

    /** Four threads, a session each, on one cache: undo and redo under the lock. */
    private static void threads() throws Exception {
        Cache<String, String> store = new CacheBuilder<String, String>().build();
        int threads = 4;
        int rounds = 500;
        AtomicInteger wrong = new AtomicInteger();
        AtomicInteger unexpected = new AtomicInteger();
        List<Thread> all = new ArrayList<>();
        for (int n = 0; n < threads; n++) {
            String own = "own" + n;
            Thread thread = new Thread(() -> {
                Session<String, String> s = new Session<>(store);
                try {
                    for (int i = 0; i < rounds; i++) {
                        s.set(own, "a" + i);
                        s.set(own, "b" + i);
                        s.undo();
                        if (!("a" + i).equals(store.get(own))) wrong.addAndGet(1);
                        s.redo();
                        if (!("b" + i).equals(store.get(own))) wrong.addAndGet(1);
                        s.undo();
                        try {
                            s.set("shared", own + i);
                            s.undo();
                        } catch (ConflictException someoneElseWrote) {
                            // refused whole; the next write empties nothing of ours
                        }
                    }
                } catch (RuntimeException e) {
                    unexpected.incrementAndGet();
                }
            });
            all.add(thread);
            thread.start();
        }
        for (Thread thread : all) thread.join();
        int right = 0;
        for (int n = 0; n < threads; n++) {
            if (("a" + (rounds - 1)).equals(store.get("own" + n))) right++;
        }
        System.out.println(threads + " threads, a session each, " + rounds
                + " rounds: SET, SET, undo, redo, undo on a key of its own,");
        System.out.println("then SET and undo on one key they all share");
        System.out.println("  reads of an own key that were not what the undo or "
                + "redo should leave: " + wrong.get());
        System.out.println("  exceptions other than a conflict on the shared key: "
                + unexpected.get());
        System.out.println("  own keys holding their last undone value at the "
                + "end: " + right + " of " + threads);
        verdict(wrong.get() == 0 && unexpected.get() == 0 && right == threads,
                (threads * rounds * 3) + " undos and redos on own keys from "
                + threads + " threads, " + wrong.get() + " wrong reads");
    }
}
