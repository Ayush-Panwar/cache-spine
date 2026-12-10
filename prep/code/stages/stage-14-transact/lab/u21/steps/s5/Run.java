package lab.u21.steps.s5;

import lab.u21.steps.Out;
import models.ConflictException;
import models.ManualClock;

/**
 * Step 5: every write gets a number; a layer notes the number of each key it first
 * saw; COMMIT is refused whole if one has changed. Then the gap: BEGIN inside
 * BEGIN.
 */
public class Run {
    public static void main(String[] args) {
        ManualClock clock = new ManualClock();
        Cache<String, String> store = new CacheBuilder<String, String>()
                .clock(clock).build();
        Session<String, String> ann = new Session<>(store);
        Session<String, String> bob = new Session<>(store);

        Out.line("a counter: ann and bob each read it and write back one more");
        ann.set("hits", "10");
        Out.line("  hits = 10, written by write number " + store.version("hits"));
        ann.begin();
        bob.begin();
        int a = Integer.parseInt(ann.get("hits"));
        int b = Integer.parseInt(bob.get("hits"));
        ann.set("hits", String.valueOf(a + 1));
        bob.set("hits", String.valueOf(b + 1));
        bob.set("seen-by", "bob");
        ann.commit();
        Out.line("  ann's COMMIT accepted: hits = " + store.get("hits")
                + ", written by write number " + store.version("hits"));
        String second = "accepted";
        try {
            bob.commit();
        } catch (ConflictException refused) {
            second = "refused: " + refused.getMessage();
        }
        Out.line("  bob's COMMIT " + second);
        String afterRefusal = "hits = " + store.get("hits") + ", seen-by = "
                + store.get("seen-by");
        Out.line("  " + afterRefusal + "   none of bob's writes went in");
        bob.begin();
        bob.set("hits", String.valueOf(Integer.parseInt(bob.get("hits")) + 1));
        bob.commit();
        Out.line("  bob starts again: reads 11, writes 12, COMMIT accepted: hits = "
                + store.get("hits"));
        boolean refusedWhole = second.startsWith("refused: conflict on hits")
                && afterRefusal.equals("hits = 11, seen-by = null")
                && "12".equals(store.get("hits"));

        Out.line("ann: BEGIN, SET a outer, BEGIN");
        ann.begin();
        ann.set("a", "outer");
        String inner = "accepted";
        try {
            ann.begin();
        } catch (IllegalStateException refused) {
            inner = "refused: " + refused.getMessage();
        }
        Out.line("  the second BEGIN is " + inner);
        Out.line(refusedWhole && inner.equals("refused: already in a transaction")
                ? "VERDICT: PASS  the second COMMIT was refused whole; but a "
                        + "BEGIN inside a BEGIN is refused"
                : "VERDICT: FAIL  the run did not show what the page describes");
    }
}
