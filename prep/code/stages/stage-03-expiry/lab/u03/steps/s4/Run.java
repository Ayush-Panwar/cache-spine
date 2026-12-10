package lab.u03.steps.s4;

import java.util.List;
import lab.oracle.Invariants;
import lab.u03.steps.Peek;
import models.ManualClock;
import strategies.LruPolicy;

/**
 * Step 4. A pair in the heap is a note made in the past. Step 3 trusts it: whatever
 * comes to the top is removed. Three cases where the note is no longer true, and a
 * count of pairs, first on step 3's cache and then on step 4's. The last block is
 * step 4 alone, with a deadline that moves in.
 */
public final class Run {
    public static void main(String[] args) {
        System.out.println("A. put x for 10 at tick 0, again for 10 at tick 8 (good "
                + "until 18), put y at tick 12, get x");
        System.out.println("B. put k for 5 at tick 0, put k with no time to live at "
                + "tick 2, put w at tick 5, get k");
        System.out.println("C. put k for 5 at tick 0, get k at tick 5 (null: it "
                + "left), put k again, get k");
        System.out.println("D. one key put for 10 ticks, 1,000 times, at one tick: "
                + "how many pairs the heap holds");

        // ---- step 3's cache
        ManualClock clock3 = new ManualClock();
        lab.u03.steps.s3.Cache<String, String> three =
                new lab.u03.steps.s3.Cache<>(3, new LruPolicy<>(), clock3);
        three.put("x", "1", 10);
        clock3.advance(8);
        three.put("x", "2", 10);
        clock3.advance(4);
        three.put("y", "9");
        String a3 = three.get("x");

        clock3 = new ManualClock();
        three = new lab.u03.steps.s3.Cache<>(3, new LruPolicy<>(), clock3);
        three.put("k", "old", 5);
        clock3.advance(2);
        three.put("k", "new");
        clock3.advance(3);
        three.put("w", "9");
        String b3 = three.get("k");

        clock3 = new ManualClock();
        three = new lab.u03.steps.s3.Cache<>(3, new LruPolicy<>(), clock3);
        three.put("k", "old", 5);
        clock3.advance(5);
        three.get("k");
        String c3;
        try {
            three.put("k", "new");
            c3 = "get k -> " + three.get("k") + "   the sheet: "
                    + Invariants.check(three.audit());
        } catch (RuntimeException thrown) {
            c3 = "the put threw " + thrown.getClass().getSimpleName()
                    + "\n     the rule was told to forget a node it had already "
                    + "forgotten";
        }

        three = new lab.u03.steps.s3.Cache<>(3, new LruPolicy<>(), new ManualClock());
        for (int i = 0; i < 1000; i++) three.put("x", "v", 10);
        int pairs3 = Peek.pairs(three);

        System.out.println("step 3's cache: whatever pair comes to the top is removed");
        System.out.println("  A. get x -> " + a3 + "   at tick 12; the pair written "
                + "at tick 0 removed it");
        System.out.println("  B. get k -> " + b3 + "   an entry that never expires "
                + "was removed");
        System.out.println("  C. " + c3);
        System.out.println("  D. pairs " + pairs3);

        // ---- step 4's cache
        ManualClock clock4 = new ManualClock();
        Cache<String, String> four = new Cache<>(3, new LruPolicy<>(), clock4);
        four.put("x", "1", 10);
        clock4.advance(8);
        four.put("x", "2", 10);
        clock4.advance(4);
        four.put("y", "9");
        String a4 = four.get("x");

        clock4 = new ManualClock();
        four = new Cache<>(3, new LruPolicy<>(), clock4);
        four.put("k", "old", 5);
        clock4.advance(2);
        four.put("k", "new");
        clock4.advance(3);
        four.put("w", "9");
        String b4 = four.get("k");

        clock4 = new ManualClock();
        four = new Cache<>(3, new LruPolicy<>(), clock4);
        four.put("k", "old", 5);
        clock4.advance(5);
        four.get("k");
        four.put("k", "new");
        String c4 = four.get("k");
        List<String> sheet4 = Invariants.check(four.audit());

        four = new Cache<>(3, new LruPolicy<>(), new ManualClock());
        for (int i = 0; i < 1000; i++) four.put("x", "v", 10);
        int pairs4 = Peek.pairs(four);

        System.out.println("step 4's cache: a pair at the top is checked against the "
                + "map and the node");
        System.out.println("  A. get x -> " + a4);
        System.out.println("  B. get k -> " + b4);
        System.out.println("  C. get k -> " + c4 + "   the sheet: " + sheet4);
        System.out.println("  D. pairs " + pairs4);

        System.out.println("step 4, a deadline that moves IN: put e for 100 at tick 0, "
                + "put e for 5");
        clock4 = new ManualClock();
        four = new Cache<>(3, new LruPolicy<>(), clock4);
        four.put("e", "1", 100);
        four.put("e", "2", 5);
        List<String> two = Peek.list(four);
        System.out.println("  pairs " + two + "   the second put pushed one: 5 is "
                + "earlier than 100");
        clock4.advance(5);
        four.put("z", "9");
        List<String> one = Peek.list(four);
        System.out.println("  tick 5, put z: keys " + four.keys() + "   pairs " + one
                + "   e left on time; its old pair stays");
        clock4.advance(95);
        four.put("q", "9");
        List<String> none = Peek.list(four);
        System.out.println("  tick 100, put q: pairs " + none
                + "   the old pair came to the top, matched nothing, was dropped");

        boolean right = a3 == null && "2".equals(a4) && b3 == null
                && "new".equals(b4) && c3.startsWith("the put threw")
                && "new".equals(c4) && sheet4.isEmpty() && pairs3 == 1000
                && pairs4 == 1 && two.size() == 2 && one.size() == 1
                && none.isEmpty() && !four.keys().contains("e");
        System.out.println(right
                ? "VERDICT: PASS  step 3 lost a live entry twice, threw once; "
                        + "step 4 kept all; pairs " + pairs3 + " against " + pairs4
                : "VERDICT: FAIL  the stale pairs did not behave as the page says");
    }
}
