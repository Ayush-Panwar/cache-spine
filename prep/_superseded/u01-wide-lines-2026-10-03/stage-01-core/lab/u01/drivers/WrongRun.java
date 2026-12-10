package lab.u01.drivers;

import java.util.List;
import lab.oracle.Invariants;

/**
 * The same four operations on the finished cache and on the wrong one, with the
 * invariant sheet read after each. Writes lab/u01/runs/wrong.txt.
 */
public final class WrongRun {
    private static String caughtAt = "nowhere";
    private static String threwAt = "nowhere";

    public static void main(String[] args) {
        System.out.println("the finished cache, services/Cache.java");
        services.Cache<String, Integer> good = new services.Cache<>(2);
        good.put("a", 1);
        line("put a=1", good.keys(), good.size(), Invariants.check(good.audit()), false);
        good.put("b", 2);
        line("put b=2", good.keys(), good.size(), Invariants.check(good.audit()), false);
        good.put("c", 3);
        line("put c=3", good.keys(), good.size(), Invariants.check(good.audit()), false);
        System.out.println("  get a -> " + good.get("a"));
        boolean goodHeld = caughtAt.equals("nowhere");

        System.out.println();
        System.out.println("the wrong cache, lab/u01/wrong/Cache.java");
        lab.u01.wrong.Cache<String, Integer> bad = new lab.u01.wrong.Cache<>(2);
        bad.put("a", 1);
        line("put a=1", bad.keys(), bad.size(), Invariants.check(bad.audit()), true);
        bad.put("b", 2);
        line("put b=2", bad.keys(), bad.size(), Invariants.check(bad.audit()), true);
        bad.put("c", 3);
        line("put c=3", bad.keys(), bad.size(), Invariants.check(bad.audit()), true);
        try {
            System.out.println("  get a -> " + bad.get("a"));
        } catch (NullPointerException thrown) {
            threwAt = "get a";
            System.out.println("  get a    threw NullPointerException");
            StackTraceElement top = thrown.getStackTrace()[0];
            System.out.println("      in " + top.getClassName() + "." + top.getMethodName()
                + ", which wrote through a link that was null");
        }

        boolean asExpected = goodHeld && caughtAt.equals("put c=3") && threwAt.equals("get a");
        System.out.println("VERDICT: " + (asExpected ? "BROKEN, AS EXPECTED" : "FAIL")
            + "  caught by the sheet at " + caughtAt
            + ", one step before " + threwAt + " threw");
    }

    private static void line(String op, List<String> keys, int size, List<String> broken,
                             boolean wrongCache) {
        System.out.println("  " + op + "  keys " + keys + "  size " + size
            + (broken.isEmpty() ? "  sheet holds" : "  sheet BROKEN"));
        for (String rule : broken) System.out.println("      " + rule);
        if (!broken.isEmpty() && caughtAt.equals("nowhere")) {
            caughtAt = wrongCache ? op : "the finished cache, " + op;
        }
    }
}
