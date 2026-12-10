package lab.u21.drivers;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.concurrent.atomic.AtomicInteger;
import lab.oracle.Invariants;
import lab.u21.steps.Out;
import models.ConflictException;
import models.ManualClock;
import services.Cache;
import services.CacheBuilder;
import services.Session;

/**
 * Forces each meeting of a transaction with an earlier concern, one per run:
 * expiry, expired, threads, sweeper, exits, evicted, bounded. The argument names
 * the one to run. Nothing is timed: every figure printed is a count that is the
 * same on every run, and each run ends in one VERDICT line.
 */
public final class Interactions {
    public static void main(String[] args) throws Exception {
        switch (args[0]) {
            case "expiry": expiry(); break;
            case "expired": expired(); break;
            case "threads": threads(); break;
            case "sweeper": sweeper(); break;
            case "exits": exits(); break;
            case "evicted": evicted(); break;
            default: bounded();
        }
    }

    private static void verdict(boolean ok, String pass) {
        Out.line(ok ? "VERDICT: PASS  " + pass
                : "VERDICT: FAIL  the run did not show what the page describes");
    }

    /** A time to live set inside a transaction counts from the SET. */
    private static void expiry() {
        ManualClock clock = new ManualClock();
        List<String> heard = new ArrayList<>();
        Cache<String, String> store = new CacheBuilder<String, String>()
                .clock(clock).listener(event -> heard.add(event.toString()))
                .build();
        Session<String, String> ann = new Session<>(store);
        ann.begin();
        ann.set("t", "short", 10);
        clock.advance(6);
        ann.commit();
        clock.advance(3);
        String nine = store.get("t");
        clock.advance(1);
        String ten = store.get("t");
        Out.line("SET t at tick 0 to live 10, COMMIT at tick 6");
        Out.line("  tick 9: t = " + nine + "   tick 10: t = " + ten
                + "   the listener heard " + heard);
        heard.clear();
        ann.begin();
        ann.set("late", "v", 5);
        clock.advance(5);
        ann.commit();
        Out.line("SET late at tick 10 to live 5, COMMIT at tick 15");
        Out.line("  late = " + store.get("late") + "   keys " + store.keys()
                + "   the listener heard " + heard);
        verdict("short".equals(nine) && ten == null && store.keys().isEmpty()
                && heard.isEmpty(),
                "t lived 10 ticks from its SET; a write past its deadline "
                + "never appeared");
    }

    /** A key that expires under an open transaction is a conflict. */
    private static void expired() {
        ManualClock clock = new ManualClock();
        Cache<String, String> store = new CacheBuilder<String, String>()
                .clock(clock).build();
        Session<String, String> ann = new Session<>(store);
        Session<String, String> bob = new Session<>(store);
        bob.set("price", "40", 5);
        ann.begin();
        int price = Integer.parseInt(ann.get("price"));
        clock.advance(5);
        ann.set("total", String.valueOf(2 * price));
        String read = "accepted";
        try {
            ann.commit();
        } catch (ConflictException refused) {
            read = "refused: " + refused.getMessage();
        }
        Out.line("ann reads price = 40 (it lives 5 ticks); 5 ticks pass; ann SETs "
                + "total 80 from it");
        Out.line("  COMMIT " + read);
        Out.line("  total = " + store.get("total"));

        bob.set("k", "old", 5);
        ann.begin();
        ann.set("k", "mine");
        clock.advance(5);
        String wrote = "accepted";
        try {
            ann.commit();
        } catch (ConflictException refused) {
            wrote = "refused: " + refused.getMessage();
        }
        Out.line("ann SETs k over a value that lives 5 ticks; 5 ticks pass");
        Out.line("  COMMIT " + wrote + "   k = " + store.get("k"));

        ann.begin();
        String none = ann.get("ghost");
        bob.set("ghost", "here", 2);
        clock.advance(2);
        ann.set("note", "ghost was " + none);
        String aba = "accepted";
        try {
            ann.commit();
        } catch (ConflictException refused) {
            aba = "refused";
        }
        Out.line("ann reads ghost = null; bob SETs ghost to live 2 ticks; it "
                + "expires; ann COMMITs");
        Out.line("  COMMIT " + aba + ": the key was absent when seen and is "
                + "absent now, and absent has one number, 0");
        verdict(read.startsWith("refused: conflict on price")
                && store.get("total") == null
                && wrote.startsWith("refused: conflict on k")
                && aba.equals("accepted"),
                "2 commits refused for an expired key; 1 absent-to-absent "
                + "change went unseen");
    }

    /** Two sessions committing one key, on real threads. */
    private static void threads() throws Exception {
        final int workers = 4;
        final int rounds = 250;
        Cache<String, String> store = new CacheBuilder<String, String>().build();
        new Session<>(store).set("hits", "0");
        List<Thread> threads = new ArrayList<>();
        AtomicInteger accepted = new AtomicInteger();
        for (int w = 0; w < workers; w++) {
            Thread thread = new Thread(() -> {
                Session<String, String> session = new Session<>(store);
                for (int r = 0; r < rounds; r++) {
                    while (true) {
                        session.begin();
                        int seen = Integer.parseInt(session.get("hits"));
                        session.set("hits", String.valueOf(seen + 1));
                        try {
                            session.commit();
                            accepted.incrementAndGet();
                            break;
                        } catch (ConflictException refused) {
                            // somebody else committed first: read again
                        }
                    }
                }
            });
            threads.add(thread);
            thread.start();
        }
        for (Thread thread : threads) thread.join();
        List<String> broken = Invariants.check(store.audit());
        Out.line(workers + " threads, a session each; each adds one to hits "
                + rounds + " times: BEGIN, GET, SET, COMMIT,");
        Out.line("  and on a conflict starts again");
        Out.line("  hits = " + store.get("hits") + "   commits accepted "
                + accepted.get() + "   the sheet: " + (broken.isEmpty() ? "clean"
                : broken.toString()));
        verdict("1000".equals(store.get("hits")) && accepted.get() == 1000
                && broken.isEmpty(),
                "1000 increments from 4 threads left 1000: no increment was "
                + "lost");
    }

    /** Commits while the sweeper thread removes expired entries. */
    private static void sweeper() throws Exception {
        final int rounds = 2000;
        ManualClock clock = new ManualClock();
        List<String> heard = Collections.synchronizedList(new ArrayList<>());
        Cache<String, String> store = new CacheBuilder<String, String>()
                .clock(clock).sweepEvery(1)
                .listener(event -> heard.add(event.cause.toString())).build();
        Session<String, String> ann = new Session<>(store);
        int halves = 0;
        int dirty = 0;
        for (int i = 0; i < rounds; i++) {
            ann.begin();
            ann.set("p" + i, "v", 3);
            ann.set("q" + i, "v", 3);
            ann.commit();
            if ((store.peek("p" + i) == null) != (store.peek("q" + i) == null)) {
                halves++;
            }
            if (i % 100 == 0 && !Invariants.check(store.audit()).isEmpty()) dirty++;
            clock.advance(1);
        }
        clock.advance(10);
        while (store.sweep(1000) > 0) {
            // drain what the sweeper thread has not reached yet
        }
        store.close();
        long expired = heard.stream().filter("EXPIRED"::equals).count();
        Out.line("the sweeper thread runs every millisecond; " + rounds
                + " transactions, each SETs two keys to live 3 ticks,");
        Out.line("  COMMITs, and then the clock moves one tick");
        Out.line("  commits seen half applied " + halves + "   audits not clean "
                + dirty);
        Out.line("  at the end: size " + store.size() + "   the listener heard "
                + heard.size() + " exits, " + expired + " of them EXPIRED");
        verdict(halves == 0 && dirty == 0 && store.size() == 0
                && heard.size() == 2 * rounds && expired == 2 * rounds,
                "2000 pairs committed under the sweeper; 4000 exits, each "
                + "once; 0 half applied");
    }

    /** The listener hears a write at COMMIT, never at the buffered SET. */
    private static void exits() {
        List<String> heard = new ArrayList<>();
        Cache<String, String> store = new CacheBuilder<String, String>()
                .listener(event -> heard.add(event.toString())).build();
        Session<String, String> ann = new Session<>(store);
        Session<String, String> bob = new Session<>(store);
        ann.set("x", "1");
        ann.set("y", "1");
        ann.begin();
        ann.set("x", "2");
        ann.delete("y");
        String open = heard.toString();
        ann.rollback();
        String rolled = heard.toString();
        Out.line("x = 1, y = 1. ann: BEGIN, SET x 2, DEL y");
        Out.line("  the listener heard " + open + "; after ROLLBACK " + rolled);
        ann.begin();
        ann.set("x", "2");
        ann.delete("y");
        ann.commit();
        String committed = heard.toString();
        Out.line("the same again, and COMMIT");
        Out.line("  the listener heard " + committed);
        heard.clear();
        ann.begin();
        ann.set("x", "3");
        bob.set("x", "9");
        String afterBob = heard.toString();
        boolean refusedCommit = false;
        try {
            ann.commit();
        } catch (ConflictException refused) {
            refusedCommit = true;
        }
        Out.line("ann: BEGIN, SET x 3; bob SETs x 9; ann's COMMIT is refused");
        Out.line("  the listener heard " + heard + ": bob's write, and nothing "
                + "of ann's");
        verdict(open.equals("[]") && rolled.equals("[]")
                && committed.equals("[REPLACED x=1, REMOVED y=1]")
                && refusedCommit && heard.toString().equals(afterBob)
                && afterBob.equals("[REPLACED x=2]"),
                "0 exits told for buffered, rolled back or refused writes; 2 "
                + "at the COMMIT");
    }

    /** Capacity ON: an entry with an uncommitted write is evicted underneath it. */
    private static void evicted() {
        Cache<String, String> small = new CacheBuilder<String, String>()
                .capacity(2).build();
        Session<String, String> ann = new Session<>(small);
        ann.set("k", "1");
        ann.begin();
        ann.set("k", "2");
        small.put("p", "1");
        small.put("q", "1");
        String keys = small.keys().toString();
        String commit = "accepted";
        try {
            ann.commit();
        } catch (ConflictException refused) {
            commit = "refused: " + refused.getMessage();
        }
        Out.line("capacity 2. k = 1. ann: BEGIN, SET k 2. Two other puts evict k");
        Out.line("  keys " + keys + "   COMMIT " + commit);
        Out.line("  keys " + small.keys() + "   k = " + small.peek("k"));
        verdict(keys.equals("[p, q]") && commit.startsWith("refused: conflict on k")
                && small.peek("k") == null,
                "k was evicted under the open transaction; the COMMIT was "
                + "refused whole");
    }

    /** Capacity ON, by weight: a write-set the cache has no room for. */
    private static void bounded() {
        Cache<String, String> small = new CacheBuilder<String, String>()
                .capacity(10).weigher((key, value) -> value.length()).build();
        Session<String, String> ann = new Session<>(small);
        ann.begin();
        ann.set("a", "12345");
        ann.set("b", "12345678901");
        String commit = "accepted";
        try {
            ann.commit();
        } catch (ConflictException refused) {
            commit = "refused, a conflict";
        } catch (IllegalStateException refused) {
            commit = "refused: " + refused.getMessage();
        }
        int in = small.size();
        Out.line("a budget of 10 by weight. ann: BEGIN, SET a (weighs 5), SET b "
                + "(weighs 11), COMMIT");
        Out.line("  COMMIT " + commit);
        Out.line("  keys " + small.keys() + "   depth " + ann.depth());
        verdict(commit.startsWith("refused: no room for b") && in == 1,
                "refused for room on a bounded cache is NOT all or nothing: "
                + "1 of 2 stayed");
    }
}
