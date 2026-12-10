package lab.u13.steps.s6;

import java.io.BufferedReader;
import java.io.ByteArrayOutputStream;
import java.io.PrintStream;
import java.io.StringReader;
import models.ManualClock;
import services.CacheBuilder;
import services.CommandLoop;

/**
 * Step 6: the same six lines through CommandLoop, a table of handlers. Then the rest
 * of what a line can be: a time to live, a number that is not one, lower case, a
 * blank line, QUIT.
 */
public class Run {
    static final String[] LINES = {"SET a 1", "GET a", "GET", "SET b 2", "FLY away",
        "GET b"};
    static final String[] MORE = {"set t 1 50", "get t", "SET u 1 soon", "", "KEYS",
        "STATS", "CLEAR", "KEYS", "QUIT", "GET a"};

    public static void main(String[] args) throws Exception {
        System.out.println("the same six lines, through a table of handlers");
        CommandLoop loop = new CommandLoop(new CacheBuilder<String, String>()
                .capacity(2).build());
        String[] answers = serve(loop, LINES);
        int errors = 0;
        for (int i = 0; i < LINES.length; i++) {
            System.out.printf("  %-10s %s%n", LINES[i],
                    i < answers.length ? answers[i] : "(no answer)");
            if (i < answers.length && answers[i].startsWith("ERR")) errors++;
        }
        System.out.println("  answered " + answers.length + " of " + LINES.length
                + " lines, " + errors + " of them with an error line");

        System.out.println("ten more lines: a time to live, a bad number, a blank "
                + "line, QUIT");
        ManualClock clock = new ManualClock();
        CommandLoop timed = new CommandLoop(new CacheBuilder<String, String>()
                .capacity(2).clock(clock).build());
        String[] first = serve(timed, new String[] {MORE[0], MORE[1]});
        clock.advance(50);
        String[] rest = serve(timed, new String[] {MORE[1], MORE[2], MORE[3],
            MORE[4], MORE[5], MORE[6], MORE[7], MORE[8], MORE[9]});
        System.out.printf("  %-15s %s%n", MORE[0], first[0]);
        System.out.printf("  %-15s %s%n", MORE[1], first[1]);
        System.out.println("  (50 ticks pass)");
        String[] shown = {MORE[1], MORE[2], "(a blank line)", MORE[4], MORE[5],
            MORE[6], MORE[7], MORE[8], MORE[9]};
        int at = 0;
        for (int i = 0; i < shown.length; i++) {
            boolean answered = i != 2 && i < 7;
            System.out.printf("  %-15s %s%n", shown[i], answered
                    ? rest[at++] : i == 2 ? "(skipped, no answer)"
                    : i == 8 ? "(the loop had returned at QUIT)"
                    : "(no answer: the loop returns)");
        }
        boolean ok = answers.length == 6 && errors == 2 && answers[5].equals("2")
                && first[1].equals("1") && rest[0].equals("(nil)")
                && rest[1].startsWith("ERR") && rest.length == 6;
        System.out.println(ok
                ? "VERDICT: PASS  6 of 6 lines answered, 2 with ERR; SET b 2 ran; "
                        + "QUIT ends the loop"
                : "VERDICT: FAIL  the run did not show what the page describes");
    }

    private static String[] serve(CommandLoop loop, String[] lines) throws Exception {
        ByteArrayOutputStream bytes = new ByteArrayOutputStream();
        PrintStream out = new PrintStream(bytes, true, "UTF-8");
        loop.serve(new BufferedReader(new StringReader(String.join("\n", lines))),
                out);
        String text = bytes.toString("UTF-8");
        return text.isEmpty() ? new String[0] : text.split("\\R");
    }
}
