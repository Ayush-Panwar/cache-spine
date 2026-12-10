package repository;

import java.io.BufferedWriter;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.channels.FileChannel;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.nio.file.StandardOpenOption;
import java.util.ArrayList;
import java.util.Base64;
import java.util.List;
import java.util.Map;
import java.util.zip.CRC32;
import models.Write;

/**
 * The cache's memory on disk: a snapshot, and a log of every change since it.
 *
 * A record is one line: a checksum, then one or more changes. A whole transaction
 * is one record,
 * so after a crash it is there or it is not. A line whose checksum does not match
 * is a torn write:
 * replay stops there and cuts the file back to the last whole record. A change is
 * an absolute
 * statement ("k is v until tick t", "k is gone"), so replaying a record twice
 * changes nothing.
 *
 * Not thread-safe: the cache calls it only while holding its lock, which is also
 * what makes the
 * order of records the order of commits.
 */
public final class Journal<K, V> implements AutoCloseable {
    private final Path dir;
    private final Codec<K> keys;
    private final Codec<V> values;
    // the snapshot and the log that follows it share a number
    private long generation;
    private BufferedWriter out;
    private StringBuilder record;       // an open record, between begin() and end()

    public Journal(Path dir, Codec<K> keys, Codec<V> values) {
        this.dir = dir;
        this.keys = keys;
        this.values = values;
    }

    /** One record for everything written until end(). */
    public void begin() {
        record = new StringBuilder();
    }

    public void set(K key, V value, long expiresAt) {
        add("S " + pack(keys.encode(key)) + " " + pack(values.encode(value)) + " "
                + expiresAt);
    }

    public void delete(K key) {
        add("D " + pack(keys.encode(key)));
    }

    public void end() {
        String whole = record.toString();
        record = null;
        if (!whole.isEmpty()) append(whole);
    }

    private void add(String change) {
        if (record == null) {
            append(change);
        } else {
            if (record.length() > 0) record.append('\t');
            record.append(change);
        }
    }

    private void append(String payload) {
        try {
            out.write(line(payload));
            out.flush();
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    /**
     * Read the snapshot, then every whole record after it, oldest first, and open
     * the log for more.
     * Called once, before the first write.
     */
    public List<Map.Entry<K, Write<V>>> replay() {
        try {
            Files.createDirectories(dir);
            List<Map.Entry<K, Write<V>>> changes = new ArrayList<>();
            Path snapshot = dir.resolve("snapshot");
            if (Files.exists(snapshot)) {
                List<String> lines = Files.readAllLines(snapshot,
                        StandardCharsets.UTF_8);
                generation = Long.parseLong(lines.get(0));
                for (String line : lines.subList(1, lines.size())) {
                    String payload = checked(line);
                    if (payload == null) {
                        throw new IllegalStateException("the snapshot is damaged");
                    }
                    parse(payload, changes);
                }
            }
            Path log = log(generation);
            // a crash between rotate() and the rename leaves the old snapshot with
            // two logs: read every log from the snapshot's number upwards
            for (;; log = log(++generation)) {
            if (Files.exists(log)) {
                byte[] bytes = Files.readAllBytes(log);
                int good = 0;
                int start = 0;
                for (int i = 0; i < bytes.length; i++) {
                    if (bytes[i] != '\n') continue;
                    String payload = checked(new String(bytes, start, i - start,
                            StandardCharsets.UTF_8));
                    if (payload == null) break;
                    parse(payload, changes);
                    start = i + 1;
                    good = start;
                }
                if (good < bytes.length) {
                    try (FileChannel channel = FileChannel.open(log,
                            StandardOpenOption.WRITE)) {
                        channel.truncate(good);
                    }
                }
            }
            if (!Files.exists(log(generation + 1))) break;
            }
            out = Files.newBufferedWriter(log, StandardCharsets.UTF_8,
                    StandardOpenOption.CREATE, StandardOpenOption.APPEND);
            return changes;
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    /**
     * Start the next log, and say its number. Called under the cache's lock, with the
     * copy of the live entries taken under the same hold: every write before it is in
     * the copy, every write after it is in the new log.
     */
    public long rotate() {
        try {
            out.close();
            generation++;
            out = Files.newBufferedWriter(log(generation), StandardCharsets.UTF_8,
                    StandardOpenOption.CREATE, StandardOpenOption.APPEND);
            return generation;
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    /**
     * Write the copy as the snapshot that log number upTo follows. Called OUTSIDE the
     * cache's lock: it touches no field a writer touches.
     */
    public void snapshot(List<Map.Entry<K, Write<V>>> live, long upTo) {
        try {
            Path fresh = dir.resolve("snapshot.tmp");
            try (BufferedWriter w = Files.newBufferedWriter(fresh,
                    StandardCharsets.UTF_8)) {
                w.write(upTo + "\n");
                for (Map.Entry<K, Write<V>> e : live) {
                    Write<V> write = e.getValue();
                    w.write(line("S " + pack(keys.encode(e.getKey())) + " "
                            + pack(values.encode(write.value)) + " "
                            + write.expiresAt));
                }
            }
            Files.move(fresh, dir.resolve("snapshot"),
                    StandardCopyOption.REPLACE_EXISTING,
                    StandardCopyOption.ATOMIC_MOVE);
            for (long old = upTo - 1; old >= 0 && Files.exists(log(old)); old--) {
                Files.delete(log(old));
            }
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    @Override
    public void close() {
        try {
            if (out != null) out.close();
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    public Path log() {
        return log(generation);
    }

    private Path log(long generation) {
        return dir.resolve("log-" + generation);
    }

    private void parse(String payload, List<Map.Entry<K, Write<V>>> changes) {
        for (String change : payload.split("\t")) {
            String[] part = change.split(" ");
            K key = keys.decode(unpack(part[1]));
            if (part[0].equals("D")) {
                changes.add(Map.entry(key, Write.delete()));
            } else {
                changes.add(Map.entry(key,
                        new Write<>(values.decode(unpack(part[2])),
                        Long.parseLong(part[3]))));
            }
        }
    }

    private static String line(String payload) {
        return Long.toHexString(checksum(payload)) + " " + payload + "\n";
    }

    /** The payload of a line whose checksum matches, or null. */
    private static String checked(String line) {
        int space = line.indexOf(' ');
        if (space < 0) return null;
        String payload = line.substring(space + 1);
        return line.substring(0, space).equals(Long.toHexString(checksum(payload)))
                ? payload : null;
    }

    private static long checksum(String payload) {
        CRC32 crc = new CRC32();
        crc.update(payload.getBytes(StandardCharsets.UTF_8));
        return crc.getValue();
    }

    private static String pack(String text) {
        if (text.isEmpty()) return "-";
        return Base64.getUrlEncoder().withoutPadding()
                .encodeToString(text.getBytes(StandardCharsets.UTF_8));
    }

    private static String unpack(String packed) {
        if (packed.equals("-")) return "";
        return new String(Base64.getUrlDecoder().decode(packed),
                StandardCharsets.UTF_8);
    }
}
