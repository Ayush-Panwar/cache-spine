import java.io.BufferedReader;
import java.io.ByteArrayOutputStream;
import java.io.PrintStream;
import java.io.StringReader;
import java.util.concurrent.atomic.AtomicInteger;
import models.ManualClock;
import repository.MapStore;
import services.Cache;
import services.CacheBuilder;
import services.CacheManager;
import services.CommandLoop;

/**
 * The checks of the rebuild: the builder refusing what means nothing, the manager of
 * named caches, and the command loop, through their public methods only. Each check
 * builds its own objects. Nothing here reads how you wrote them.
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

    private static String build(CacheBuilder<String, String> builder) {
        try {
            builder.build().close();
            return "built";
        } catch (IllegalStateException refused) {
            return "refused";
        } catch (RuntimeException other) {
            return "threw " + other;
        }
    }

    private static CacheBuilder<String, String> fresh() {
        return new CacheBuilder<String, String>();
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

    private static void run() throws Exception {
        String got = build(fresh().capacity(2).writeBehind(3)) + ", "
                + build(fresh().capacity(2).store(new MapStore<>()).writeBehind(3));
        check("1  a write policy with no store is refused; with a store it builds",
                got.equals("refused, built"), got);

        got = build(fresh().capacity(2).recomputeDependents()) + ", "
                + build(fresh().capacity(2).loader(key -> key)
                        .recomputeDependents());
        check("2  recompute with no loader is refused; with a loader it builds",
                got.equals("refused, built"), got);

        got = build(fresh().capacity(2).rememberAbsent(5)) + ", "
                + build(fresh().capacity(2).store(new MapStore<>())
                        .rememberAbsent(5));
        check("3  remembering an absence with nothing to load from is refused",
                got.equals("refused, built"), got);

        got = build(fresh().pinning()) + ", " + build(fresh().skipParents()) + ", "
                + build(fresh().leastImpact()) + ", " + build(fresh().admission());
        check("4  four eviction options, no capacity: each refused",
                got.equals("refused, refused, refused, refused"), got);

        CacheBuilder<String, String> mended = fresh().pinning();
        got = build(mended) + ", " + build(mended.capacity(2)) + ", "
                + build(fresh());
        check("5  a refused builder builds once it is given a capacity; no option "
                + "at all builds", got.equals("refused, built, built"), got);

        CacheManager manager = new CacheManager();
        AtomicInteger configured = new AtomicInteger();
        Cache<String, String> users = manager.cache("users", () -> {
            configured.incrementAndGet();
            return fresh().capacity(2);
        });
        Cache<String, String> again = manager.cache("users", () -> {
            configured.incrementAndGet();
            return fresh().capacity(99);
        });
        check("6  a second request for a name gets the same cache; its "
                + "configuration is never run",
                users == again && configured.get() == 1
                        && again.audit().capacity == 2,
                "same " + (users == again) + ", configured " + configured.get());

        Cache<String, String> sessions = manager.cache("sessions",
                () -> fresh().capacity(5));
        check("7  two names, two caches; names() in order",
                sessions != (Object) users
                        && manager.names().toString().equals("[sessions, users]"),
                manager.names().toString());

        try {
            manager.cache("broken", () -> fresh().pinning());
            got = "built";
        } catch (IllegalStateException refused) {
            got = "refused";
        }
        check("8  a refused configuration registers no name",
                got.equals("refused") && !manager.names().contains("broken"),
                got + ", names " + manager.names());

        MapStore<String, String> store = new MapStore<>();
        Cache<String, String> behind = manager.cache("behind",
                () -> fresh().capacity(5).store(store).writeBehind(10));
        behind.put("a", "1");
        String before = store.rows().toString();
        manager.close();
        check("9  close() closes every cache: a write still queued reaches the "
                + "store", before.equals("{}")
                        && store.rows().toString().equals("{a=1}"),
                before + " then " + store.rows());

        CommandLoop loop = new CommandLoop(fresh().capacity(2).build());
        got = String.join(" | ", loop.run("SET a 1"), loop.run("GET a"),
                loop.run("GET z"), loop.run("DEL a"), loop.run("DEL a"));
        check("10 SET, GET, GET of a missing key, DEL, DEL again",
                got.equals("OK | 1 | (nil) | 1 | 0"), got);

        loop.run("SET b 2");
        loop.run("SET a 1");
        got = loop.run("KEYS") + " | " + loop.run("CLEAR") + " | "
                + loop.run("KEYS");
        check("11 KEYS in order, CLEAR, KEYS",
                got.equals("[a, b] | OK | []") && !loop.run("STATS").isEmpty(), got);

        got = loop.run("GET") + " | " + loop.run("FLY away") + " | "
                + loop.run("SET a 1 soon").startsWith("ERR") + " | "
                + loop.run("SET a 1");
        check("12 a missing argument, an unknown word, a bad number: an ERR line "
                + "each; the loop goes on",
                got.equals("ERR GET needs more arguments | ERR unknown command FLY"
                        + " | true | OK"), got);

        ManualClock clock = new ManualClock();
        CommandLoop timed = new CommandLoop(fresh().capacity(2).clock(clock)
                .build());
        got = timed.run("SET t 1 50") + " | " + timed.run("GET t");
        clock.advance(50);
        got += " | " + timed.run("GET t");
        check("13 SET with a time to live: there, then gone when it has passed",
                got.equals("OK | 1 | (nil)"), got);

        ByteArrayOutputStream bytes = new ByteArrayOutputStream();
        new CommandLoop(fresh().capacity(2).build()).serve(new BufferedReader(
                new StringReader("set a 1\n\nget a\nGET\nquit\nGET a\n")),
                new PrintStream(bytes, true, "UTF-8"));
        got = bytes.toString("UTF-8").trim().replaceAll("\\R", " | ");
        check("14 serve: lower case, a blank line skipped, an ERR line, QUIT ends "
                + "it", got.equals("OK | 1 | ERR GET needs more arguments"), got);

        // two callers ask for one new name together. The schedule is forced: the
        // first caller's configuration starts the second and waits until that
        // thread has finished or can go no further.
        CacheManager shared = new CacheManager();
        AtomicInteger built = new AtomicInteger();
        Object[] theirs = new Object[1];
        Thread second = new Thread(() -> theirs[0] = shared.cache("users", () -> {
            built.incrementAndGet();
            return fresh().capacity(2);
        }));
        Cache<String, String> mine = shared.cache("users", () -> {
            built.incrementAndGet();
            second.start();
            while (second.getState() == Thread.State.RUNNABLE
                    || second.getState() == Thread.State.NEW) {
                Thread.onSpinWait();
            }
            return fresh().capacity(2);
        });
        second.join();
        check("15 two callers, one new name, arriving together: one cache, one "
                + "configuration run", mine == theirs[0] && built.get() == 1,
                "same " + (mine == theirs[0]) + ", configured " + built.get());
    }
}
