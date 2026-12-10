import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import java.util.Random;
import models.ManualClock;
import repository.HeapStorage;
import services.CacheBuilder;
import services.StoredCache;

/**
 * Grades card C30, the storage seam: repository.Storage<V> (store, read, free),
 * repository.HeapStorage<V> with size(), and services.StoredCache<K, V> built from a
 * CacheBuilder<K, Long> and a Storage<V>: put, put with a ttl, get, remove, clear,
 * size. grade.sh runs it on your folder. run-all.sh records it on the reference
 * answer into runs/reference.txt and on the wrong version into runs/wrong.txt.
 * The word in brackets is the way out that the check is about. "held" is how many
 * values the storage holds.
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
        HeapStorage<String> heap = new HeapStorage<>();
        StoredCache<String, String> c = new StoredCache<>(
                new CacheBuilder<String, Long>().capacity(3).clock(clock), heap);
        c.put("a", "A");
        c.put("b", "B");
        c.put("c", "C");
        check("[written] the value comes back through its handle", c.get("a"), "A");
        check("[written] three entries, held", heap.size(), 3);

        c.put("d", "D");
        check("[evicted] d pushed out b: get(b)", c.get("b"), null);
        check("[evicted] and b's value was freed: held", heap.size(), 3);

        c.put("a", "A2");
        check("[replaced] a written again: get(a)", c.get("a"), "A2");
        check("[replaced] and the old value was freed: held", heap.size(), 3);

        c.put("e", "E", 5);
        clock.advance(5);
        check("[expired] e past its deadline: get(e)", c.get("e"), null);
        check("[expired] and its value was freed: held equals size",
                heap.size() == c.size(), true);

        c.remove("a");
        check("[removed] remove(a): held equals size", heap.size() == c.size(), true);

        for (int i = 0; i < 100; i++) c.put("k" + i, "v" + i);
        check("[evicted] 100 more keys through capacity 3: held", heap.size(), 3);

        c.clear();
        check("[cleared] clear(): held", heap.size(), 0);

        HeapStorage<String> none = new HeapStorage<>();
        StoredCache<String, String> refusing = new StoredCache<>(
                new CacheBuilder<String, Long>().capacity(3)
                        .weigher((key, handle) -> 5), none);
        refusing.put("big", "never fits");
        check("[refused] a put the cache refused: get", refusing.get("big"), null);
        check("[refused] and nothing is left in the storage: held", none.size(), 0);

        HeapStorage<String> busy = new HeapStorage<>();
        StoredCache<String, String> shared = new StoredCache<>(
                new CacheBuilder<String, Long>().capacity(20), busy);
        List<Thread> threads = new ArrayList<>();
        for (int t = 0; t < 4; t++) {
            Random random = new Random(t);
            Thread thread = new Thread(() -> {
                for (int i = 0; i < 3000; i++) {
                    String key = "k" + random.nextInt(50);
                    int what = random.nextInt(4);
                    if (what == 0) shared.remove(key);
                    else if (what == 1) shared.get(key);
                    else shared.put(key, "v");
                }
            });
            threads.add(thread);
            thread.start();
        }
        for (Thread thread : threads) thread.join();
        check("[threads] after 4 threads, held equals size",
                busy.size() == shared.size(), true);
    }
}
