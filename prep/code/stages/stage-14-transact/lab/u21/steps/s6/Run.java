package lab.u21.steps.s6;

import lab.u21.steps.Out;
import services.Cache;
import services.CacheBuilder;

/**
 * Step 6: a stack of layers. An inner COMMIT goes to the transaction around it,
 * an inner ROLLBACK drops only the innermost. Then the gap: the other brief, in
 * which one COMMIT saves every open transaction.
 */
public class Run {
    public static void main(String[] args) {
        Cache<String, String> store = new CacheBuilder<String, String>().build();
        Session<String, String> ann = new Session<>(store);
        Session<String, String> bob = new Session<>(store);

        Out.line("ann: BEGIN, SET a outer, BEGIN, SET a inner, SET b inner");
        ann.begin();
        ann.set("a", "outer");
        ann.begin();
        ann.set("a", "inner");
        ann.set("b", "inner");
        Out.line("  depth " + ann.depth() + "   ann reads a = " + ann.get("a")
                + "   bob reads a = " + bob.get("a"));
        ann.commit();
        String afterInner = "depth " + ann.depth() + "   ann reads a = "
                + ann.get("a") + ", b = " + ann.get("b") + "   bob reads a = "
                + bob.get("a") + ", b = " + bob.get("b");
        Out.line("ann: COMMIT (the inner one)");
        Out.line("  " + afterInner);
        ann.begin();
        ann.set("b", "dropped");
        ann.rollback();
        Out.line("ann: BEGIN, SET b dropped, ROLLBACK");
        Out.line("  depth " + ann.depth() + "   ann reads b = " + ann.get("b"));
        ann.commit();
        String afterOuter = "depth " + ann.depth() + "   bob reads a = "
                + bob.get("a") + ", b = " + bob.get("b");
        Out.line("ann: COMMIT (the outer one)");
        Out.line("  " + afterOuter);
        boolean nested = afterInner.equals("depth 1   ann reads a = inner, "
                + "b = inner   bob reads a = null, b = null")
                && afterOuter.equals("depth 0   bob reads a = inner, b = inner");

        Out.line("the other brief: \"COMMIT saves all open transactions\"");
        ann.begin();
        ann.set("m", "1");
        ann.begin();
        ann.set("n", "2");
        ann.begin();
        ann.set("o", "3");
        ann.commit();
        String one = "depth " + ann.depth() + "   bob reads m = " + bob.get("m")
                + ", n = " + bob.get("n") + ", o = " + bob.get("o");
        Out.line("  three BEGINs, one COMMIT: " + one);
        Out.line(nested && one.equals("depth 2   bob reads m = null, n = null, "
                + "o = null")
                ? "VERDICT: PASS  an inner COMMIT merged into its parent; but "
                        + "one COMMIT of three left 2 open"
                : "VERDICT: FAIL  the run did not show what the page describes");
    }
}
