package lab.u13.steps.s5;

import java.io.BufferedReader;
import java.io.ByteArrayOutputStream;
import java.io.PrintStream;
import java.io.StringReader;
import services.CacheBuilder;

/**
 * Step 5: a client's six lines through the if-chain loop. The third line is a GET
 * with no key.
 */
public class Run {
    static final String[] LINES = {"SET a 1", "GET a", "GET", "SET b 2", "FLY away",
        "GET b"};

    public static void main(String[] args) throws Exception {
        System.out.println("six lines from one client, through an if for each "
                + "command word");
        IfChainLoop loop = new IfChainLoop(new CacheBuilder<String, String>()
                .capacity(2).build());
        ByteArrayOutputStream bytes = new ByteArrayOutputStream();
        PrintStream out = new PrintStream(bytes, true, "UTF-8");
        String died = "the loop reached the end of the input";
        try {
            loop.serve(new BufferedReader(new StringReader(String.join("\n",
                    LINES))), out);
        } catch (RuntimeException thrown) {
            died = "the loop ended with " + thrown.getClass().getSimpleName();
        }
        String[] answers = bytes.toString("UTF-8").split("\\R");
        for (int i = 0; i < LINES.length; i++) {
            System.out.printf("  %-10s %s%n", LINES[i],
                    i < answers.length ? answers[i] : "(no answer)");
        }
        System.out.println("  " + died + "; answered " + answers.length + " of "
                + LINES.length + " lines");
        System.out.println(answers.length == 2 && died.endsWith(
                "ArrayIndexOutOfBoundsException")
                ? "VERDICT: PASS  one bad line ended the loop: 2 of 6 lines "
                        + "answered; SET b 2 never ran"
                : "VERDICT: FAIL  the run did not show the loop dying on the bad "
                        + "line");
    }
}
