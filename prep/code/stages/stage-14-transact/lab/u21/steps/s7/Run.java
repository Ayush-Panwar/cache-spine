package lab.u21.steps.s7;

import lab.u21.steps.Out;
import services.Cache;
import services.CacheBuilder;
import services.Session;
import strategies.CommitAll;
import strategies.CommitRule;
import strategies.MergeIntoParent;

/**
 * Step 7: what COMMIT means when nested is a rule handed to the session. The same
 * script under both rules. Then the gap: the same brief asks for a count of keys,
 * and the cache's size does not know the session's open writes.
 */
public class Run {
    private static String script(CommitRule<String, String> rule) {
        Cache<String, String> store = new CacheBuilder<String, String>().build();
        Session<String, String> ann = new Session<>(store, rule);
        Session<String, String> bob = new Session<>(store);
        ann.begin();
        ann.set("m", "1");
        ann.begin();
        ann.set("n", "2");
        ann.begin();
        ann.set("o", "3");
        ann.commit();
        String after = "depth " + ann.depth() + "   bob reads m = " + bob.get("m")
                + ", n = " + bob.get("n") + ", o = " + bob.get("o");
        String rollback = "accepted";
        try {
            ann.rollback();
        } catch (IllegalStateException refused) {
            rollback = "refused: " + refused.getMessage();
        }
        return after + "   then ROLLBACK is " + rollback;
    }

    public static void main(String[] args) {
        Out.line("three BEGINs, a SET in each, one COMMIT");
        String merge = script(new MergeIntoParent<>());
        String all = script(new CommitAll<>());
        Out.line("  MergeIntoParent: " + merge);
        Out.line("  CommitAll:       " + all);
        boolean rules = merge.equals("depth 2   bob reads m = null, n = null, "
                + "o = null   then ROLLBACK is accepted")
                && all.equals("depth 0   bob reads m = 1, n = 2, o = 3   then "
                + "ROLLBACK is refused: no transaction");

        Out.line("the same brief asks: how many keys are there?");
        Cache<String, String> store = new CacheBuilder<String, String>().build();
        Session<String, String> ann = new Session<>(store, new CommitAll<>());
        ann.set("p", "1");
        ann.set("q", "1");
        ann.begin();
        ann.set("r", "1");
        ann.set("s", "1");
        ann.delete("p");
        int size = store.size();
        Out.line("  two keys stored; inside a transaction two more are set and one "
                + "is deleted: the session should say 3");
        Out.line("  the cache's size() says " + size);
        Out.line(rules && size == 2
                ? "VERDICT: PASS  one script, two meanings of COMMIT; but "
                        + "size() says " + size + ", the session sees 3"
                : "VERDICT: FAIL  the run did not show what the page describes");
    }
}
