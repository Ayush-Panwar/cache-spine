package lab.u03.steps.s5;

import models.ManualClock;
import strategies.LruPolicy;

/**
 * Step 5. Nobody reads and nobody writes. Step 4's cache clears the dead only
 * inside a put, so they stay. Step 5 has a method the owner of the cache can call.
 */
public final class Run {
    public static void main(String[] args) {
        System.out.println("capacity 10: put a, b, c for 5 ticks each and p with no "
                + "time to live; 5 ticks pass");
        System.out.println("no get, no put");
        ManualClock clock4 = new ManualClock();
        lab.u03.steps.s4.Cache<String, String> four =
                new lab.u03.steps.s4.Cache<>(10, new LruPolicy<>(), clock4);
        four.put("a", "1", 5);
        four.put("b", "2", 5);
        four.put("c", "3", 5);
        four.put("p", "4");
        clock4.advance(5);
        int held4 = four.size();
        clock4.advance(1_000_000);
        int later4 = four.size();
        System.out.println("  step 4   size " + held4 + "; a million ticks later, size "
                + later4);
        System.out.println("           three of them are dead, and nothing asks them "
                + "to leave");

        ManualClock clock5 = new ManualClock();
        Cache<String, String> five = new Cache<>(10, new LruPolicy<>(), clock5);
        five.put("a", "1", 5);
        five.put("b", "2", 5);
        five.put("c", "3", 5);
        five.put("p", "4");
        clock5.advance(5);
        int before = five.size();
        int first = five.sweep(2);
        int mid = five.size();
        int second = five.sweep(10);
        int after = five.size();
        int third = five.sweep(10);
        System.out.println("  step 5   size " + before + "; sweep(2) -> " + first
                + ", size " + mid + "; sweep(10) -> " + second + ", size " + after
                + "; sweep(10) -> " + third);
        System.out.println("  step 5   keys " + five.keys());

        boolean right = held4 == 4 && later4 == 4 && first == 2 && mid == 2
                && second == 1 && after == 1 && third == 0;
        System.out.println(right
                ? "VERDICT: PASS  no sweep: 3 dead entries held for ever; sweep(2) "
                        + "cleared 2, the next call 1"
                : "VERDICT: FAIL  the sweep did not do what the page says");
    }
}
