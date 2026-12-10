package lab.u03.drivers;

import java.util.List;
import lab.oracle.Invariants;
import models.ManualClock;

/**
 * Runs the wrong version (lab/u03/wrong/Cache.java: a heap pair is pushed when an
 * entry is created and never again) beside the finished cache on the same
 * operations, and reads the invariant sheet after each.
 */
public final class WrongRun {
    public static void main(String[] args) {
        ManualClock clockW = new ManualClock();
        lab.u03.wrong.Cache<String, String> wrong =
                new lab.u03.wrong.CacheBuilder<String, String>().capacity(2)
                .clock(clockW).build();
        ManualClock clockR = new ManualClock();
        services.Cache<String, String> right =
                new services.CacheBuilder<String, String>().capacity(2).clock(clockR)
                .build();

        System.out.println("capacity 2, the wrong version: a pair is pushed only when "
                + "an entry is created");
        wrong.put("x", "1", 100);
        right.put("x", "1", 100);
        System.out.println("  put x for 100     the sheet: " + sheet(wrong.audit()));
        wrong.put("y", "2");
        right.put("y", "2");
        System.out.println("  put y             the sheet: " + sheet(wrong.audit()));
        wrong.put("x", "3", 5);
        right.put("x", "3", 5);
        List<String> broken = Invariants.check(wrong.audit());
        System.out.println("  put x for 5       the sheet: " + sheet(wrong.audit()));
        clockW.advance(5);
        clockR.advance(5);
        wrong.put("z", "4");
        right.put("z", "4");
        System.out.println("  tick 5: put z     keys " + wrong.keys()
                + "   x is dead and held; y was alive and left");
        String wrongY = wrong.get("y");
        String rightY = right.get("y");
        System.out.println("  get y -> " + wrongY);
        System.out.println("the finished cache, same operations: keys " + right.keys()
                + "   get y -> " + rightY + "   the sheet: "
                + sheet(right.audit()));

        boolean shown = broken.size() == 1 && broken.get(0).startsWith("I3")
                && wrongY == null && "2".equals(rightY)
                && Invariants.check(right.audit()).isEmpty();
        System.out.println(shown
                ? "VERDICT: PASS  wrong: I3 broke at the update, then a live entry "
                        + "was evicted; finished: clean"
                : "VERDICT: FAIL  the wrong version did not fail the way the page "
                        + "says");
    }

    private static <K> String sheet(models.Audit<K> audit) {
        List<String> broken = Invariants.check(audit);
        return broken.isEmpty() ? "clean" : String.join("; ", broken);
    }
}
