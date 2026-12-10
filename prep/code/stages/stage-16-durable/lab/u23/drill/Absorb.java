import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.TreeMap;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.stream.Stream;
import repository.Codec;
import services.Cache;
import services.CacheBuilder;

/**
 * The checks of the fifteen-minute rep: a snapshot that does not block writers. They
 * use CacheBuilder.durable, Cache.put, Cache.save and a Codec of their own that can
 * hold the snapshot still while it is being written, or kill it.
 */
public class Absorb {
    private static final List<Cache<String, String>> OPENED = new ArrayList<>();
    private static final List<Path> DIRS = new ArrayList<>();
    private static int passed;
    private static String failed;

    /** A value codec that can stop, or throw, when it meets one chosen value. */
    private static final class Gate implements Codec<String> {
        volatile CountDownLatch entered;
        volatile CountDownLatch release;
        volatile boolean dies;

        public String encode(String value) {
            CountDownLatch in = entered;
            if (in != null && value.equals("slow")) {
                entered = null;
                in.countDown();
                try {
                    release.await(10, TimeUnit.SECONDS);
                } catch (InterruptedException e) {
                    Thread.currentThread().interrupt();
                }
            }
            if (dies && value.equals("slow")) {
                dies = false;
                throw new IllegalStateException("the snapshot dies here");
            }
            return value;
        }

        public String decode(String text) {
            return text;
        }
    }

    public static void main(String[] args) throws Exception {
        try {
            checks();
        } catch (Exception | Error thrown) {
            if (failed == null) failed = "a check threw " + thrown;
        } finally {
            for (Cache<String, String> cache : OPENED) {
                try {
                    cache.close();
                } catch (RuntimeException ignored) {
                    // already reported by its check
                }
            }
            for (Path dir : DIRS) {
                try (Stream<Path> files = Files.walk(dir)) {
                    files.sorted(Comparator.reverseOrder())
                            .forEach(path -> path.toFile().delete());
                }
            }
        }
        System.out.println(failed == null
                ? "VERDICT: PASS  " + passed + " checks"
                : "VERDICT: FAIL  after " + passed + " checks: " + failed);
    }

    private static void check(String name, boolean ok) {
        if (failed != null) return;
        if (ok) {
            passed++;
            System.out.println("  ok  " + name);
        } else {
            failed = name;
        }
    }

    private static Cache<String, String> open(Path dir, Codec<String> values) {
        Cache<String, String> cache = new CacheBuilder<String, String>()
                .durable(dir, Codec.STRING, values).build();
        OPENED.add(cache);
        return cache;
    }

    private static String contents(Cache<String, String> cache) {
        TreeMap<String, String> all = new TreeMap<>();
        for (String key : cache.keys()) all.put(key, cache.peek(key));
        return all.toString();
    }

    private static void checks() throws Exception {
        // 1, 2: SAVE as before
        Path dir = Files.createTempDirectory("cache-spine-absorb");
        DIRS.add(dir);
        Gate gate = new Gate();
        Cache<String, String> cache = open(dir, gate);
        cache.put("a", "1");
        cache.put("s", "slow");
        cache.put("z", "26");
        cache.save();
        check("save() still leaves a snapshot that rebuilds the store",
                contents(open(dir, Codec.STRING)).equals("{a=1, s=slow, z=26}"));
        cache.save();
        cache.put("b", "2");
        check("and a second save, then a write, then a restart",
                contents(open(dir, Codec.STRING)).equals("{a=1, b=2, s=slow, z=26}"));

        // 3 to 5: a writer does not wait for the snapshot
        gate.release = new CountDownLatch(1);
        CountDownLatch entered = new CountDownLatch(1);
        gate.entered = entered;
        Thread saver = new Thread(cache::save);
        saver.start();
        check("save() reaches the writing of the snapshot",
                entered.await(10, TimeUnit.SECONDS));
        Thread writer = new Thread(() -> cache.put("w", "during"));
        writer.start();
        writer.join(3000);
        boolean free = !writer.isAlive();
        gate.release.countDown();
        writer.join();
        saver.join();
        check("a put during the snapshot's writing does not wait for it", free);
        check("that put is in the store after a restart",
                "during".equals(open(dir, Codec.STRING).peek("w")));
        check("and so is everything the snapshot held",
                contents(open(dir, Codec.STRING))
                .equals("{a=1, b=2, s=slow, w=during, z=26}"));

        // 6, 7: a snapshot that dies half way loses nothing
        gate.dies = true;
        boolean died = false;
        try {
            cache.save();
        } catch (IllegalStateException dead) {
            died = true;
        }
        cache.put("y", "after");
        check("a snapshot that dies half way, and a write after it: a restart has "
                + "everything", died && contents(open(dir, Codec.STRING))
                .equals("{a=1, b=2, s=slow, w=during, y=after, z=26}"));
        cache.save();
        cache.put("x", "last");
        check("the next save works, and a write after it is there after a restart",
                contents(open(dir, Codec.STRING))
                .equals("{a=1, b=2, s=slow, w=during, x=last, y=after, z=26}"));
    }
}
