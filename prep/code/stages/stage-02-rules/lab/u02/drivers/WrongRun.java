package lab.u02.drivers;

import java.util.List;
import lab.oracle.Invariants;

/**
 * Runs the wrong version (lab/u02/wrong/Cache.java: the eviction takes the victim
 * out of the map and does not tell the rule) beside the finished cache, on the same
 * puts, and reads the invariant sheet after each.
 */
public final class WrongRun {
    public static void main(String[] args) {
        lab.u02.wrong.Cache<String, Integer> wrong = new lab.u02.wrong.Cache<>(2);
        services.Cache<String, Integer> right = new services.Cache<>(2);
        String[] keys = {"a", "b", "c", "d", "e"};
        int firstBreak = -1;
        System.out.println("capacity 2, the wrong version: the rule is not told of a "
                + "removal");
        for (int i = 0; i < keys.length; i++) {
            wrong.put(keys[i], i);
            right.put(keys[i], i);
            List<String> broken = Invariants.check(wrong.audit());
            if (!broken.isEmpty() && firstBreak < 0) firstBreak = i;
            StringBuilder names = new StringBuilder();
            for (String rule : broken) names.append(' ').append(rule, 0, 2);
            System.out.println("  put " + keys[i] + "   size " + wrong.size()
                    + "   " + (broken.isEmpty() ? "the sheet is clean"
                            : "broken:" + names));
        }
        System.out.println("the sheet after put e, in full:");
        for (String rule : Invariants.check(wrong.audit())) {
            System.out.println("  " + rule);
        }
        for (int i = 0; i < 1000; i++) wrong.put("k" + i, i);
        for (int i = 0; i < 1000; i++) right.put("k" + i, i);
        System.out.println("1,000 more puts: size " + wrong.size()
                + ", capacity 2");
        System.out.println("  the victim the rule offers every time is a, which the "
                + "map let go at put c");
        System.out.println("the finished cache, same puts: size " + right.size()
                + ", the sheet: " + Invariants.check(right.audit()));
        boolean shown = firstBreak == 2 && wrong.size() > 1000 && right.size() == 2
                && Invariants.check(right.audit()).isEmpty();
        System.out.println(shown
                ? "VERDICT: PASS  wrong: I1 broke at the first eviction, size grew to "
                        + wrong.size() + "; finished: size " + right.size()
                : "VERDICT: FAIL  the wrong version did not fail the way the page "
                        + "says");
    }
}
