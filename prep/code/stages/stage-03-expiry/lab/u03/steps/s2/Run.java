package lab.u03.steps.s2;

import lab.u03.steps.Spy;
import models.ManualClock;
import strategies.LfuPolicy;

/**
 * Step 2. A write meets an expired entry. Step 1's put looks the key up in the map,
 * finds the dead node and treats the write as an update: the rule is told the node
 * was USED, and under LFU it keeps the count it had earned. Step 2's put goes
 * through find, so the dead node leaves and the write is an insert.
 */
public final class Run {
    public static void main(String[] args) {
        System.out.println("capacity 2, least frequently used");
        System.out.println("put a for 5 ticks, get a, get a; 5 ticks pass; put a "
                + "again");

        ManualClock clock1 = new ManualClock();
        Spy<String, String> spy1 = new Spy<>(new LfuPolicy<>());
        lab.u03.steps.s1.Cache<String, String> one =
                new lab.u03.steps.s1.Cache<>(2, spy1, clock1);
        one.put("a", "1", 5);
        one.get("a");
        one.get("a");
        clock1.advance(5);
        spy1.sinceLast();
        one.put("a", "2");
        String said1 = spy1.sinceLast();
        int count1 = spy1.nodes.get("a").freq;
        one.put("b", "3");
        one.put("c", "4");
        String left1 = spy1.removed.get(spy1.removed.size() - 1);
        System.out.println("  step 1   the rule heard: " + said1 + "   a's count "
                + count1);
        System.out.println("           then put b, put c: " + left1 + " leaves");

        ManualClock clock2 = new ManualClock();
        Spy<String, String> spy2 = new Spy<>(new LfuPolicy<>());
        Cache<String, String> two = new Cache<>(2, spy2, clock2);
        two.put("a", "1", 5);
        two.get("a");
        two.get("a");
        clock2.advance(5);
        spy2.sinceLast();
        two.put("a", "2");
        String said2 = spy2.sinceLast();
        int count2 = spy2.nodes.get("a").freq;
        two.put("b", "3");
        two.put("c", "4");
        String left2 = spy2.removed.get(spy2.removed.size() - 1);
        System.out.println("  step 2   the rule heard: " + said2 + "   a's count "
                + count2);
        System.out.println("           then put b, put c: " + left2 + " leaves");

        boolean right = said1.equals("onAccess(a)") && count1 == 4
                && said2.equals("onRemove(a), onInsert(a)") && count2 == 1
                && left1.equals("b") && left2.equals("a");
        System.out.println(right
                ? "VERDICT: PASS  step 1 promoted a dead entry, count " + count1
                        + "; step 2 inserted a new one, count " + count2
                : "VERDICT: FAIL  the two steps did not differ the way the page says");
    }
}
