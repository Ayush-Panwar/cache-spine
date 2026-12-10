package lab.u01.drivers;

import java.util.List;
import lab.oracle.Invariants;

/**
 * The wrong version (lab/u01/wrong/Cache.java: the eviction never tells the map)
 * beside the finished cache, on the same five operations, with the invariant sheet
 * read after every one.
 */
public final class WrongRun {
    public static void main(String[] args) {
        System.out.println("the wrong version: the victim leaves the list, not the map");
        lab.u01.wrong.Cache<String, Integer> wrong = new lab.u01.wrong.Cache<>(2);
        int brokenWrong = 0;
        boolean threw = false;
        wrong.put("a", 1);
        brokenWrong += sheet("put a=1", wrong.keys(), wrong.size(),
                Invariants.check(wrong.audit()));
        wrong.put("b", 2);
        brokenWrong += sheet("put b=2", wrong.keys(), wrong.size(),
                Invariants.check(wrong.audit()));
        wrong.put("c", 3);
        brokenWrong += sheet("put c=3", wrong.keys(), wrong.size(),
                Invariants.check(wrong.audit()));
        try {
            System.out.println("  get a -> " + wrong.get("a"));
        } catch (NullPointerException e) {
            threw = true;
            System.out.println("  get a -> throws NullPointerException");
            System.out.println("           " + e.getMessage());
        }

        System.out.println();
        System.out.println("the finished cache, the same operations");
        services.Cache<String, Integer> right = new services.Cache<>(2);
        int brokenRight = 0;
        right.put("a", 1);
        brokenRight += sheet("put a=1", right.keys(), right.size(),
                Invariants.check(right.audit()));
        right.put("b", 2);
        brokenRight += sheet("put b=2", right.keys(), right.size(),
                Invariants.check(right.audit()));
        right.put("c", 3);
        brokenRight += sheet("put c=3", right.keys(), right.size(),
                Invariants.check(right.audit()));
        Integer a = right.get("a");
        System.out.println("  get a -> " + a);

        boolean shown = brokenWrong == 2 && threw && brokenRight == 0 && a == null;
        System.out.println(shown
                ? "VERDICT: PASS  the wrong version broke I1 and I2, then threw; "
                        + "the finished cache broke nothing"
                : "VERDICT: FAIL  the wrong version did not break as the page says");
    }

    private static int sheet(String op, List<String> keys, int size,
            List<String> broken) {
        System.out.println("  " + op + "   keys " + keys + "  size " + size
                + (broken.isEmpty() ? "   sheet: nothing broken" : ""));
        for (String rule : broken) System.out.println("      BROKEN " + rule);
        return broken.size();
    }
}
