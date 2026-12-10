import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Comparator;
import java.util.stream.Stream;
import models.ManualClock;
import repository.Codec;
import services.Cache;
import services.CacheBuilder;
import services.CommandLoop;

/**
 * The brief's lines asked of the finished cache, as it stands in design/final:
 * a cache built with no capacity, a clock moved by hand and a directory. Compiled
 * with design/final's own classes; nothing of the round's model answer is used.
 */
public class OnTheStack {
    private static int shown;
    private static int wrong;

    public static void main(String[] args) throws Exception {
        Path dir = Files.createTempDirectory("u24-on-the-stack");
        ManualClock clock = new ManualClock();
        Cache<String, String> cache = open(dir, clock);
        CommandLoop a = new CommandLoop(cache);
        CommandLoop b = new CommandLoop(cache);

        System.out.println("the brief's own example, two clients on the finished cache");
        say("A", a, "SET count 10", "OK");
        say("A", a, "BEGIN", "OK");
        say("A", a, "SET count 20", "OK");
        say("A", a, "GET count", "20");
        say("B", b, "GET count", "10");
        say("A", a, "COMMIT", "OK");
        say("B", b, "GET count", "20");

        System.out.println("a key with a time to live (the clock is moved by hand)");
        say("A", a, "SET token abc 30", "OK");
        clock.advance(29);
        say("A", a, "GET token", "abc");
        clock.advance(1);
        say("A", a, "GET token", "(nil)");

        System.out.println("the first COMMIT wins");
        say("A", a, "BEGIN", "OK");
        say("A", a, "GET count", "20");
        say("B", b, "SET count 99", "OK");
        say("A", a, "SET count 21", "OK");
        String refused = a.run("COMMIT");
        line("A", "COMMIT", refused, refused.startsWith("ERR"));
        say("B", b, "GET count", "99");

        System.out.println("a transaction inside a transaction");
        say("A", a, "BEGIN", "OK");
        say("A", a, "SET x outer", "OK");
        say("A", a, "BEGIN", "OK");
        say("A", a, "SET x inner", "OK");
        say("A", a, "ROLLBACK", "OK");
        say("A", a, "COMMIT", "OK");
        say("B", b, "GET x", "outer");

        System.out.println("the process dies; a new cache opens the same directory");
        Cache<String, String> again = open(dir, clock);
        CommandLoop c = new CommandLoop(again);
        say("C", c, "GET count", "99");
        say("C", c, "GET x", "outer");
        say("C", c, "GET token", "(nil)");
        say("C", c, "SAVE", "OK");

        System.out.println("what the round did not ask for, and the stack has");
        say("C", c, "SET y 1", "OK");
        say("C", c, "UNDO", "OK");
        say("C", c, "GET y", "(nil)");

        again.close();
        cache.close();
        try (Stream<Path> files = Files.walk(dir)) {
            files.sorted(Comparator.reverseOrder())
                    .forEach(f -> f.toFile().delete());
        }
        System.out.println(wrong == 0
                ? "VERDICT: PASS  " + shown + " replies, each as the round agreed"
                : "VERDICT: FAIL  " + wrong + " of " + shown + " replies differ");
    }

    private static Cache<String, String> open(Path dir, ManualClock clock) {
        return new CacheBuilder<String, String>().clock(clock)
                .durable(dir, Codec.STRING, Codec.STRING).build();
    }

    private static void say(String who, CommandLoop loop, String command,
            String expected) {
        String reply = loop.run(command);
        line(who, command, reply, reply.equals(expected));
    }

    private static void line(String who, String command, String reply, boolean ok) {
        shown++;
        if (!ok) wrong++;
        System.out.println(String.format("   %s> %-16s -> %s", who, command, reply)
                + (ok ? "" : "   <-- DIFFERS"));
    }
}
// Recorded by lab/u24/run-all.sh as lab/u24/runs/on-the-stack.txt.
