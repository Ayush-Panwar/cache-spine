import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import java.util.Random;
import java.util.Set;
import models.ManualClock;
import services.Cache;
import services.CacheBuilder;
import services.Session;

/**
 * Grades card C12, the value index: int count(V value) and Set<K> keysWith(V value)
 * on Cache. grade.sh runs it on your folder. run-all.sh records it on the reference
 * answer into runs/reference.txt and on the wrong version into runs/wrong.txt.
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
        c.put("a", "red");
        c.put("b", "red");
        c.put("c", "blue");
        check("[written] count(red) with a and b red", c.count("red"), 2);
        check("[written] keysWith(red)", c.keysWith("red"), Set.of("a", "b"));
        check("[written] a value nobody holds", c.count("green"), 0);

        c.put("a", "blue");
        check("[replaced] a went from red to blue: count(red)", c.count("red"), 1);
        check("[replaced] and count(blue)", c.count("blue"), 2);

        c.put("d", "red");
        check("[evicted] d=red pushed out b=red: count(red)", c.count("red"), 1);
        check("[evicted] and it is d that holds it", c.keysWith("red"), Set.of("d"));

        c.put("e", "green", 5);
        check("[evicted] e pushed out c=blue: count(blue)", c.count("blue"), 1);
        clock.advance(5);
        check("[expired] e=green past its deadline, nothing swept: count(green)",
                c.count("green"), 0);

        c.remove("a");
        check("[removed] remove(a), the last blue: count(blue)", c.count("blue"), 0);

        Session<String, String> session = new Session<>(c);
        session.begin();
        session.set("x", "red");
        check("[commit] a write in an open transaction is not counted",
                c.count("red"), 1);
        session.commit();
        check("[commit] after COMMIT it is", c.count("red"), 2);

        c.clear();
        check("[cleared] clear(): count(red)", c.count("red"), 0);

        Cache<String, String> small = new CacheBuilder<String, String>().capacity(4)
                .weigher((key, value) -> value.length()).build();
        small.put("big", "12345");
        check("[refused] a put heavier than the capacity is not counted",
                small.count("12345"), 0);

        Cache<String, String> shared = new CacheBuilder<String, String>()
                .capacity(20).build();
        List<Thread> threads = new ArrayList<>();
        for (int t = 0; t < 4; t++) {
            Random random = new Random(t);
            Thread thread = new Thread(() -> {
                for (int i = 0; i < 3000; i++) {
                    String key = "k" + random.nextInt(50);
                    if (random.nextInt(3) == 0) shared.remove(key);
                    else shared.put(key, "v" + random.nextInt(5));
                }
            });
            threads.add(thread);
            thread.start();
        }
        for (Thread thread : threads) thread.join();
        int total = 0;
        for (int v = 0; v < 5; v++) total += shared.count("v" + v);
        check("[threads] after 4 threads, the counts add up to the size",
                total == shared.size(), true);
    }
}
