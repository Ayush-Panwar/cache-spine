import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.stream.Stream;
import repository.Codec;
import repository.Store;
import services.Cache;
import services.CacheBuilder;

/**
 * The weak points of the finished cache, each one made to show itself.
 *
 * Nothing here is a bug to fix. Each is a price the design chose to pay, and a
 * defence names it before the interviewer does. Every block prints what it saw and
 * one line that starts "owned:"; the last line is the verdict.
 *
 * Compiled against prep/code/stages/stage-16-durable by prep/drills/u14/run-all.sh,
 * which sends this output to runs/owned.txt.
 */
public class Owned {
    private static final int CAPACITY = 10;
    private static final int STORE_MS = 2;
    private static final int WAIT_MS = 300;
    private static int shown;
    private static int expected;

    public static void main(String[] args) throws Exception {
        refusedUpdate();
        clockSweep();
        serialWriteThrough();
        journalUnderTheLock();
        System.out.println();
        System.out.println(shown == expected
                ? "VERDICT: PASS  " + shown + " of " + expected
                        + " weak points showed themselves as the design says"
                : "VERDICT: FAIL  " + shown + " of " + expected
                        + " weak points showed themselves");
    }

    private static void owned(boolean seen, String line) {
        expected++;
        if (seen) shown++;
        System.out.println("  owned: " + (seen ? "" : "NOT SEEN: ") + line);
        System.out.println();
    }

    // ---- 1. a refused update leaves the old value, and the caller is not told ----

    private static void refusedUpdate() {
        System.out.println("1. A refused update");
        Cache<String, String> cache = new CacheBuilder<String, String>()
                .capacity(CAPACITY).weigher((key, value) -> value.length()).build();
        int capacity = CAPACITY;
        String small = "small";
        String large = "much-too-large";
        cache.put("a", small);
        System.out.println("  put(a, \"" + small + "\")            weight "
                + small.length() + " of " + capacity + "; get(a) = " + cache.get("a"));
        cache.put("a", large);
        String after = cache.get("a");
        long rejected = cache.stats().rejected;
        System.out.println("  put(a, \"" + large + "\")   weight " + large.length()
                + " of " + capacity + "; put returned nothing");
        System.out.println("  get(a) = " + after + "   stats().rejected = " + rejected);
        owned("small".equals(after) && rejected == 1,
                "the caller wrote a new value and reads the old one; only a counter"
                + " says so");
    }

    // ---- 2. CLOCK: looking at the order spends second chances ----

    private static List<String> clockRun(boolean look) {
        Cache<String, String> cache = new CacheBuilder<String, String>()
                .capacity(3).policy("CLOCK").build();
        cache.put("a", "1");
        cache.put("b", "2");
        cache.put("c", "3");
        cache.get("c");
        if (look) cache.keys();
        cache.put("d", "4");
        cache.put("e", "5");
        cache.put("f", "6");
        List<String> held = new ArrayList<>(cache.keys());
        held.sort(Comparator.naturalOrder());
        return held;
    }

    private static void clockSweep() {
        System.out.println("2. CLOCK's sweep");
        System.out.println("  capacity 3: put a, b, c; get(c); then put d, e, f");
        List<String> plain = clockRun(false);
        List<String> looked = clockRun(true);
        System.out.println("  nobody looks at the order:        left holding " + plain);
        System.out.println("  keys() called once after get(c):  left holding " + looked);
        owned(plain.contains("c") && !looked.contains("c"),
                "a call that only lists the keys spent c's second chance; c was evicted");
    }

    // ---- 3. write-through is serial ----

    private static final class CountingStore implements Store<String, String> {
        final AtomicInteger inFlight = new AtomicInteger();
        final AtomicInteger most = new AtomicInteger();
        final AtomicInteger calls = new AtomicInteger();

        public String read(String key) {
            return null;
        }

        public void write(String key, String value) throws Exception {
            int now = inFlight.incrementAndGet();
            most.accumulateAndGet(now, Math::max);
            calls.incrementAndGet();
            Thread.sleep(STORE_MS);
            inFlight.decrementAndGet();
        }

        public void delete(String key) {
        }
    }

    private static void serialWriteThrough() throws Exception {
        System.out.println("3. Serial write-through");
        CountingStore store = new CountingStore();
        Cache<String, String> cache = new CacheBuilder<String, String>()
                .store(store).build();
        int threads = 4;
        int each = 10;
        CountDownLatch go = new CountDownLatch(1);
        List<Thread> writers = new ArrayList<>();
        for (int t = 0; t < threads; t++) {
            int id = t;
            Thread writer = new Thread(() -> {
                try {
                    go.await();
                } catch (InterruptedException stop) {
                    return;
                }
                for (int i = 0; i < each; i++) cache.put("k" + id + "-" + i, "v");
            });
            writers.add(writer);
            writer.start();
        }
        go.countDown();
        for (Thread writer : writers) writer.join();
        System.out.println("  " + threads + " threads, " + each + " puts each, distinct"
                + " keys, a store that takes " + STORE_MS + " ms");
        System.out.println("  store calls: " + store.calls.get()
                + "   most store calls in flight at once: " + store.most.get());
        owned(store.calls.get() == threads * each && store.most.get() == 1,
                "several writers, one store call at a time: write-through is serial");
    }

    // ---- 4. the journal is written under the lock; the store is not ----

    /** Starts a reader of the same cache and waits a while for it to come back. */
    private static final class Probe {
        Cache<String, String> cache;
        Thread reader;
        boolean cameBack;

        void run() {
            CountDownLatch done = new CountDownLatch(1);
            reader = new Thread(() -> {
                cache.size();
                done.countDown();
            });
            reader.start();
            try {
                cameBack = done.await(WAIT_MS, TimeUnit.MILLISECONDS);
            } catch (InterruptedException stop) {
                cameBack = false;
            }
        }
    }

    private static void journalUnderTheLock() throws Exception {
        System.out.println("4. The journal under the lock");
        Probe inCodec = new Probe();
        Codec<String> probing = new Codec<>() {
            public String encode(String value) {
                if ("probe".equals(value)) inCodec.run();
                return value;
            }

            public String decode(String text) {
                return text;
            }
        };
        Path dir = Files.createTempDirectory("cache-spine-owned");
        try {
            Cache<String, String> durable = new CacheBuilder<String, String>()
                    .durable(dir, Codec.STRING, probing).build();
            inCodec.cache = durable;
            durable.put("k", "probe");
            inCodec.reader.join();
            durable.close();
        } finally {
            try (Stream<Path> files = Files.walk(dir)) {
                files.sorted(Comparator.reverseOrder()).forEach(p -> p.toFile().delete());
            }
        }
        System.out.println("  while the log record of a put is being encoded, another"
                + " thread calls size():");
        System.out.println("    it came back within " + WAIT_MS + " ms: " + inCodec.cameBack
                + "   (it came back once the put returned)");

        Probe inStore = new Probe();
        Store<String, String> slow = new Store<>() {
            public String read(String key) {
                return null;
            }

            public void write(String key, String value) {
                if ("probe".equals(value)) inStore.run();
            }

            public void delete(String key) {
            }
        };
        Cache<String, String> stored = new CacheBuilder<String, String>()
                .store(slow).build();
        inStore.cache = stored;
        stored.put("k", "probe");
        inStore.reader.join();
        System.out.println("  while the store's write of a put is running, another"
                + " thread calls size():");
        System.out.println("    it came back within " + WAIT_MS + " ms: " + inStore.cameBack);
        owned(!inCodec.cameBack && inStore.cameBack,
                "a slow disk holds every reader; a slow store holds none");
    }
}
