import java.io.BufferedReader;
import java.io.File;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.io.RandomAccessFile;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicLong;
import java.util.stream.Stream;
import services.CommandLoop;
import services.KeyValueStore;

/**
 * The oracle of the two-hour round: one block per requirement line of the brief.
 * It knows nothing of how the store is built. It calls only what was agreed:
 *
 *   new KeyValueStore(Path dir, LongSupplier seconds)   size()  purge()  close()
 *   new CommandLoop(KeyValueStore store)                String run(String line)
 *   java Main dir                                       lines on stdin, replies on stdout
 *
 * R1 to R12 make the verdict. X1 and X2 are the brief's stretch goals: they are
 * reported and are not part of the verdict.
 */
public class Grade {
    private static final AtomicLong CLOCK = new AtomicLong(50_000);
    private static final List<KeyValueStore> OPENED = new ArrayList<>();
    private static final List<Path> DIRS = new ArrayList<>();
    private static final List<String> failedLines = new ArrayList<>();
    private static int checks;
    private static String current;
    private static boolean currentOk;
    private static String firstWrong;

    private interface Body {
        String run() throws Exception;
    }

    public static void main(String[] args) throws Exception {
        line("R1 ", "SET, GET, DEL: the replies", Grade::r1, true);
        line("R2 ", "a key with seconds is gone at its deadline (lazy)", Grade::r2, true);
        line("R3 ", "expired keys leave memory with nobody reading (active)",
                Grade::r3, true);
        line("R4 ", "a transaction: own writes seen, others after COMMIT",
                Grade::r4, true);
        line("R5 ", "ROLLBACK, DEL and seconds inside a transaction", Grade::r5, true);
        line("R6 ", "two transactions, one key: the first COMMIT wins", Grade::r6, true);
        line("R7 ", "eight clients reading and writing at once", Grade::r7, true);
        line("R8 ", "eight clients committing to one key at once", Grade::r8, true);
        line("R9 ", "a restart brings back what was committed", Grade::r9, true);
        line("R10", "SAVE, then more writes, then a restart", Grade::r10, true);
        line("R11", "the process dies at any byte of a COMMIT", Grade::r11, true);
        line("R12", "the command line: java Main dir", Grade::r12, true);
        line("X1 ", "stretch: a transaction inside a transaction", Grade::s1, false);
        line("X2 ", "stretch: FIND value gives the keys that hold it", Grade::s2, false);
        cleanUp();
        System.out.println();
        if (failedLines.isEmpty()) {
            System.out.println("VERDICT: PASS  12 of 12 requirement lines hold ("
                    + checks + " checks); X1 and X2 are not counted");
        } else {
            System.out.println("VERDICT: FAIL  " + failedLines.size()
                    + " of 12 requirement lines do not hold: "
                    + String.join(", ", failedLines));
        }
    }

    // ------------------------------------------------------------ the lines

    private static String r1() throws Exception {
        CommandLoop c = loop(open(fresh()));
        say(c, "GET a", "(nil)");
        say(c, "SET a 1", "OK");
        say(c, "GET a", "1");
        say(c, "SET a 2", "OK");
        say(c, "GET a", "2");
        say(c, "DEL a", "1");
        say(c, "DEL a", "0");
        say(c, "GET a", "(nil)");
        err(c, "FLY a");
        err(c, "SET a");
        say(c, "set b 7", "OK");
        say(c, "GET b", "7");
        return "a miss is (nil); DEL says 1 or 0; a bad line is ERR, the loop goes on";
    }

    private static String r2() throws Exception {
        KeyValueStore store = open(fresh());
        CommandLoop c = loop(store);
        say(c, "SET t v 10", "OK");
        CLOCK.addAndGet(9);
        say(c, "GET t", "v");
        CLOCK.addAndGet(1);
        say(c, "GET t", "(nil)");
        say(c, "DEL t", "0");
        say(c, "SET u v 10", "OK");
        say(c, "SET u w", "OK");
        CLOCK.addAndGet(50);
        say(c, "GET u", "w");
        say(c, "SET p v 10", "OK");
        say(c, "SET p v 100", "OK");
        CLOCK.addAndGet(10);
        say(c, "GET p", "v");
        return "live at 9 seconds, gone at 10; a plain SET clears the deadline";
    }

    private static String r3() throws Exception {
        KeyValueStore store = open(fresh());
        CommandLoop c = loop(store);
        for (int i = 0; i < 300; i++) say(c, "SET dead" + i + " v 5", "OK");
        say(c, "SET stays v", "OK");
        say(c, "SET later v 5", "OK");
        say(c, "SET later v 500", "OK");
        expect("size before the deadline", store.size(), 302);
        expect("purge before the deadline removes", store.purge(), 0);
        CLOCK.addAndGet(5);
        expect("size after the deadline, nobody has read", store.size(), 302);
        expect("purge removes", store.purge(), 300);
        expect("size after the purge", store.size(), 2);
        say(c, "GET later", "v");
        say(c, "GET stays", "v");
        return "300 dead keys left on one purge(); a key set again for later stayed";
    }

    private static String r4() throws Exception {
        KeyValueStore store = open(fresh());
        CommandLoop a = loop(store);
        CommandLoop b = loop(store);
        say(a, "SET count 10", "OK");
        say(a, "BEGIN", "OK");
        say(a, "SET count 20", "OK");
        say(a, "GET count", "20");
        say(b, "GET count", "10");
        say(a, "COMMIT", "OK");
        say(b, "GET count", "20");
        err(a, "COMMIT");
        err(a, "ROLLBACK");
        return "the brief's own example, line for line; COMMIT with no BEGIN is ERR";
    }

    private static String r5() throws Exception {
        KeyValueStore store = open(fresh());
        CommandLoop a = loop(store);
        CommandLoop b = loop(store);
        say(a, "SET k 1", "OK");
        say(a, "BEGIN", "OK");
        say(a, "DEL k", "1");
        say(a, "GET k", "(nil)");
        say(b, "GET k", "1");
        say(a, "SET new 5", "OK");
        say(a, "ROLLBACK", "OK");
        say(a, "GET k", "1");
        say(b, "GET new", "(nil)");
        say(a, "BEGIN", "OK");
        say(a, "SET t v 10", "OK");
        CLOCK.addAndGet(6);
        say(a, "COMMIT", "OK");
        CLOCK.addAndGet(3);
        say(b, "GET t", "v");
        CLOCK.addAndGet(1);
        say(b, "GET t", "(nil)");
        return "a rolled-back DEL and SET left nothing; seconds count from the SET";
    }

    private static String r6() throws Exception {
        KeyValueStore store = open(fresh());
        CommandLoop a = loop(store);
        CommandLoop b = loop(store);
        say(a, "SET n 1", "OK");
        say(a, "BEGIN", "OK");
        say(a, "GET n", "1");
        say(b, "SET n 5", "OK");
        say(a, "SET n 2", "OK");
        say(a, "SET other 1", "OK");
        err(a, "COMMIT");
        say(b, "GET n", "5");
        say(b, "GET other", "(nil)");
        err(a, "COMMIT");
        say(a, "BEGIN", "OK");
        say(a, "SET n 6", "OK");
        say(a, "COMMIT", "OK");
        say(b, "GET n", "6");
        return "the second COMMIT got ERR, none of its writes landed, it was closed";
    }

    private static String r7() throws Exception {
        KeyValueStore store = open(fresh());
        int threads = 8;
        int rounds = 1500;
        AtomicInteger bad = new AtomicInteger();
        inThreads(threads, t -> {
            CommandLoop c = loop(store);
            for (int i = 0; i < rounds; i++) {
                String key = "t" + t + "k" + (i % 40);
                if (!c.run("SET " + key + " " + i).equals("OK")) bad.incrementAndGet();
                if (!c.run("GET " + key).equals("" + i)) bad.incrementAndGet();
                String other = c.run("GET t" + ((t + 1) % threads) + "k" + (i % 40));
                if (other.startsWith("ERR")) bad.incrementAndGet();
                if (i % 7 == 0 && !c.run("DEL " + key).equals("1")) bad.incrementAndGet();
            }
        });
        expect("replies that were wrong", bad.get(), 0);
        expect("keys held at the end", store.size(), 8 * 40 - leftDeleted(rounds) * 8);
        return (threads * rounds) + " rounds of SET, GET, GET, DEL: every reply"
                + " right, " + store.size() + " keys held";
    }

    /** Of the 40 keys of one thread, how many did its last pass delete. */
    private static int leftDeleted(int rounds) {
        int gone = 0;
        for (int slot = 0; slot < 40; slot++) {
            int last = -1;
            for (int i = slot; i < rounds; i += 40) last = i;
            if (last % 7 == 0) gone++;
        }
        return gone;
    }

    private static String r8() throws Exception {
        KeyValueStore store = open(fresh());
        say(loop(store), "SET n 0", "OK");
        int threads = 8;
        int each = 150;
        AtomicInteger refused = new AtomicInteger();
        AtomicInteger bad = new AtomicInteger();
        inThreads(threads, t -> {
            CommandLoop c = loop(store);
            for (int done = 0; done < each; ) {
                c.run("BEGIN");
                String seen = c.run("GET n");
                c.run("SET n " + (Integer.parseInt(seen) + 1));
                String reply = c.run("COMMIT");
                if (reply.equals("OK")) done++;
                else if (reply.startsWith("ERR")) refused.incrementAndGet();
                else bad.incrementAndGet();
            }
        });
        expect("replies that were neither OK nor ERR", bad.get(), 0);
        say(loop(store), "GET n", "" + (threads * each));
        return (threads * each) + " commits said OK and the counter is "
                + (threads * each) + "; a refused one was retried";
    }

    private static String r9() throws Exception {
        Path dir = fresh();
        CommandLoop c = loop(open(dir));
        say(c, "SET a 1", "OK");
        say(c, "SET b 2", "OK");
        say(c, "DEL b", "1");
        say(c, "SET t v 10", "OK");
        say(c, "SET u v 100", "OK");
        say(c, "BEGIN", "OK");
        say(c, "SET a 10", "OK");
        say(c, "SET c 3", "OK");
        say(c, "COMMIT", "OK");
        say(c, "BEGIN", "OK");
        say(c, "SET open 1", "OK");
        CLOCK.addAndGet(10);
        CommandLoop again = loop(open(dir));       // the first store is not closed
        say(again, "GET a", "10");
        say(again, "GET b", "(nil)");
        say(again, "GET c", "3");
        say(again, "GET t", "(nil)");
        say(again, "GET u", "v");
        say(again, "GET open", "(nil)");
        CLOCK.addAndGet(90);
        say(loop(open(dir)), "GET u", "(nil)");
        return "what was committed came back; an open transaction and a dead key"
                + " did not";
    }

    private static String r10() throws Exception {
        Path dir = fresh();
        KeyValueStore first = open(dir);
        CommandLoop c = loop(first);
        for (int i = 0; i < 50; i++) say(c, "SET k" + i + " " + i, "OK");
        say(c, "DEL k7", "1");
        say(c, "SAVE", "OK");
        say(c, "SET after 1", "OK");
        say(c, "DEL k8", "1");
        first.close();
        KeyValueStore second = open(dir);
        CommandLoop again = loop(second);
        say(again, "GET k0", "0");
        say(again, "GET k49", "49");
        say(again, "GET k7", "(nil)");
        say(again, "GET k8", "(nil)");
        say(again, "GET after", "1");
        expect("keys held after the restart", second.size(), 49);
        say(again, "SAVE", "OK");
        say(again, "SAVE", "OK");
        say(loop(open(dir)), "GET k49", "49");
        return "the snapshot and the writes after it both came back: 49 keys";
    }

    private static String r11() throws Exception {
        Path dir = fresh();
        KeyValueStore store = open(dir);
        CommandLoop c = loop(store);
        say(c, "SET a 1", "OK");
        say(c, "SET b 1", "OK");
        Map<String, Long> before = sizes(dir);
        say(c, "BEGIN", "OK");
        say(c, "SET a 2", "OK");
        say(c, "SET b 2", "OK");
        say(c, "SET c 2", "OK");
        say(c, "COMMIT", "OK");
        Map<String, Long> after = sizes(dir);
        int cuts = 0;
        int asBefore = 0;
        int asAfter = 0;
        for (Map.Entry<String, Long> file : after.entrySet()) {
            long from = before.getOrDefault(file.getKey(), 0L);
            for (long keep = from; keep <= file.getValue(); keep++) {
                if (from == file.getValue()) break;         // this file did not grow
                Path copy = fresh();
                for (String name : after.keySet()) {
                    Files.copy(dir.resolve(name), copy.resolve(name));
                }
                try (RandomAccessFile cut =
                        new RandomAccessFile(copy.resolve(file.getKey()).toFile(), "rw")) {
                    cut.setLength(keep);
                }
                CommandLoop back = loop(open(copy));
                String state = back.run("GET a") + " " + back.run("GET b") + " "
                        + back.run("GET c");
                cuts++;
                if (state.equals("1 1 (nil)")) asBefore++;
                else if (state.equals("2 2 2")) asAfter++;
                else wrong(file.getKey() + " cut at byte " + keep + " of "
                        + file.getValue() + " gave a, b, c = " + state
                        + ": part of a transaction");
            }
        }
        expect("files that grew during the COMMIT (0 means nothing reached the disk)",
                cuts > 0 ? 1 : 0, 1);
        return cuts + " cuts: " + asBefore + " came back as before the COMMIT, "
                + asAfter + " as after, none as part";
    }

    private static String r12() throws Exception {
        Path dir = fresh();
        List<String> first = cli(dir, "SET a 1", "GET a", "GET b", "DEL a", "SET c 3",
                "QUIT");
        expect("replies from java Main", String.join(" | ", first),
                "OK | 1 | (nil) | 1 | OK");
        List<String> second = cli(dir, "GET c", "GET a");
        expect("replies from a second java Main on the same directory",
                String.join(" | ", second), "3 | (nil)");
        return "two processes in turn: the second read what the first wrote";
    }

    private static String s1() throws Exception {
        KeyValueStore store = open(fresh());
        CommandLoop a = loop(store);
        CommandLoop b = loop(store);
        say(a, "BEGIN", "OK");
        say(a, "SET x outer", "OK");
        say(a, "BEGIN", "OK");
        say(a, "SET x inner", "OK");
        say(a, "GET x", "inner");
        say(a, "ROLLBACK", "OK");
        say(a, "GET x", "outer");
        say(a, "BEGIN", "OK");
        say(a, "SET y inner", "OK");
        say(a, "COMMIT", "OK");
        say(b, "GET y", "(nil)");
        say(a, "COMMIT", "OK");
        say(b, "GET y", "inner");
        say(b, "GET x", "outer");
        return "an inner ROLLBACK dropped only its own writes; an inner COMMIT"
                + " waited";
    }

    private static String s2() throws Exception {
        KeyValueStore store = open(fresh());
        CommandLoop a = loop(store);
        say(a, "SET k1 red", "OK");
        say(a, "SET k2 red", "OK");
        say(a, "SET k3 blue", "OK");
        say(a, "FIND red", "k1 k2");
        say(a, "SET k1 blue", "OK");
        say(a, "FIND red", "k2");
        say(a, "FIND blue", "k1 k3");
        say(a, "BEGIN", "OK");
        say(a, "SET k2 blue", "OK");
        say(loop(store), "FIND red", "k2");
        say(a, "COMMIT", "OK");
        say(a, "FIND red", "(nil)");
        say(a, "SET t red 5", "OK");
        CLOCK.addAndGet(5);
        say(a, "FIND red", "(nil)");
        say(a, "DEL k3", "1");
        say(a, "FIND blue", "k1 k2");
        return "the index followed an overwrite, a delete, a commit and an expiry";
    }

    // ------------------------------------------------------------ the tools

    private static void line(String id, String title, Body body, boolean counted) {
        current = id.trim();
        currentOk = true;
        firstWrong = null;
        String told = null;
        try {
            told = body.run();
        } catch (Throwable thrown) {
            wrong("it threw " + thrown);
        }
        System.out.println("  " + id + " " + title);
        if (currentOk) {
            System.out.println("        PASS  " + told);
        } else {
            System.out.println("        " + (counted ? "FAIL" : "NOT BUILT (not counted)")
                    + "  " + firstWrong);
            if (counted) failedLines.add(current);
        }
    }

    private static void say(CommandLoop loop, String command, String expected) {
        checks++;
        String reply;
        try {
            reply = loop.run(command);
        } catch (RuntimeException thrown) {
            reply = "(run threw " + thrown + ")";
        }
        if (!expected.equals(reply)) {
            wrong("\"" + command + "\" answered \"" + reply + "\", expected \""
                    + expected + "\"");
        }
    }

    private static void err(CommandLoop loop, String command) {
        checks++;
        String reply;
        try {
            reply = loop.run(command);
        } catch (RuntimeException thrown) {
            reply = "(run threw " + thrown + ")";
        }
        if (reply == null || !reply.startsWith("ERR")) {
            wrong("\"" + command + "\" answered \"" + reply
                    + "\", expected a line starting ERR");
        }
    }

    private static void expect(String what, Object got, Object expected) {
        checks++;
        if (!expected.equals(got)) {
            wrong(what + ": " + got + ", expected " + expected);
        }
    }

    private static void wrong(String what) {
        currentOk = false;
        if (firstWrong == null) firstWrong = what;
    }

    private interface Work {
        void run(int thread) throws Exception;
    }

    private static void inThreads(int count, Work work) throws Exception {
        List<Thread> threads = new ArrayList<>();
        for (int t = 0; t < count; t++) {
            int id = t;
            Thread thread = new Thread(() -> {
                try {
                    work.run(id);
                } catch (Throwable thrown) {
                    wrong("a client thread died: " + thrown);
                }
            });
            threads.add(thread);
            thread.start();
        }
        for (Thread thread : threads) {
            thread.join(60_000);
            if (thread.isAlive()) {
                wrong("a client thread was still running after 60 seconds");
                thread.interrupt();
            }
        }
    }

    private static List<String> cli(Path dir, String... lines) throws Exception {
        String javaBin = Path.of(System.getProperty("java.home"), "bin", "java").toString();
        Process process = new ProcessBuilder(javaBin, "-cp",
                System.getProperty("java.class.path"), "Main", dir.toString())
                .redirectError(ProcessBuilder.Redirect.DISCARD).start();
        try (OutputStream in = process.getOutputStream()) {
            in.write((String.join("\n", lines) + "\n").getBytes(StandardCharsets.UTF_8));
        }
        List<String> replies = new ArrayList<>();
        try (BufferedReader out = new BufferedReader(
                new InputStreamReader(process.getInputStream(), StandardCharsets.UTF_8))) {
            for (String l = out.readLine(); l != null; l = out.readLine()) {
                if (!l.isBlank()) replies.add(l.trim());
            }
        }
        if (!process.waitFor(20, java.util.concurrent.TimeUnit.SECONDS)) {
            process.destroyForcibly();
            wrong("java Main did not end when its input ended");
        }
        return replies;
    }

    private static Map<String, Long> sizes(Path dir) throws Exception {
        Map<String, Long> sizes = new HashMap<>();
        File[] files = dir.toFile().listFiles(File::isFile);
        Arrays.sort(files);
        for (File file : files) sizes.put(file.getName(), file.length());
        return sizes;
    }

    private static Path fresh() throws Exception {
        Path dir = Files.createTempDirectory("u24-grade");
        DIRS.add(dir);
        return dir;
    }

    private static KeyValueStore open(Path dir) {
        KeyValueStore store = new KeyValueStore(dir, CLOCK::get);
        OPENED.add(store);
        return store;
    }

    private static CommandLoop loop(KeyValueStore store) {
        return new CommandLoop(store);
    }

    private static void cleanUp() {
        for (KeyValueStore store : OPENED) {
            try {
                store.close();
            } catch (Throwable ignored) {
                // a store that cannot close is not this oracle's line
            }
        }
        for (Path dir : DIRS) {
            try (Stream<Path> files = Files.walk(dir)) {
                files.sorted(Comparator.reverseOrder()).forEach(f -> f.toFile().delete());
            } catch (Exception ignored) {
                // a temporary folder left behind changes no verdict
            }
        }
    }
}
// Recorded by lab/u24/run-all.sh as lab/u24/runs/grade-model.txt (on lab/u24/model).
