package lab.u06.steps.s5;

import java.util.ArrayList;
import java.util.List;
import lab.oracle.Invariants;
import lab.u06.steps.Withholds;

/**
 * Step 5. Decide, then mutate. selectVictims walks the candidates and adds up
 * what they would free, and changes nothing; write lets them go only if the
 * whole set exists. The put that step 4 refused half way is run again, then a
 * put the same rule can serve, then an update that grows.
 */
public final class Run {
    public static void main(String[] args) {
        List<String> heard = new ArrayList<>();
        Withholds<String, String> rule = new Withholds<>("c");
        Cache<String, String> cache = new CacheBuilder<String, String>()
                .capacity(10)
                .weigher((key, value) -> value.length())
                .listener(event -> heard.add(event.toString()))
                .policy(() -> rule)
                .build();
        cache.put("a", "aaa");
        cache.put("b", "bbb");
        cache.put("c", "ccc");
        System.out.println("budget 10, a, b, c of 3 bytes; the rule will not "
                + "give up c");
        String before = holds(cache) + " weight " + cache.audit().weight;
        cache.put("d", "dddddddd");
        String after = holds(cache) + " weight " + cache.audit().weight;
        System.out.println("  put d, 8 bytes       before: holds " + before);
        System.out.println("                       after:  holds " + after
                + "   rejected " + cache.stats().rejected);
        System.out.println("                       told: " + heard);
        boolean nothing = before.equals(after) && heard.isEmpty()
                && cache.stats().rejected == 1;

        cache.put("e", "eeee");
        System.out.println("  put e, 4 bytes       holds " + holds(cache)
                + "   weight " + cache.audit().weight + "   told: " + heard);
        boolean served = heard.size() == 1 && cache.audit().weight == 10;

        heard.clear();
        cache.put("c", "cccccccc");
        System.out.println("  put c, 8 bytes       holds " + holds(cache)
                + "   weight " + cache.audit().weight + "   rejected "
                + cache.stats().rejected);
        System.out.println("                       told: " + heard);
        List<String> budget = Withholds.budgetLines(
                Invariants.check(cache.audit()));
        System.out.println("  the sheet, on the budget: " + budget);
        boolean clean = budget.isEmpty();

        System.out.println(nothing && served && clean
                ? "VERDICT: PASS  the put that cannot fit was refused and "
                        + "changed nothing; "
                        + "the others fitted"
                : "VERDICT: FAIL  step 5 did not behave as the page says");
    }

    private static List<String> holds(Cache<String, String> cache) {
        return Withholds.held(cache::peek, "a", "b", "c", "d", "e");
    }
}
