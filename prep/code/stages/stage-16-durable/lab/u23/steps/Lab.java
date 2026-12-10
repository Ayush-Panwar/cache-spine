package lab.u23.steps;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Base64;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.stream.Stream;
import java.util.zip.CRC32;
import models.Write;

/**
 * What every run of this lab needs: a line printer that folds, a directory that is
 * removed at the end, and hands on the log file, to read it and to tear it the way a
 * dying process would.
 */
public final class Lab {
    private static final int WIDTH = 92;
    private static final List<Kv> OPENED = new ArrayList<>();
    private static final List<Path> DIRS = new ArrayList<>();

    private Lab() {
    }

    /** One line of a recording, folded at 92 columns. A VERDICT line is never folded. */
    public static void line(String text) {
        int lead = 0;
        while (lead < text.length() && text.charAt(lead) == ' ') lead++;
        String indent = " ".repeat(lead + 4);
        while (text.length() > WIDTH && !text.startsWith("VERDICT")) {
            int cut = text.lastIndexOf(' ', WIDTH);
            if (cut <= indent.length()) cut = WIDTH;
            System.out.println(text.substring(0, cut));
            text = indent + text.substring(cut).trim();
        }
        System.out.println(text);
    }

    public static Path dir(String name) {
        try {
            Path dir = Files.createTempDirectory("cache-spine-u23-" + name);
            DIRS.add(dir);
            return dir;
        } catch (IOException e) {
            throw new IllegalStateException(e);
        }
    }

    public static Kv track(Kv opened) {
        OPENED.add(opened);
        return opened;
    }

    /** Close everything this run opened and remove its directories. */
    public static void done() {
        for (Kv kv : OPENED) kv.close();
        for (Path dir : DIRS) {
            try (Stream<Path> files = Files.walk(dir)) {
                files.sorted(Comparator.reverseOrder())
                        .forEach(path -> path.toFile().delete());
            } catch (IOException e) {
                throw new IllegalStateException(e);
            }
        }
    }

    /** The log a process would append to: "log", or the "log-N" with the highest N. */
    public static Path log(Path dir) {
        try (Stream<Path> files = Files.list(dir)) {
            return files.filter(p -> p.getFileName().toString().startsWith("log"))
                    .max(Comparator.comparingLong(Lab::number)).orElse(null);
        } catch (IOException e) {
            throw new IllegalStateException(e);
        }
    }

    private static long number(Path log) {
        String name = log.getFileName().toString();
        return name.length() > 4 ? Long.parseLong(name.substring(4)) : 0;
    }

    /** The lines of the log, as they are on disk. */
    public static List<String> records(Path dir) {
        try {
            Path log = log(dir);
            return log == null ? List.of()
                    : Files.readAllLines(log, StandardCharsets.UTF_8);
        } catch (IOException e) {
            throw new IllegalStateException(e);
        }
    }

    /** Print the log, one line of it per line, exactly as it is on disk. */
    public static void show(Path dir) {
        for (String record : records(dir)) line("    | " + record);
    }

    /** The files in the directory, each with the number of lines it holds. */
    public static String files(Path dir) {
        try (Stream<Path> files = Files.list(dir)) {
            List<String> names = new ArrayList<>();
            for (Path file : (Iterable<Path>) files.sorted()::iterator) {
                names.add(file.getFileName() + " (" + Files.readAllLines(file).size()
                        + " lines)");
            }
            return String.join(", ", names);
        } catch (IOException e) {
            throw new IllegalStateException(e);
        }
    }

    /** The number of bytes of the last record, its line break included. */
    public static int lastRecordLength(Path dir) {
        try {
            byte[] bytes = Files.readAllBytes(log(dir));
            return bytes.length - startOfLast(bytes);
        } catch (IOException e) {
            throw new IllegalStateException(e);
        }
    }

    private static int startOfLast(byte[] bytes) {
        int start = bytes.length - 1;
        while (start > 0 && bytes[start - 1] != '\n') start--;
        return Math.max(start, 0);
    }

    /**
     * The process died while it was writing the last record: only the first `keep`
     * bytes of that record reached the file.
     */
    public static void tear(Path dir, int keep) {
        try {
            Path log = log(dir);
            byte[] bytes = Files.readAllBytes(log);
            Files.write(log, Arrays.copyOf(bytes, startOfLast(bytes) + keep));
        } catch (IOException e) {
            throw new IllegalStateException(e);
        }
    }

    /** The process died before the last record reached the file at all. */
    public static void dropLastRecord(Path dir) {
        tear(dir, 0);
    }

    /** Write raw text onto the end of the log. */
    public static void append(Path dir, String text) {
        try {
            Files.writeString(log(dir), text, StandardCharsets.UTF_8,
                    StandardOpenOption.APPEND);
        } catch (IOException e) {
            throw new IllegalStateException(e);
        }
    }

    /** What a list of changes comes to when each is applied in order. */
    public static String fold(List<Map.Entry<String, Write<String>>> changes) {
        TreeMap<String, String> all = new TreeMap<>();
        for (Map.Entry<String, Write<String>> change : changes) {
            Write<String> write = change.getValue();
            if (write.isDelete()) {
                all.remove(change.getKey());
            } else {
                all.put(change.getKey(), show(write.value)
                        + (write.expiresAt == Write.NEVER ? ""
                        : " until tick " + write.expiresAt));
            }
        }
        return all.toString();
    }

    private static String show(String value) {
        return value.replace("\n", "\\n");
    }

    /**
     * One line of the stage's log or snapshot in words: "a=1", "t=short until tick 10",
     * "b gone", several changes joined by " + ". A line whose checksum does not match
     * reads "torn".
     */
    public static String words(String line) {
        int space = line.indexOf(' ');
        if (space < 0) return "torn: " + line;
        String payload = line.substring(space + 1);
        CRC32 crc = new CRC32();
        crc.update(payload.getBytes(StandardCharsets.UTF_8));
        if (!line.substring(0, space).equals(Long.toHexString(crc.getValue()))) {
            return "torn: " + line;
        }
        List<String> said = new ArrayList<>();
        for (String change : payload.split("\t")) {
            String[] part = change.split(" ");
            if (part[0].equals("D")) {
                said.add(unpack(part[1]) + " gone");
            } else {
                long until = Long.parseLong(part[3]);
                said.add(unpack(part[1]) + "=" + unpack(part[2])
                        + (until == Write.NEVER ? "" : " until tick " + until));
            }
        }
        return String.join(" + ", said);
    }

    private static String unpack(String packed) {
        if (packed.equals("-")) return "";
        return new String(Base64.getUrlDecoder().decode(packed),
                StandardCharsets.UTF_8);
    }
}
