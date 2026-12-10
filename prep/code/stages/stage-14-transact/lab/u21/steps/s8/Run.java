package lab.u21.steps.s8;

import java.util.ArrayList;
import java.util.List;
import lab.u21.steps.Out;
import services.Cache;
import services.CacheBuilder;
import services.CommandLoop;
import services.Session;
import strategies.CommitAll;

/**
 * Step 8: count() on the session, and the three words on the command line. This
 * is the stage's own Session and CommandLoop.
 */
public class Run {
    public static void main(String[] args) {
        Cache<String, String> store = new CacheBuilder<String, String>().build();
        Session<String, String> ann = new Session<>(store, new CommitAll<>());
        ann.set("p", "1");
        ann.set("q", "1");
        ann.begin();
        ann.set("r", "1");
        ann.set("s", "1");
        ann.delete("p");
        ann.begin();
        ann.set("r", "2");
        ann.delete("zzz");
        int inside = ann.count();
        int size = store.size();
        Out.line("two keys stored; open: SET r, SET s, DEL p; inner: SET r again, "
                + "DEL of a key that is not there");
        Out.line("  the session's count() says " + inside + "; the cache's size() "
                + "says " + size);
        ann.commit();
        Out.line("  after COMMIT: count() " + ann.count() + ", size() "
                + store.size());

        Out.line("the command line");
        CommandLoop loop = new CommandLoop(new CacheBuilder<String, String>()
                .build());
        List<String> answers = new ArrayList<>();
        for (String line : new String[] {"SET a 1", "BEGIN", "SET a 2", "GET a",
            "DEL a", "GET a", "ROLLBACK", "GET a", "BEGIN", "SET b 5", "COMMIT",
            "GET b", "COMMIT"}) {
            String answer = loop.run(line);
            answers.add(answer);
            Out.line(String.format("  %-10s %s", line, answer));
        }
        boolean shown = inside == 3 && size == 2 && ann.count() == 3
                && store.size() == 3
                && answers.equals(List.of("OK", "OK", "OK", "2", "1", "(nil)", "OK",
                "1", "OK", "OK", "OK", "5", "ERR no transaction"));
        Out.line(shown
                ? "VERDICT: PASS  count() said " + inside + " with writes open; "
                        + answers.size() + " command lines answered as expected"
                : "VERDICT: FAIL  the run did not show what the page describes");
    }
}
