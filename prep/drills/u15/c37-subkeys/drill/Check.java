import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import java.util.Random;
import models.ManualClock;
import models.SubKey;
import services.Cache;
import services.CacheBuilder;
import services.Session;

/**
 * Grades card C37, sub-keys: models.SubKey(String key, String sub) as the K of the
 * cache (its text is key/sub), and on Cache List<K> group(Object group) and
 * int removeGroup(Object group).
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

    static SubKey at(String key, String sub) {
        return new SubKey(key, sub);
    }

    static void checks() throws Exception {
        ManualClock clock = new ManualClock();
        Cache<SubKey, String> c = new CacheBuilder<SubKey, String>().capacity(4)
                .clock(clock).build();
        c.put(at("u1", "name"), "Asha");
        c.put(at("u1", "city"), "Pune");
        c.put(at("u2", "name"), "Ravi");
        check("[written] the value for a pair", c.get(at("u1", "name")), "Asha");
        check("[written] every sub-key of u1, in the order written",
                String.valueOf(c.group("u1")), "[u1/name, u1/city]");
        check("[written] a key with no sub-keys", String.valueOf(c.group("u9")), "[]");

        c.remove(at("u1", "name"));
        check("[removed] one sub-key removed: the other stays",
                String.valueOf(c.group("u1")), "[u1/city]");
        c.remove(at("u1", "city"));
        check("[removed] the last sub-key removed: the key is gone",
                String.valueOf(c.group("u1")), "[]");

        c.put(at("u3", "a"), "1");
        c.put(at("u3", "b"), "2");
        c.put(at("u4", "a"), "3");
        c.put(at("u4", "b"), "4");
        check("[evicted] capacity 4: u2/name was coldest, and u2 has no sub-keys now",
                String.valueOf(c.group("u2")), "[]");
        c.put(at("u5", "a"), "5", 5);
        check("[evicted] u3/a pushed out alone: its sibling stays",
                String.valueOf(c.group("u3")), "[u3/b]");

        clock.advance(5);
        check("[expired] u5/a past its deadline, nothing swept",
                String.valueOf(c.group("u5")), "[]");

        check("[removed] removeGroup(u4) says how many left", c.removeGroup("u4"), 2);
        check("[removed] and u4 is empty", String.valueOf(c.group("u4")), "[]");
        check("[removed] and they are out of the cache", c.get(at("u4", "a")), null);

        Session<SubKey, String> session = new Session<>(c);
        session.begin();
        session.set(at("u6", "a"), "6");
        check("[commit] a write in an open transaction is not in the group",
                String.valueOf(c.group("u6")), "[]");
        session.commit();
        check("[commit] after COMMIT it is", String.valueOf(c.group("u6")), "[u6/a]");

        c.clear();
        check("[cleared] clear()", String.valueOf(c.group("u6")), "[]");

        Cache<SubKey, String> shared = new CacheBuilder<SubKey, String>().capacity(12)
                .build();
        List<Thread> threads = new ArrayList<>();
        for (int t = 0; t < 4; t++) {
            Random random = new Random(t);
            Thread thread = new Thread(() -> {
                for (int i = 0; i < 3000; i++) {
                    SubKey key = at("g" + random.nextInt(5), "s" + random.nextInt(5));
                    if (random.nextInt(3) == 0) shared.remove(key);
                    else shared.put(key, "v");
                }
            });
            threads.add(thread);
            thread.start();
        }
        for (Thread thread : threads) thread.join();
        int total = 0;
        for (int g = 0; g < 5; g++) total += shared.group("g" + g).size();
        check("[threads] after 4 threads, the groups add up to the size",
                total == shared.size(), true);
    }
}
