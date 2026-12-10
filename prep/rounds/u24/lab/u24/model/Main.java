import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Comparator;
import java.util.concurrent.atomic.AtomicLong;
import java.util.stream.Stream;
import services.CommandLoop;
import services.KeyValueStore;

/**
 * An in-memory key-value store with transactions.
 *
 * REQUIREMENTS, as agreed
 *  1. SET key value [seconds], GET key, DEL key. O(1) on average. One line in,
 *     one line out: OK, the value or (nil), 1 or 0, or a line starting ERR.
 *  2. A key with seconds is gone at its deadline: a GET never returns it (lazy),
 *     and purge() takes it out of memory in batches (active), on its own thread.
 *  3. BEGIN, COMMIT, ROLLBACK per session. A session reads its own open writes;
 *     everyone else sees them only after COMMIT, and sees all of them or none.
 *  4. Many clients at once. Two transactions that touch one key: the first
 *     COMMIT wins, the second gets ERR and is gone.
 *  5. Every commit is on disk before anyone can read it. A restart on the same
 *     directory brings back exactly what was committed. SAVE writes a snapshot
 *     and empties the log.
 *  6. Stretch: BEGIN inside BEGIN. An inner COMMIT merges into the outer one.
 *  7. Stretch: FIND value gives the keys that hold it.
 *
 * OUT OF SCOPE (said aloud): a capacity and eviction; a network; more than one
 * process; values with spaces; fsync on every commit; a snapshot of what a
 * transaction read.
 *
 * LEDGER
 *  models/      Write             one intended change: value, absolute deadline
 *               Entry             what the map holds: value, deadline, version
 *               ExpiryHeap        deadlines, earliest on top; stale pairs allowed
 *               WriteLayer        one open transaction: its writes, what it saw
 *               ConflictException a COMMIT refused
 *  repository/  Journal           the log (one line per commit) and the snapshot
 *  services/    KeyValueStore     the map, the lock, applyAll, purge, save
 *               Session           one client: a stack of layers over the store
 *               CommandLoop       one line in, one line out; a table of handlers
 *  tests/       StoreTest         the hand-over tests: java StoreTest
 */
public class Main {
    private static int shown;
    private static int wrong;

    /** With a directory: the command line. With nothing: the demo, as an audit. */
    public static void main(String[] args) throws Exception {
        if (args.length == 0) {
            demo();
            return;
        }
        try (KeyValueStore store = new KeyValueStore(Path.of(args[0]),
                () -> System.currentTimeMillis() / 1000)) {
            store.startPurger(200);
            BufferedReader in =
                    new BufferedReader(new InputStreamReader(System.in));
            new CommandLoop(store).serve(in, System.out);
        }
    }

    private static void demo() throws Exception {
        Path dir = Files.createTempDirectory("mini-redis-demo");
        AtomicLong clock = new AtomicLong(1000);
        KeyValueStore store = new KeyValueStore(dir, clock::get);
        CommandLoop a = new CommandLoop(store);
        CommandLoop b = new CommandLoop(store);

        System.out.println("1. set, get, del");
        say(a, "SET count 10", "OK");
        say(a, "GET count", "10");
        say(a, "DEL nothing", "0");
        say(a, "FLY count", "ERR unknown command FLY");

        System.out.println("2. a key with seconds");
        say(a, "SET token abc 30", "OK");
        clock.addAndGet(29);
        say(a, "GET token", "abc");
        clock.addAndGet(1);
        say(a, "GET token", "(nil)");
        int held = store.size();
        int purged = store.purge();
        line("in memory until the purge: size " + held + ", purge() removed "
                + purged + ", size " + store.size(), purged == 1 && held == 2);

        System.out.println("3. a transaction, the brief's own example");
        say(a, "BEGIN", "OK");
        say(a, "SET count 20", "OK");
        say(a, "GET count", "20");
        say(b, "GET count", "10");
        say(a, "COMMIT", "OK");
        say(b, "GET count", "20");

        System.out.println("4. two transactions on one key: the first commit wins");
        say(a, "BEGIN", "OK");
        say(a, "GET count", "20");
        say(b, "SET count 99", "OK");
        say(a, "SET count 21", "OK");
        String refused = a.run("COMMIT");
        line(String.format("%-16s -> %s", "COMMIT", refused),
                refused.startsWith("ERR"));
        say(a, "GET count", "99");

        System.out.println("6. a transaction inside a transaction");
        say(a, "BEGIN", "OK");
        say(a, "SET x outer", "OK");
        say(a, "BEGIN", "OK");
        say(a, "SET x inner", "OK");
        say(a, "ROLLBACK", "OK");
        say(a, "GET x", "outer");
        say(a, "COMMIT", "OK");

        System.out.println("7. keys by value");
        say(a, "SET y outer", "OK");
        say(a, "FIND outer", "x y");

        System.out.println("5. the process dies; a new one opens the directory");
        KeyValueStore again = new KeyValueStore(dir, clock::get);
        CommandLoop c = new CommandLoop(again);
        say(c, "GET count", "99");
        say(c, "GET x", "outer");
        say(c, "GET token", "(nil)");
        say(c, "SAVE", "OK");
        line("after SAVE the log holds " + Files.size(dir.resolve("log"))
                + " bytes", Files.size(dir.resolve("log")) == 0);
        again.close();
        KeyValueStore third = new KeyValueStore(dir, clock::get);
        say(new CommandLoop(third), "GET count", "99");

        third.close();
        store.close();
        try (Stream<Path> files = Files.walk(dir)) {
            files.sorted(Comparator.reverseOrder())
                    .forEach(f -> f.toFile().delete());
        }
        System.out.println(wrong == 0
                ? "VERDICT: PASS  " + shown + " lines shown, each as agreed"
                : "VERDICT: FAIL  " + wrong + " of " + shown + " not as agreed");
    }

    private static void say(CommandLoop loop, String command, String expected) {
        String reply = loop.run(command);
        line(String.format("%-16s -> %s", command, reply), reply.equals(expected));
    }

    private static void line(String text, boolean asAgreed) {
        shown++;
        if (!asAgreed) wrong++;
        System.out.println("   " + text + (asAgreed ? "" : "   <-- NOT AS AGREED"));
    }
}
// Recorded by lab/u24/run-all.sh as lab/u24/runs/demo-model.txt.
