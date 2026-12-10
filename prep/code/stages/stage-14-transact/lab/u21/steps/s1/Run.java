package lab.u21.steps.s1;

import java.util.ArrayList;
import java.util.List;
import lab.u21.steps.Out;

/**
 * Step 1: unit thirteen's cache as it stands, built with no capacity. Two writes
 * that belong together, a reader in between, and the command line asked to BEGIN.
 */
public class Run {
    public static void main(String[] args) {
        List<String> heard = new ArrayList<>();
        Cache<String, String> store = new CacheBuilder<String, String>()
                .listener(event -> heard.add(event.toString())).build();
        store.put("from", "100");
        store.put("to", "0");
        Out.line("the cache of unit thirteen with no capacity set: a key-value store");
        Out.line("  from = 100, to = 0. Move 30 across: two writes that belong "
                + "together");
        store.put("from", "70");
        String from = store.get("from");
        String to = store.get("to");
        int total = Integer.parseInt(from) + Integer.parseInt(to);
        Out.line("  after the first write, another client reads   from = " + from
                + ", to = " + to + "   total " + total);
        Out.line("  the listener has already been told            " + heard);
        Out.line("  the mover changes its mind here: there is nothing to take the "
                + "first write back with");
        store.put("to", "30");

        Out.line("the command line of unit thirteen");
        CommandLoop loop = new CommandLoop(new CacheBuilder<String, String>()
                .build());
        List<String> answers = new ArrayList<>();
        for (String line : new String[] {"SET a 1", "BEGIN", "SET a 2", "ROLLBACK",
            "GET a"}) {
            String answer = loop.run(line);
            answers.add(answer);
            Out.line(String.format("  %-10s %s", line, answer));
        }
        boolean shown = total == 70 && heard.get(0).equals("REPLACED from=100")
                && answers.get(1).startsWith("ERR unknown command")
                && answers.get(4).equals("2");
        Out.line(shown
                ? "VERDICT: PASS  a reader saw a total of " + total + " between the "
                        + "two writes; BEGIN is unknown"
                : "VERDICT: FAIL  the run did not show what the page describes");
    }
}
