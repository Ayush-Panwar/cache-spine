package lab.u23.drivers;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import lab.u23.steps.Lab;
import models.ConflictException;
import models.ManualClock;
import repository.Codec;
import services.Cache;
import services.CacheBuilder;
import services.Session;

/**
 * The log against each earlier concern, one meeting per run, on the stage's own
 * classes. Nothing is timed: every run counts records, or compares a rebuilt store
 * with the one that died.
 *
 *   java lab.u23.drivers.Interactions txn | ttl | threads | undo | crash | twice
 *                                     | visible | limit
 */
public class Interactions {
    private static final ManualClock CLOCK = new ManualClock();
    private static final List<Cache<String, String>> OPENED = new ArrayList<>();

    public static void main(String[] args) throws Exception {
        try {
            switch (args[0]) {
                case "txn": txn(); break;
                case "ttl": ttl(); break;
                case "threads": threads(); break;
                case "undo": undo(); break;
                case "crash": crash(); break;
                case "twice": twice(); break;
                case "visible": visible(); break;
                case "limit": limit(); break;
                default: throw new IllegalArgumentException(args[0]);
            }
        } finally {
            for (Cache<String, String> cache : OPENED) cache.close();
            Lab.done();
        }
    }

    private static Cache<String, String> open(Path dir) {
        return open(dir, Codec.STRING);
    }

    private static Cache<String, String> open(Path dir, Codec<String> values) {
        Cache<String, String> cache = new CacheBuilder<String, String>()
                .clock(CLOCK).durable(dir, Codec.STRING, values).build();
        OPENED.add(cache);
        return cache;
    }

    private static String contents(Cache<String, String> cache) {
        TreeMap<String, String> all = new TreeMap<>();
        for (String key : cache.keys()) {
            String value = cache.peek(key);
            if (value != null) all.put(key, value);
        }
        return all.toString();
    }

    private static int records(Path dir) {
        return Lab.records(dir).size();
    }

    private static void verdict(boolean ok, String pass) {
        System.out.println(ok ? "VERDICT: PASS  " + pass
                : "VERDICT: FAIL  the run did not show what the page describes");
    }

    // ---- transactions: one record, or none ----

    private static void txn() {
        Path dir = Lab.dir("txn");
        Cache<String, String> cache = open(dir);
        Session<String, String> ann = new Session<>(cache);
        Session<String, String> bob = new Session<>(cache);
        ann.set("a", "1");
        ann.set("b", "2");
        int base = records(dir);
        Lab.line("two sets: " + base + " records");

        ann.begin();
        ann.set("a", "10");
        ann.delete("b");
        ann.set("c", "3");
        int open = records(dir) - base;
        ann.commit();
        int committed = records(dir) - base;
        Lab.line("BEGIN, three changes: " + open + " records. COMMIT: " + committed
                + " record, and it says: " + Lab.words(Lab.records(dir).get(base)));

        ann.begin();
        ann.set("a", "99");
        ann.rollback();
        int rolledBack = records(dir) - base - committed;
        Lab.line("BEGIN, a change, ROLLBACK: " + rolledBack + " records");

        ann.begin();
        ann.commit();
        int empty = records(dir) - base - committed;
        Lab.line("BEGIN, COMMIT with nothing in between: " + empty + " records");

        ann.begin();
        ann.get("c");
        bob.set("c", "bob's");
        int afterBob = records(dir);
        ann.set("d", "4");
        String refused = "accepted";
        try {
            ann.commit();
        } catch (ConflictException conflict) {
            refused = "refused, " + conflict.getMessage();
        }
        int conflict = records(dir) - afterBob;
        Lab.line("ann reads c, bob sets c (1 record), ann sets d and commits: "
                + refused + ": " + conflict + " records");

        int beforeClear = records(dir);
        cache.clear();
        int cleared = records(dir) - beforeClear;
        Lab.line("clear() on " + 2 + " entries: " + cleared + " record, and it says: "
                + Lab.words(Lab.records(dir).get(beforeClear)));
        ann.set("z", "last");
        String live = contents(cache);
        String rebuilt = contents(open(dir));
        Lab.line("one more set, then the process dies. live " + live + ", rebuilt "
                + rebuilt);
        verdict(open == 0 && committed == 1 && rolledBack == 0 && empty == 0
                && conflict == 0 && cleared == 1 && live.equals(rebuilt),
                "a commit is 1 record; an open, rolled back, empty or refused one is 0");
    }

    // ---- expiry: the deadline in the record is an absolute tick ----

    private static void ttl() {
        Path dir = Lab.dir("ttl");
        Cache<String, String> cache = open(dir);
        new Session<>(cache).set("t", "short", 10);
        new Session<>(cache).set("a", "1");
        Lab.line("tick 0: set t for 10 ticks. Its record says: "
                + Lab.words(Lab.records(dir).get(0)));
        CLOCK.advance(4);
        Cache<String, String> second = open(dir);
        long deadline = second.audit().deadlines.get("t");
        Lab.line("the process dies; a new one starts at tick 4. t expires at tick "
                + deadline + ": the 4 ticks it was down count");
        CLOCK.advance(5);
        String atNine = second.peek("t");
        CLOCK.advance(1);
        String atTen = second.peek("t");
        Lab.line("tick 9: t is " + atNine + ". tick 10: t is " + atTen);
        Cache<String, String> third = open(dir);
        int size = third.size();
        Lab.line("a process started at tick 10 holds " + size + " entry, "
                + contents(third) + ": the record of t was read and skipped");
        verdict(deadline == 10 && "short".equals(atNine) && atTen == null && size == 1,
                "set for 10 ticks at tick 0, restarted at tick 4: gone at tick 10");
    }

    // ---- threads: the order of records is the order of commits ----

    private static void threads() throws Exception {
        Path dir = Lab.dir("threads");
        Cache<String, String> cache = open(dir);
        int threads = 4;
        int each = 250;
        List<Thread> all = new ArrayList<>();
        for (int t = 0; t < threads; t++) {
            int id = t;
            Thread thread = new Thread(() -> {
                Session<String, String> session = new Session<>(cache);
                for (int i = 0; i < each; i++) {
                    session.set("k" + i % 3, "t" + id + "-" + i);
                }
            });
            all.add(thread);
            thread.start();
        }
        for (Thread thread : all) thread.join();
        List<String> lines = Lab.records(dir);
        // what the log says each key ended as: its LAST record
        Map<String, String> last = new HashMap<>();
        int whole = 0;
        for (String line : lines) {
            String words = Lab.words(line);
            if (words.startsWith("torn")) continue;
            whole++;
            if (words.endsWith(" gone")) {
                last.remove(words.substring(0, words.length() - 5));
            } else {
                last.put(words.substring(0, words.indexOf('=')),
                        words.substring(words.indexOf('=') + 1));
            }
        }
        String live = contents(cache);
        String byLog = new TreeMap<>(last).toString();
        String rebuilt = contents(open(dir));
        Lab.line(threads + " threads, " + each + " writes each, on 3 keys: "
                + lines.size() + " lines in the log, " + whole + " of them whole "
                + "records");
        Lab.line("  live in memory:              " + live);
        Lab.line("  the last record of each key: " + byLog);
        Lab.line("  rebuilt by a new process:    " + rebuilt);
        verdict(lines.size() == threads * each && whole == lines.size()
                && live.equals(byLog) && live.equals(rebuilt),
                "1000 records from 4 threads, none torn; each key's last record is "
                + "its live value");
    }

    // ---- undo: logged like any change; the piles are not kept ----

    private static void undo() {
        Path dir = Lab.dir("undo");
        Cache<String, String> cache = open(dir);
        Session<String, String> session = new Session<>(cache);
        session.set("f", "6");
        session.set("f", "changed");
        session.delete("f");
        int before = records(dir);
        session.undo();
        session.undo();
        Lab.line("set f 6, set f changed, delete f: " + before + " records. Two "
                + "undos: " + (records(dir) - before) + " more");
        for (String line : Lab.records(dir)) Lab.line("    | " + Lab.words(line));
        String live = contents(cache);
        Cache<String, String> second = open(dir);
        Session<String, String> fresh = new Session<>(second);
        boolean undone = fresh.undo();
        boolean redone = fresh.redo();
        Lab.line("the process dies. rebuilt: " + contents(second) + ". A new session "
                + "has something to undo: " + undone + ", to redo: " + redone);
        verdict(records(dir) - before == 2 && live.equals("{f=6}")
                && contents(second).equals(live) && !undone && !redone,
                "2 undos are 2 records; the rebuilt store has f=6 and empty piles");
    }

    // ---- a crash at every byte of a record ----

    private static void crash() {
        int length = 0;
        int cuts = 0;
        int asBefore = 0;
        int asAfter = 0;
        int other = 0;
        String before = "";
        String after = "";
        for (int keep = 0; keep == 0 || keep <= length; keep++) {
            Path dir = Lab.dir("crash");
            Cache<String, String> cache = open(dir);
            Session<String, String> session = new Session<>(cache);
            session.set("a", "1");
            session.set("b", "2");
            before = contents(cache);
            session.begin();
            session.set("a", "10");
            session.delete("b");
            session.set("c", "3");
            session.commit();
            after = contents(cache);
            length = Lab.lastRecordLength(dir);
            Lab.tear(dir, keep);
            String rebuilt = contents(open(dir));
            cuts++;
            if (rebuilt.equals(before)) asBefore++;
            else if (rebuilt.equals(after)) asAfter++;
            else other++;
        }
        Lab.line("two sets, then a commit of three changes: its record is " + length
                + " bytes, line break included");
        Lab.line("the process dies with 0, 1, 2, ... " + length + " of those bytes on "
                + "disk: " + cuts + " runs, each rebuilt by a new process");
        Lab.line("  rebuilt as before the commit, " + before + ": " + asBefore);
        Lab.line("  rebuilt as after the commit, " + after + ": " + asAfter);
        Lab.line("  rebuilt as anything else: " + other);
        verdict(other == 0 && asAfter == 1 && asBefore == length,
                "a crash at each of " + cuts + " points: " + asBefore
                + " as before the commit, 1 as after, 0 between");
    }

    // ---- replay is safe to repeat ----

    private static void twice() throws Exception {
        Path dir = Lab.dir("twice");
        Cache<String, String> cache = open(dir);
        Session<String, String> session = new Session<>(cache);
        session.set("a", "1");
        session.set("b", "2");
        session.set("t", "short", 10);
        session.delete("b");
        session.begin();
        session.set("a", "10");
        session.set("c", "3");
        session.commit();
        String live = contents(cache);
        int once = records(dir);
        byte[] log = Files.readAllBytes(Lab.log(dir));
        Lab.append(dir, new String(log, StandardCharsets.UTF_8));
        int doubled = records(dir);
        String rebuilt = contents(open(dir));
        Lab.line(once + " records, live " + live);
        Lab.line("the whole log written onto its own end: " + doubled + " records. "
                + "rebuilt " + rebuilt);
        String again = contents(open(dir));
        String third = contents(open(dir));
        Lab.line("started twice more on the same files: " + again + ", " + third);

        // the record that is NOT safe to repeat, for contrast: a change, not a state
        long counter = 0;
        long state = 0;
        String[] deltas = {"add 5", "add 5", "add 5"};
        String[] states = {"is 5", "is 10", "is 15"};
        for (int pass = 0; pass < 2; pass++) {
            for (String delta : deltas) counter += Long.parseLong(delta.substring(4));
            for (String is : states) state = Long.parseLong(is.substring(3));
        }
        Lab.line("for contrast, three records that say \"add 5\" replayed twice come "
                + "to " + counter + "; three that say \"is 5\", \"is 10\", \"is 15\" "
                + "come to " + state);
        verdict(rebuilt.equals(live) && again.equals(live) && third.equals(live)
                && doubled == 2 * once && counter == 30,
                "every record replayed twice, and 3 starts in a row: the same store");
    }

    // ---- I28: the record is in the log before anyone else sees the change ----

    private static void visible() throws Exception {
        Path dir = Lab.dir("visible");
        String[] seen = new String[1];
        int[] recordsWhenSeen = new int[1];
        boolean[] parked = new boolean[1];
        Cache<String, String>[] holder = new Cache[1];
        Thread[] reader = new Thread[1];
        Codec<String> watching = new Codec<>() {
            public String encode(String value) {
                // called by the journal, inside the cache's lock, while it builds the
                // record of this write
                if (value.equals("v2") && reader[0] == null) {
                    reader[0] = new Thread(() -> {
                        seen[0] = holder[0].get("k");
                        recordsWhenSeen[0] = records(dir);
                    });
                    reader[0].start();
                    // wait until the reader is parked on the lock: a state, not a time
                    // (the bound only ends the run if the reader never parks at all)
                    long giveUp = System.nanoTime() + 5_000_000_000L;
                    while (reader[0].getState() != Thread.State.WAITING
                            && System.nanoTime() < giveUp) {
                        Thread.onSpinWait();
                    }
                    parked[0] = reader[0].getState() == Thread.State.WAITING;
                }
                return value;
            }

            public String decode(String text) {
                return text;
            }
        };
        Cache<String, String> cache = open(dir, watching);
        holder[0] = cache;
        cache.put("k", "v1");
        cache.put("k", "v2");
        reader[0].join();
        Lab.line("the writer sets k to v2. While the journal is building the record, "
                + "a second thread calls get(k)");
        Lab.line("  the reader's thread state while the record was being written: "
                + (parked[0] ? "WAITING (parked on the cache's lock)" : "not parked"));
        Lab.line("  when the reader got its answer it was " + seen[0] + ", and the "
                + "log held " + recordsWhenSeen[0] + " records");
        verdict(parked[0] && "v2".equals(seen[0]) && recordsWhenSeen[0] == 2,
                "the reader waited on the lock; it saw v2 with v2's record "
                + "already in the log");
    }

    // ---- the limit: the write of the record fails, and the process lives ----

    private static void limit() {
        Path dir = Lab.dir("limit");
        Codec<String> failing = new Codec<>() {
            public String encode(String value) {
                if (value.equals("unwritable")) {
                    throw new IllegalStateException("the disk refused the record");
                }
                return value;
            }

            public String decode(String text) {
                return text;
            }
        };
        Cache<String, String> cache = open(dir, failing);
        cache.put("a", "1");
        String thrown = "nothing";
        try {
            cache.put("p", "unwritable");
        } catch (IllegalStateException refused) {
            thrown = refused.getMessage();
        }
        String inMemory = cache.peek("p");
        int logged = records(dir);
        String rebuilt = contents(open(dir));
        Lab.line("set p, and the journal cannot write its record: put throws \""
                + thrown + "\"");
        Lab.line("  the process is still running. p in memory: " + inMemory
                + ". records in the log: " + logged);
        Lab.line("  rebuilt by a new process: " + rebuilt);
        Lab.line("  a crash cannot do this: a dead process shows its memory to "
                + "nobody. A failed write in a live process can");
        verdict("unwritable".equals(inMemory) && logged == 1
                && rebuilt.equals("{a=1}"),
                "the limit is real: a failed log write left p in memory and not "
                + "in the log");
    }
}
