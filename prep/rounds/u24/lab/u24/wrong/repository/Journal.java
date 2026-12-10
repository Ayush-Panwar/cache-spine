package repository;

import java.io.FileOutputStream;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.AbstractMap.SimpleEntry;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.zip.CRC32;
import models.Write;

/**
 * The store on disk: a snapshot file and a log of what was committed after it.
 * THE WRONG VERSION. Every change is its own line of the log, "checksum change",
 * so a commit of three changes is three lines, and a process that dies between
 * them leaves part of it. A change is "S key value deadline" or "D key";
 * keys and values hold no spaces.
 */
public final class Journal implements AutoCloseable {
    private final Path log;
    private final Path snapshot;
    private FileOutputStream out;

    public Journal(Path dir) {
        try {
            Files.createDirectories(dir);
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
        this.log = dir.resolve("log");
        this.snapshot = dir.resolve("snapshot");
    }

    /**
     * Every change that was committed, oldest first: the snapshot, then the log.
     * A last line that is torn is cut off the file, and the log goes on after it.
     */
    public List<Map.Entry<String, Write>> replay() {
        List<Map.Entry<String, Write>> changes = new ArrayList<>();
        try {
            if (Files.exists(snapshot)) read(snapshot, changes);
            long whole = Files.exists(log) ? read(log, changes) : 0;
            out = new FileOutputStream(log.toFile(), true);
            out.getChannel().truncate(whole);
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
        return changes;
    }

    /** Reads whole lines until one fails its checksum. Returns the bytes kept. */
    private long read(Path file, List<Map.Entry<String, Write>> changes)
            throws IOException {
        byte[] bytes = Files.readAllBytes(file);
        int start = 0;
        for (int i = 0; i < bytes.length; i++) {
            if (bytes[i] != '\n') continue;
            String line =
                    new String(bytes, start, i - start, StandardCharsets.UTF_8);
            int space = line.indexOf(' ');
            if (space < 0) break;
            String payload = line.substring(space + 1);
            if (!line.substring(0, space).equals(checksum(payload))) break;
            parse(payload, changes);
            start = i + 1;
        }
        return start;
    }

    private static void parse(String payload, List<Map.Entry<String, Write>> into) {
        String[] t = payload.split(" ");
        for (int i = 0; i < t.length; ) {
            if (t[i].equals("S")) {
                Write set = new Write(t[i + 2], Long.parseLong(t[i + 3]));
                into.add(new SimpleEntry<>(t[i + 1], set));
                i += 4;
            } else {
                into.add(new SimpleEntry<>(t[i + 1], Write.delete()));
                i += 2;
            }
        }
    }

    /** WRONG: "appended on every mutation", read as one line for each change. */
    public void append(Map<String, Write> changes) {
        try {
            for (Map.Entry<String, Write> e : changes.entrySet()) {
                String one = line(Map.of(e.getKey(), e.getValue()));
                out.write(one.getBytes(StandardCharsets.UTF_8));
            }
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    /**
     * SAVE: write everything live to a new file, swap it in under the snapshot's
     * name in one step, then empty the log. A crash between the last two steps
     * replays the old log over the new snapshot, which changes nothing: every
     * change is an absolute statement.
     */
    public synchronized void snapshot(Map<String, Write> live) {
        Path fresh = snapshot.resolveSibling("snapshot.new");
        try {
            StringBuilder all = new StringBuilder();
            for (Map.Entry<String, Write> e : live.entrySet()) {
                all.append(line(Map.of(e.getKey(), e.getValue())));
            }
            Files.writeString(fresh, all, StandardCharsets.UTF_8);
            Files.move(fresh, snapshot, StandardCopyOption.REPLACE_EXISTING,
                    StandardCopyOption.ATOMIC_MOVE);
            out.getChannel().truncate(0);
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    private static String line(Map<String, Write> changes) {
        StringBuilder payload = new StringBuilder();
        for (Map.Entry<String, Write> e : changes.entrySet()) {
            if (payload.length() > 0) payload.append(' ');
            Write w = e.getValue();
            if (w.isDelete()) payload.append("D ").append(e.getKey());
            else payload.append("S ").append(e.getKey()).append(' ').append(w.value)
                    .append(' ').append(w.expiresAt);
        }
        return checksum(payload.toString()) + " " + payload + "\n";
    }

    private static String checksum(String payload) {
        CRC32 crc = new CRC32();
        crc.update(payload.getBytes(StandardCharsets.UTF_8));
        return Long.toHexString(crc.getValue());
    }

    @Override
    public void close() {
        try {
            if (out != null) out.close();
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }
}
