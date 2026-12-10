package lab.u22.steps.s7;

import java.util.ArrayList;
import java.util.List;
import services.Cache;
import services.CacheBuilder;
import services.CommandLoop;

/**
 * Step 7: the stage's own Session and CommandLoop. Undo and redo are refused while
 * a transaction is open, and UNDO and REDO are two words on the command line.
 */
public class Run {
    public static void main(String[] args) {
        Cache<String, String> store = new CacheBuilder<String, String>().build();
        CommandLoop loop = new CommandLoop(store);
        String[] lines = {"SET x 1", "SET x 2", "UNDO", "GET x", "REDO", "GET x",
            "BEGIN", "SET x 3", "UNDO", "REDO", "ROLLBACK", "GET x", "UNDO", "UNDO",
            "GET x", "UNDO", "REDO", "REDO", "REDO", "GET x"};
        List<String> answers = new ArrayList<>();
        System.out.println("step 7: the stage's session, through the command line");
        for (String line : lines) {
            String answer = loop.run(line);
            answers.add(answer);
            System.out.println(String.format("  %-10s -> %s", line, answer));
        }
        boolean ok = answers.get(8).equals("ERR undo inside a transaction: use "
                + "ROLLBACK") && answers.get(9).equals("ERR redo inside a "
                + "transaction") && answers.get(11).equals("2")
                && answers.get(14).equals("(nil)")
                && answers.get(15).equals("nothing to undo")
                && answers.get(18).equals("nothing to redo")
                && answers.get(19).equals("2");
        System.out.println(ok
                ? "VERDICT: PASS  " + lines.length + " lines; undo and redo "
                        + "refused inside the transaction, and x = "
                        + answers.get(19) + " at the end"
                : "VERDICT: FAIL  step 7 did not show what the page says");
    }
}
