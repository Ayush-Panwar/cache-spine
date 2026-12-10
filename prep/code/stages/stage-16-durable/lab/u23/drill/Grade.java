import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.TreeMap;
import java.util.stream.Stream;
import models.ManualClock;
import repository.Codec;
import services.Cache;
import services.CacheBuilder;
import services.CommandLoop;
import services.Session;

/**
 * The checks of the rebuild of stage sixteen. They use CacheBuilder.durable, Session,
 * Cache.save, Cache.close, CommandLoop and Codec.STRING, and they read and damage the
 * files in the store's directory the way a dying process would. They never look at
 * how the journal is written inside.
 */
public class Grade {
    private static final ManualClock CLOCK = new ManualClock();
    private static final List<Cache<String, String>> OPENED = new ArrayList<>();
    private static final List<Path> DIRS = new ArrayList<>();
    private static int passed;
    private static String failed;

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
                    // a store that cannot close is already reported by its check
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

    private static Path dir() throws Exception {
        Path dir = Files.createTempDirectory("cache-spine-grade");
        DIRS.add(dir);
        return dir;
    }

    private static Cache<String, String> open(Path dir) {
        Cache<String, String> cache = new CacheBuilder<String, String>()
                .clock(CLOCK).durable(dir, Codec.STRING, Codec.STRING).build();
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

    private static Path log(Path dir) throws Exception {
        try (Stream<Path> files = Files.list(dir)) {
            return files.filter(p -> p.getFileName().toString().startsWith("log-"))
                    .max(Comparator.comparingLong(p -> Long.parseLong(
                    p.getFileName().toString().substring(4)))).get();
        }
    }

    private static int records(Path dir) throws Exception {
        return Files.readAllLines(log(dir)).size();
    }

    /** Only the first `keep` bytes of the last record reached the file. */
    private static void tear(Path dir, int keep) throws Exception {
        byte[] bytes = Files.readAllBytes(log(dir));
        int start = bytes.length - 1;
        while (start > 0 && bytes[start - 1] != '\n') start--;
        Files.write(log(dir), Arrays.copyOf(bytes, start + keep));
    }

    private static void checks() throws Exception {
        // 1 to 4: a change is on disk when the call returns
        Path dir = dir();
        Cache<String, String> cache = open(dir);
        Session<String, String> s = new Session<>(cache);
        s.set("a", "1");
        s.set("b", "2");
        s.set("g", "two words");
        s.set("e", "");
        s.set("n", "line one\nline two");
        s.delete("b");
        String live = contents(cache);
        check("six changes are six records, one line each", records(dir) == 6);
        check("a new process on the same directory rebuilds the same store",
                contents(open(dir)).equals(live));
        check("a value with a space, an empty value and a line break come back",
                "two words".equals(open(dir).peek("g")) && "".equals(open(dir).peek("e"))
                && "line one\nline two".equals(open(dir).peek("n")));
        check("a deleted key stays deleted", open(dir).peek("b") == null);

        // 5 to 7: a deadline is an absolute tick
        dir = dir();
        cache = open(dir);
        new Session<>(cache).set("t", "short", 10);
        new Session<>(cache).set("a", "1");
        CLOCK.advance(4);
        Cache<String, String> later = open(dir);
        CLOCK.advance(5);
        check("set for 10 ticks, restarted after 4: still there 9 ticks after the set",
                "short".equals(later.peek("t")));
        CLOCK.advance(1);
        check("and gone 10 ticks after the set", later.peek("t") == null);
        check("a process started after the deadline does not bring the entry back",
                contents(open(dir)).equals("{a=1}"));

        // 8 to 12: a transaction is one record, or none
        dir = dir();
        cache = open(dir);
        s = new Session<>(cache);
        s.set("a", "1");
        s.set("b", "2");
        String before = contents(cache);
        s.begin();
        s.set("a", "10");
        s.delete("b");
        s.set("c", "3");
        check("an open transaction has written nothing", records(dir) == 2);
        s.commit();
        check("COMMIT of three changes is one record", records(dir) == 3);
        String after = contents(cache);
        s.begin();
        s.set("a", "99");
        s.rollback();
        check("ROLLBACK writes no record", records(dir) == 3);
        check("the committed transaction is rebuilt whole",
                contents(open(dir)).equals(after));
        int length = Files.readAllBytes(log(dir)).length;
        tear(dir, 20);
        check("a transaction torn in the middle of its record is rebuilt as none "
                + "of it", contents(open(dir)).equals(before)
                && Files.readAllBytes(log(dir)).length < length);

        // 13 to 15: a torn last record is cut off, and the log goes on
        dir = dir();
        cache = open(dir);
        new Session<>(cache).set("a", "1");
        Files.writeString(log(dir), "9f3a S ZQ half-a-rec", StandardCharsets.UTF_8,
                StandardOpenOption.APPEND);
        Cache<String, String> second = open(dir);
        check("half a record at the end of the log does not stop the start",
                contents(second).equals("{a=1}"));
        new Session<>(second).set("f", "6");
        check("a write made after the torn record survives the next start",
                contents(open(dir)).equals("{a=1, f=6}"));
        byte[] whole = Files.readAllBytes(log(dir));
        Files.write(log(dir), whole, StandardOpenOption.APPEND);
        check("every record replayed a second time gives the same store",
                contents(open(dir)).equals("{a=1, f=6}"));

        // 16 to 20: SAVE
        dir = dir();
        cache = open(dir);
        s = new Session<>(cache);
        for (int i = 0; i < 30; i++) s.set("k" + i % 3, "v" + i);
        live = contents(cache);
        cache.save();
        check("after save() there is a file named snapshot and the log is empty",
                Files.exists(dir.resolve("snapshot")) && records(dir) == 0);
        check("no file named snapshot.tmp is left behind",
                !Files.exists(dir.resolve("snapshot.tmp")));
        check("a new process rebuilds the store from the snapshot",
                contents(open(dir)).equals(live));
        s.set("k0", "after");
        s.delete("k1");
        check("and from the snapshot plus the records after it",
                contents(open(dir)).equals("{k0=after, k2=v29}"));
        check("SAVE on the command line answers OK",
                "OK".equals(new CommandLoop(open(dir)).run("SAVE")));

        // 21, 22: undo
        dir = dir();
        cache = open(dir);
        s = new Session<>(cache);
        s.set("f", "6");
        s.set("f", "changed");
        s.undo();
        Cache<String, String> undone = open(dir);
        check("an undo is logged: the rebuilt store has the undone value",
                "6".equals(undone.peek("f")) && records(dir) == 3);
        check("the undo history is not kept across a restart",
                !new Session<>(undone).undo());

        // 23, 24: the neutral default
        Cache<String, String> plain = new CacheBuilder<String, String>().build();
        OPENED.add(plain);
        boolean refused = false;
        try {
            plain.save();
        } catch (IllegalStateException expected) {
            refused = true;
        }
        check("save() on a cache built without a directory throws "
                + "IllegalStateException", refused);
        plain.put("a", "1");
        check("and such a cache works as before", "1".equals(plain.get("a")));
    }
}
