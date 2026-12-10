import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import java.util.Random;
import java.util.TreeSet;
import models.ManualClock;
import services.Cache;
import services.CacheBuilder;
import services.Session;

/**
 * Grades card C11, the prefix scan: List<K> scan(String prefix) on Cache.
 * grade.sh runs it on your folder. run-all.sh records it on the reference answer
 * into runs/reference.txt and on the wrong version into runs/wrong.txt.
 * The word in brackets is the way in or out that the check is about.
 */
public final class Check {
    static int passed;
    static int failed;

    static void check(String what, Object got, Object want) {
        boolean ok = Objects.equals(got, want);
        if (ok) passed++; else failed++;
        System.out.println((ok ? "  ok     " : "  WRONG  ") + what);
        System.out.println("             " + got
                + (ok ? "" : "   (expected " + want + ")"));
    }

    public static void main(String[] args) throws Exception {
        try {
            checks();
        } catch (Throwable thrown) {
            failed++;
            System.out.println("  WRONG  it threw " + thrown);
        }
        System.out.println("VERDICT: " + (failed == 0 ? "PASS" : "FAIL") + "  "
                + passed + " of " + (passed + failed) + " checks");
    }

    static void checks() throws Exception {
        ManualClock clock = new ManualClock();
        Cache<String, String> c = new CacheBuilder<String, String>().capacity(3)
                .clock(clock).build();
        c.put("user:2", "b");
        c.put("user:1", "a");
        c.put("order:9", "z");
        check("[order] scan(user:) is in key order, not arrival order",
                c.scan("user:"), List.of("user:1", "user:2"));
        check("[order] scan of the empty prefix is every key",
                c.scan(""), List.of("order:9", "user:1", "user:2"));
        check("[order] no match is an empty list", c.scan("x"), List.of());

        c.put("user:3", "c");
        check("[evicted] a scan is not a use: user:2 was still coldest, and left",
                c.scan("user:"), List.of("user:1", "user:3"));

        c.put("user:4", "d", 5);
        clock.advance(5);
        check("[expired] past its deadline, before any sweep",
                c.scan("user:"), List.of("user:3"));
        c.sweep(10);
        check("[expired] and after the sweep", c.scan("user:"), List.of("user:3"));

        c.remove("user:3");
        check("[removed] remove(user:3)", c.scan("user:"), List.of());

        c.putIfAbsent("user:5", "e");
        c.compute("user:6", (key, old) -> "f");
        check("[written] putIfAbsent and compute are writes too",
                c.scan("user:"), List.of("user:5", "user:6"));

        Session<String, String> session = new Session<>(c);
        session.begin();
        session.set("user:7", "g");
        check("[commit] a write in an open transaction is not scanned",
                c.scan("user:7"), List.of());
        session.commit();
        check("[commit] after COMMIT it is", c.scan("user:7"), List.of("user:7"));

        c.clear();
        check("[cleared] clear()", c.scan(""), List.of());

        Cache<String, String> small = new CacheBuilder<String, String>().capacity(4)
                .weigher((key, value) -> value.length()).build();
        small.put("big", "12345");
        check("[refused] a put heavier than the capacity changed nothing",
                small.scan(""), List.of());

        Cache<String, String> loading = new CacheBuilder<String, String>()
                .capacity(4).loader(key -> null).rememberAbsent(100).build();
        loading.get("ghost");
        check("[absent] a remembered 'not found' is not a key",
                loading.scan(""), List.of());

        Cache<String, String> shared = new CacheBuilder<String, String>()
                .capacity(20).build();
        List<Thread> threads = new ArrayList<>();
        for (int t = 0; t < 4; t++) {
            Random random = new Random(t);
            Thread thread = new Thread(() -> {
                for (int i = 0; i < 3000; i++) {
                    String key = "k" + random.nextInt(50);
                    if (random.nextInt(3) == 0) shared.remove(key);
                    else shared.put(key, "v");
                }
            });
            threads.add(thread);
            thread.start();
        }
        for (Thread thread : threads) thread.join();
        check("[threads] after 4 threads, scan equals the keys held",
                shared.scan("").equals(new ArrayList<>(new TreeSet<>(shared.keys()))),
                true);
    }
}
