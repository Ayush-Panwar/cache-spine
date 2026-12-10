import java.nio.file.Files;
import java.nio.file.Path;
import java.util.concurrent.atomic.AtomicLong;
import services.CommandLoop;
import services.KeyValueStore;

/**
 * The tests handed over with the store. No framework: each test is a method
 * that opens its own store on its own directory, and check() counts.
 *   javac -d out $(find . -name '*.java') && java -cp out StoreTest
 */
public class StoreTest {
    private static int passed;
    private static int failed;
    private static final AtomicLong CLOCK = new AtomicLong(1000);

    public static void main(String[] args) throws Exception {
        setGetDel();
        expiry();
        transaction();
        conflict();
        nested();
        restart();
        System.out.println(failed == 0
                ? "VERDICT: PASS  " + passed + " checks in 6 tests"
                : "VERDICT: FAIL  " + failed + " checks of "
                        + (passed + failed));
    }

    private static void setGetDel() throws Exception {
        try (KeyValueStore store = open(fresh())) {
            CommandLoop c = new CommandLoop(store);
            check("set", c.run("SET a 1").equals("OK"));
            check("get", c.run("GET a").equals("1"));
            check("miss", c.run("GET b").equals("(nil)"));
            check("del held", c.run("DEL a").equals("1"));
            check("del missing", c.run("DEL a").equals("0"));
            check("bad line", c.run("SET a").startsWith("ERR"));
        }
    }

    private static void expiry() throws Exception {
        try (KeyValueStore store = open(fresh())) {
            CommandLoop c = new CommandLoop(store);
            c.run("SET t v 10");
            c.run("SET t v2 100");          // the first heap pair is stale now
            CLOCK.addAndGet(10);
            check("stale pair removes nothing", store.purge() == 0);
            check("still live", c.run("GET t").equals("v2"));
            CLOCK.addAndGet(90);
            check("lazy", c.run("GET t").equals("(nil)") && store.size() == 1);
            check("active", store.purge() == 1 && store.size() == 0);
        }
    }

    private static void transaction() throws Exception {
        try (KeyValueStore store = open(fresh())) {
            CommandLoop a = new CommandLoop(store);
            CommandLoop b = new CommandLoop(store);
            a.run("SET count 10");
            a.run("BEGIN");
            a.run("SET count 20");
            check("own write", a.run("GET count").equals("20"));
            check("hidden", b.run("GET count").equals("10"));
            a.run("COMMIT");
            check("visible", b.run("GET count").equals("20"));
            a.run("BEGIN");
            a.run("DEL count");
            a.run("ROLLBACK");
            check("rollback", b.run("GET count").equals("20"));
            check("no transaction", a.run("COMMIT").startsWith("ERR"));
        }
    }

    private static void conflict() throws Exception {
        try (KeyValueStore store = open(fresh())) {
            CommandLoop a = new CommandLoop(store);
            CommandLoop b = new CommandLoop(store);
            a.run("SET n 1");
            a.run("BEGIN");
            a.run("GET n");
            b.run("SET n 5");
            a.run("SET n 2");
            a.run("SET other 1");
            check("refused", a.run("COMMIT").startsWith("ERR"));
            check("first wins", b.run("GET n").equals("5"));
            check("none of it", b.run("GET other").equals("(nil)"));
        }
    }

    private static void nested() throws Exception {
        try (KeyValueStore store = open(fresh())) {
            CommandLoop a = new CommandLoop(store);
            a.run("BEGIN");
            a.run("SET x 1");
            a.run("BEGIN");
            a.run("SET x 2");
            a.run("COMMIT");
            check("inner commit stays inside", store.get("x") == null);
            a.run("COMMIT");
            check("outer commit", "2".equals(store.get("x")));
        }
    }

    private static void restart() throws Exception {
        Path dir = fresh();
        KeyValueStore first = open(dir);
        CommandLoop c = new CommandLoop(first);
        c.run("SET a 1");
        c.run("SET gone 1");
        c.run("DEL gone");
        try (KeyValueStore second = open(dir)) {      // first is never closed
            check("log", "1".equals(second.get("a")) && second.get("gone") == null);
            second.save();
            new CommandLoop(second).run("SET b 2");
        }
        try (KeyValueStore third = open(dir)) {
            check("snapshot, then log", "1".equals(third.get("a"))
                    && "2".equals(third.get("b")));
        }
        first.close();
    }

    private static Path fresh() throws Exception {
        return Files.createTempDirectory("mini-redis-test");
    }

    private static KeyValueStore open(Path dir) {
        return new KeyValueStore(dir, CLOCK::get);
    }

    private static void check(String name, boolean ok) {
        if (ok) passed++;
        else failed++;
        System.out.println((ok ? "  ok    " : "  FAIL  ") + name);
    }
}
// Recorded by lab/u24/run-all.sh as lab/u24/runs/tests-model.txt.
