package lab.u23.steps.s6;

import java.io.BufferedWriter;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.channels.FileChannel;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.util.ArrayList;
import java.util.Base64;
import java.util.List;
import java.util.Map;
import java.util.zip.CRC32;
import models.Write;
import repository.Codec;

/**
 * Step 6: replay stops at a torn line AND cuts the file back to the last whole
 * record, so that the next record starts on a line of its own.
 */
public final class Journal<K, V> implements AutoCloseable {
    private final Path dir;
    private final Codec<K> keys;
    private final Codec<V> values;
    private BufferedWriter out;

    public Journal(Path dir, Codec<K> keys, Codec<V> values) {
        this.dir = dir;
        this.keys = keys;
        this.values = values;
    }

    public void set(K key, V value, long expiresAt) {
        append("S " + pack(keys.encode(key)) + " "
                + pack(values.encode(value)) + " " + expiresAt);
    }

    public void delete(K key) {
        append("D " + pack(keys.encode(key)));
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
     * Read every change, oldest first, and open the log for more.
     * Called once, before the first write.
     */
    public List<Map.Entry<K, Write<V>>> replay() {
        try {
            Files.createDirectories(dir);
            List<Map.Entry<K, Write<V>>> changes = new ArrayList<>();
            Path log = dir.resolve("log");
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
            out = Files.newBufferedWriter(log, StandardCharsets.UTF_8,
                    StandardOpenOption.CREATE, StandardOpenOption.APPEND);
            return changes;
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

    private void parse(String payload, List<Map.Entry<K, Write<V>>> changes) {
        String[] part = payload.split(" ");
        K key = keys.decode(unpack(part[1]));
        if (part[0].equals("D")) {
            changes.add(Map.entry(key, Write.delete()));
        } else {
            changes.add(Map.entry(key,
                    new Write<>(values.decode(unpack(part[2])),
                    Long.parseLong(part[3]))));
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
