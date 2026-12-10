package lab.u02.steps.s8;

import java.util.List;
import lab.oracle.Invariants;
import lab.u02.steps.s2.LruPolicy;
import lab.u02.steps.s5.LfuPolicy;
import lab.u02.steps.s7.Policies;

/**
 * Step 8. The rule changed on a live cache. First the smallest thing that could be
 * tried: assign the new rule and nothing else (s8need/Cache.java). Then the version
 * that hands the new rule every node, coldest first. Then every pair of rules: from
 * each of the four to each of the four, with the invariant sheet read after the
 * switch.
 */
public final class Run {
    public static void main(String[] args) {
        lab.u02.steps.s8need.Cache<String, Integer> first =
                new lab.u02.steps.s8need.Cache<>(3, new LruPolicy<>());
        first.put("a", 1);
        first.put("b", 2);
        first.put("c", 3);
        first.get("a");
        first.setPolicy(new LfuPolicy<>());
        List<String> broken = Invariants.check(first.audit());
        System.out.println("the first try: setPolicy only assigns the new rule");
        System.out.println("  put a, put b, put c, get a, switch to LFU");
        System.out.println("  the sheet: " + broken);
        String thrown = "nothing";
        try {
            first.put("d", 4);
        } catch (RuntimeException e) {
            thrown = e.getClass().getSimpleName();
        }
        System.out.println("  put d      threw " + thrown
                + ": the new rule has no victim to offer");

        Cache<String, Integer> cache = new Cache<>(3, new LruPolicy<>());
        cache.put("a", 1);
        cache.put("b", 2);
        cache.put("c", 3);
        cache.get("a");
        List<String> before = cache.keys();
        cache.setPolicy(new LfuPolicy<>());
        List<String> after = cache.keys();
        List<String> sheet = Invariants.check(cache.audit());
        System.out.println("the new rule is handed every node, coldest first");
        System.out.println("  under LRU          keys " + before);
        System.out.println("  switched to LFU    keys " + after + "   the sheet: "
                + sheet);
        cache.get("b");
        cache.get("b");
        cache.put("d", 4);
        System.out.println("  get b, get b, put d   keys " + cache.keys()
                + "   LFU decides now: c left");

        String[] rules = {"LRU", "LFU", "FIFO", "CLOCK"};
        int pairs = 0;
        int held = 0;
        int inherited = 0;
        for (String from : rules) {
            for (String to : rules) {
                Cache<String, Integer> live = new Cache<>(4, Policies.byName(from));
                live.put("a", 1);
                live.put("b", 2);
                live.put("c", 3);
                live.put("d", 4);
                live.get("b");
                live.get("a");
                live.get("b");
                List<String> order = live.keys();
                live.setPolicy(Policies.byName(to));
                pairs++;
                if (Invariants.check(live.audit()).isEmpty()) held++;
                if (live.keys().equals(order)) inherited++;
            }
        }
        System.out.println("every pair of rules, from each to each: " + pairs
                + " switches");
        System.out.println("  I1 and I2 held after " + held + " of " + pairs);
        System.out.println("  keys() the same before and after in " + inherited
                + " of " + pairs);

        boolean right = !broken.isEmpty() && !thrown.equals("nothing")
                && before.equals(after) && sheet.isEmpty() && held == pairs
                && inherited == pairs;
        System.out.println(right
                ? "VERDICT: PASS  assigned: I1 broke, then " + thrown
                        + "; handed over: I1 held, " + held + " of " + pairs
                : "VERDICT: FAIL  a switch did not behave as the page says");
    }
}
