//@file 16
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.TreeMap;
import java.util.stream.Stream;
import models.ManualClock;
import repository.Codec;
import services.Cache;
import services.CacheBuilder;
import services.Session;

/**
 * Surviving a restart: a log record for every change, a snapshot, replay, a torn
 * last record.
 */
public class DurableMain {
    private static final ManualClock CLOCK = new ManualClock();
    private static final List<Cache<String, String>> OPENED = new ArrayList<>();

    public static void main(String[] args) throws Exception {
        Path dir = Files.createTempDirectory("cache-spine-durable");
        try {
            run(dir);
        } finally {
            for (Cache<String, String> cache : OPENED) cache.close();
            try (Stream<Path> files = Files.walk(dir)) {
                files.sorted(Comparator.reverseOrder())
                        .forEach(path -> path.toFile().delete());
            }
        }
    }

    private static Cache<String, String> open(Path dir) {
        Cache<String, String> cache = new CacheBuilder<String, String>()
                .clock(CLOCK).durable(dir, Codec.STRING, Codec.STRING).build();
        OPENED.add(cache);
        return cache;
    }

    private static void run(Path dir) throws Exception {
        System.out.println("every change is in the log before the call returns");
        Cache<String, String> first = open(dir);
        Session<String, String> s = new Session<>(first);
        s.set("a", "1");
        s.set("b", "2");
        s.set("t", "short", 10);
        s.begin();
        s.set("a", "10");
        s.delete("b");
        s.set("c", "3");
        s.commit();
        System.out.println("  3 sets, then a transaction of 3 changes: "
                + lines(dir) + " records in the log (a transaction is one record)");
        System.out.println("  live:    " + contents(first));

        System.out.println("the process dies here (nothing is closed), and a new "
                + "one starts on the same directory");
        Cache<String, String> second = open(dir);
        System.out.println("  rebuilt: " + contents(second));

        System.out.println("an entry whose deadline passed while the process was "
                + "down is not brought back");
        CLOCK.advance(10);
        Cache<String, String> third = open(dir);
        System.out.println("  rebuilt at tick 10: " + contents(third));

        System.out.println("SAVE: a snapshot, and a new empty log");
        third.save();
        System.out.println("  after SAVE: " + lines(dir)
                + " records in the log, the snapshot has "
                + (Files.readAllLines(dir.resolve("snapshot")).size() - 1)
                + " entries");
        new Session<>(third).set("d", "4");
        Cache<String, String> fourth = open(dir);
        System.out.println("  one more set, restart: " + contents(fourth)
                + "   snapshot, then the log after it");

        System.out.println("the last record is torn: the process died in the "
                + "middle of writing it");
        new Session<>(fourth).set("e", "5");
        Files.writeString(logOf(dir), "9f3a S ZQ half-a-rec",
                StandardCharsets.UTF_8, StandardOpenOption.APPEND);
        Cache<String, String> fifth = open(dir);
        System.out.println("  restart: " + contents(fifth)
                + "   every whole record is there; the torn one is cut off");
        new Session<>(fifth).set("f", "6");
        System.out.println("  and the log goes on after the cut: "
                + contents(open(dir)));

        System.out.println("replaying the same log twice gives the same store");
        System.out.println("  " + contents(open(dir)).equals(contents(open(dir))));

        System.out.println("undo is a change like any other: it is logged; the "
                + "piles themselves are not kept");
        Cache<String, String> sixth = open(dir);
        Session<String, String> u = new Session<>(sixth);
        u.set("f", "changed");
        u.undo();
        Cache<String, String> seventh = open(dir);
        System.out.println("  set f, undo, restart: f = " + seventh.get("f")
                + ", and a new session has nothing to undo: "
                + new Session<>(seventh).undo());

        System.out.println("no directory given: nothing is logged, and SAVE says "
                + "so");
        try {
            new CacheBuilder<String, String>().build().save();
        } catch (IllegalStateException refused) {
            System.out.println("  " + refused.getMessage());
        }
    }

    private static Path logOf(Path dir) throws Exception {
        try (Stream<Path> files = Files.list(dir)) {
            return files.filter(p -> p.getFileName().toString().startsWith("log-"))
                    .max(Comparator.naturalOrder()).get();
        }
    }

    private static long lines(Path dir) throws Exception {
        return Files.readAllLines(logOf(dir)).size();
    }

    private static String contents(Cache<String, String> cache) {
        TreeMap<String, String> all = new TreeMap<>();
        for (String key : cache.keys()) all.put(key, cache.peek(key));
        return all.toString();
    }
}
