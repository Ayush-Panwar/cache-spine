package lab.u23.steps.s2;

import java.io.BufferedWriter;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import models.Write;
import repository.Codec;

/**
 * Step 2: a file of changes. One line per change, appended when the change is made,
 * read back from the top when the process starts again.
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
        append("S " + keys.encode(key) + " " + values.encode(value) + " "
                + expiresAt);
    }

    public void delete(K key) {
        append("D " + keys.encode(key));
    }

    private void append(String payload) {
        try {
            out.write(payload + "\n");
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
                for (String line : Files.readAllLines(log,
                        StandardCharsets.UTF_8)) {
                    parse(line, changes);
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
        K key = keys.decode(part[1]);
        if (part[0].equals("D")) {
            changes.add(Map.entry(key, Write.delete()));
        } else {
            changes.add(Map.entry(key,
                    new Write<>(values.decode(part[2]),
                    Long.parseLong(part[3]))));
        }
    }
}
