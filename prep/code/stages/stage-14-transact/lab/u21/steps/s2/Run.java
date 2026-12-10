package lab.u21.steps.s2;

import java.util.ArrayList;
import java.util.List;
import lab.u21.steps.Out;
import lab.u21.steps.s1.Cache;
import lab.u21.steps.s1.CacheBuilder;

/**
 * Step 2: a session with one layer. Its writes are its own until COMMIT, and
 * ROLLBACK drops them. Then the gap: COMMIT puts the writes in one by one, and a
 * listener that reads the store while it is told sees half of the commit.
 */
public class Run {
    public static void main(String[] args) {
        List<String> heard = new ArrayList<>();
        List<String> during = new ArrayList<>();
        List<Cache<String, String>> ref = new ArrayList<>();
        Cache<String, String> store = new CacheBuilder<String, String>()
                .listener(event -> {
                    heard.add(event.toString());
                    Cache<String, String> c = ref.get(0);
                    during.add("from = " + c.peek("from") + ", to = "
                            + c.peek("to"));
                }).build();
        ref.add(store);
        Session<String, String> ann = new Session<>(store);
        Session<String, String> bob = new Session<>(store);
        ann.set("from", "100");
        ann.set("to", "0");

        Out.line("ann: BEGIN, SET from 70, SET to 30");
        ann.begin();
        ann.set("from", "70");
        ann.set("to", "30");
        String annSees = "from = " + ann.get("from") + ", to = " + ann.get("to");
        String bobSees = "from = " + bob.get("from") + ", to = " + bob.get("to");
        Out.line("  ann reads           " + annSees);
        Out.line("  bob reads           " + bobSees);
        Out.line("  the listener heard  " + heard);
        ann.rollback();
        String afterRollback = "from = " + bob.get("from") + ", to = "
                + bob.get("to");
        Out.line("ann: ROLLBACK");
        Out.line("  bob reads           " + afterRollback + "   the listener heard "
                + heard);

        Out.line("ann: BEGIN, the same two SETs, COMMIT");
        ann.begin();
        ann.set("from", "70");
        ann.set("to", "30");
        ann.commit();
        Out.line("  bob reads           from = " + bob.get("from") + ", to = "
                + bob.get("to"));
        Out.line("  the listener heard  " + heard);
        Out.line("  what the store held each time the listener was told, during "
                + "the COMMIT:");
        for (String seen : during) Out.line("    " + seen);
        boolean shown = annSees.equals("from = 70, to = 30")
                && bobSees.equals("from = 100, to = 0")
                && afterRollback.equals("from = 100, to = 0")
                && during.size() == 2 && during.get(0).equals("from = 70, to = 0");
        Out.line(shown
                ? "VERDICT: PASS  private until COMMIT; but half a COMMIT was "
                        + "seen: " + during.get(0)
                : "VERDICT: FAIL  the run did not show what the page describes");
    }
}
