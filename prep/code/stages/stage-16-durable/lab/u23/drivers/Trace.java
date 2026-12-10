package lab.u23.drivers;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.TreeMap;
import java.util.stream.Stream;
import lab.u23.steps.Lab;
import models.ManualClock;
import repository.Codec;
import services.Cache;
import services.CacheBuilder;
import services.Session;

/**
 * Records thirteen operations on the stage's store for the page's stepper: after each,
 * what the running process holds in memory, and what the directory holds on disk.
 * Writes lab/u23/runs/trace.json, and prints a summary that ends in a VERDICT line.
 *
 *   java lab.u23.drivers.Trace lab/u23/runs/trace.json
 */
public class Trace {
    private static final ManualClock CLOCK = new ManualClock();
    private static final List<Cache<String, String>> OPENED = new ArrayList<>();
    private static final List<String> FRAMES = new ArrayList<>();
    private static Path dir;
    private static Cache<String, String> cache;
    private static Session<String, String> session;

    public static void main(String[] args) throws Exception {
        dir = Lab.dir("trace");
        start();
        frame("a process starts on an empty directory", "nothing to replay", "");

        session.set("a", "1");
        frame("SET a 1", "1 record", "a");
        session.set("b", "2");
        frame("SET b 2", "1 record", "b");
        session.set("t", "short", 10);
        frame("SET t short, for 10 ticks", "the record says until tick 10", "t");
        session.begin();
        session.set("a", "10");
        session.delete("b");
        session.set("c", "3");
        frame("BEGIN, SET a 10, DEL b, SET c 3", "waiting in the session's layer: "
                + "nothing in the store, nothing on disk", "");
        session.commit();
        frame("COMMIT", "three changes, 1 record", "a c");
        int afterCommit = Lab.records(dir).size();

        start();
        frame("the process dies; a new one starts", "the snapshot (none), then "
                + afterCommit + " records", "a c t");
        CLOCK.advance(10);
        start();
        frame("10 ticks pass; the process dies; a new one starts",
                "t's record is read and skipped: it is past tick 10", "");
        cache.save();
        frame("SAVE", "the live entries become the snapshot; a new, empty log", "");
        session.set("d", "4");
        frame("SET d 4", "1 record, in the new log", "d");

        session.set("e", "5");
        Lab.tear(dir, Lab.lastRecordLength(dir) / 2);
        cache = null;
        frame("SET e 5, and the process dies half way into the record",
                "no process is running; half a record is on disk", "");
        start();
        frame("a new process starts", "the torn half fails its checksum and is cut "
                + "off the file", "");
        String rebuilt = contents();
        session.set("f", "6");
        frame("SET f 6", "1 record, on a line of its own", "f");

        Files.createDirectories(Path.of(args[0]).getParent());
        Files.writeString(Path.of(args[0]), "{\n \"by\": \"lab/u23/drivers/Trace.java\","
                + "\n \"ends\": false,\n \"ordered\": false,"
                + "\n \"indexLabel\": \"on disk, in the store's directory\","
                + "\n \"legend\": \"Each box is an entry the running process holds in "
                + "memory. Under the boxes is what the directory holds: the snapshot "
                + "and the log, each record put into words.\","
                + "\n \"frames\": [\n  " + String.join(",\n  ", FRAMES) + "\n ]\n}\n",
                StandardCharsets.UTF_8);
        String live = contents();
        start();
        boolean same = contents().equals(live);
        System.out.println(FRAMES.size() + " frames recorded");
        System.out.println("after the commit the log held " + afterCommit + " records");
        System.out.println("rebuilt after the torn record: " + rebuilt);
        System.out.println("at the end: " + live + ", on disk " + Lab.files(dir));
        for (Cache<String, String> opened : OPENED) opened.close();
        Lab.done();
        System.out.println(FRAMES.size() == 13 && afterCommit == 4 && same
                && rebuilt.equals("{a=10, c=3, d=4}")
                ? "VERDICT: PASS  13 frames; 4 records after the commit; the torn "
                + "record cut; a last restart equal"
                : "VERDICT: FAIL  the recording is not the one the page describes");
    }

    private static void start() {
        cache = new CacheBuilder<String, String>().clock(CLOCK)
                .durable(dir, Codec.STRING, Codec.STRING).build();
        OPENED.add(cache);
        session = new Session<>(cache);
    }

    private static String contents() {
        TreeMap<String, String> all = new TreeMap<>();
        for (String key : cache.keys()) {
            String value = cache.peek(key);
            if (value != null) all.put(key, value);
        }
        return all.toString();
    }

    private static void frame(String op, String result, String fresh) throws Exception {
        List<String> boxes = new ArrayList<>();
        if (cache != null) {
            TreeMap<String, String> all = new TreeMap<>();
            for (String key : cache.keys()) {
                String value = cache.peek(key);
                if (value != null) all.put(key, value);
            }
            List<String> marked = List.of(fresh.split(" "));
            for (String key : all.keySet()) {
                Long until = cache.audit().deadlines.get(key);
                boxes.add("{\"key\": " + q(key) + ", \"value\": "
                        + q(all.get(key) + (until == null ? "" : " (until tick "
                        + until + ")")) + ", \"note\": "
                        + q(marked.contains(key) ? "just written or rebuilt" : "")
                        + "}");
            }
        }
        List<String> disk = new ArrayList<>();
        List<Path> files = new ArrayList<>();
        try (Stream<Path> listed = Files.list(dir)) {
            listed.sorted().forEach(files::add);
        }
        // the snapshot first, then the log that follows it
        files.sort((x, y) -> Boolean.compare(
                x.getFileName().toString().startsWith("log"),
                y.getFileName().toString().startsWith("log")));
        for (Path file : files) {
            String name = file.getFileName().toString();
            String text = Files.readString(file, StandardCharsets.UTF_8);
            if (text.isEmpty()) {
                disk.add(q(name + ": empty"));
                continue;
            }
            String[] lines = text.split("\n");
            boolean snapshot = name.equals("snapshot");
            for (int i = 0; i < lines.length; i++) {
                if (snapshot && i == 0) {
                    disk.add(q("snapshot: the log that follows it is log-" + lines[0]));
                } else if (i == lines.length - 1 && !text.endsWith("\n")) {
                    disk.add(q(name + ", half a record: " + lines[i]));
                } else {
                    disk.add(q(name + (snapshot ? ", entry " : ", record ")
                            + (snapshot ? i : i + 1) + ": " + Lab.words(lines[i])));
                }
            }
        }
        if (disk.isEmpty()) disk.add(q("the directory is empty"));
        FRAMES.add("{\"op\": " + q(op) + ", \"result\": " + q(result) + ", \"list\": ["
                + String.join(", ", boxes) + "], \"index\": ["
                + String.join(", ", disk) + "]}");
    }

    private static String q(String text) {
        return "\"" + text.replace("\\", "\\\\").replace("\"", "\\\"") + "\"";
    }
}
