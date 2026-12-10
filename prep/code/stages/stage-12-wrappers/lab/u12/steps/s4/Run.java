package lab.u12.steps.s4;

import lab.u12.steps.Out;
import java.util.ArrayList;
import java.util.List;
import lab.oracle.Invariants;

/**
 * Step 4: the rule is asked admit(key, victims) between the decision and the first
 * change, and a wrapper that counts every ask exactly answers it. The run of step 1
 * again; then what the exact counts cost.
 */
public class Run {
    public static void main(String[] args) {
        Out.line("wrap(ExactAdmission::new): capacity 2, a and b read 5 times "
                + "each");
        List<String> heard = new ArrayList<>();
        Cache<String, String> cache = new CacheBuilder<String, String>().capacity(2)
                .wrap(ExactAdmission::new)
                .listener(event -> heard.add(event.toString())).build();
        cache.put("a", "1");
        cache.put("b", "2");
        for (int i = 0; i < 5; i++) {
            cache.get("a");
            cache.get("b");
        }
        String before = cache.keys() + " weight " + cache.audit().weight;
        cache.put("n", "9");
        String after = cache.keys() + " weight " + cache.audit().weight;
        Out.line("  put n, its 1st ask        coldest first " + cache.keys()
                + "   rejected " + cache.stats().rejected + "   heard " + heard
                + "   sheet " + Invariants.check(cache.audit()));
        boolean lost = before.equals(after) && cache.stats().rejected == 1
                && heard.isEmpty() && cache.peek("n") == null;

        int asks = 1;
        while (cache.peek("n") == null && asks < 20) {
            cache.put("n", "9");
            asks++;
        }
        Out.line("  put n again and again     coldest first " + cache.keys()
                + "   admitted at its ask number " + asks + "   heard " + heard);
        boolean earned = asks == 7 && heard.equals(List.of("EVICTED a=1"));

        Out.line("room to spare, and a key already held: no contest");
        Cache<String, String> roomy = new CacheBuilder<String, String>().capacity(5)
                .wrap(ExactAdmission::new).build();
        roomy.put("x", "1");
        roomy.put("x", "2");
        Out.line("  put x, put x again        coldest first " + roomy.keys()
                + "   x=" + roomy.peek("x") + "   rejected "
                + roomy.stats().rejected);
        boolean free = roomy.stats().rejected == 0 && "2".equals(roomy.peek("x"));

        Out.line("what the exact counts cost: 100000 keys, each put once, into "
                + "the first cache");
        List<ExactAdmission<String, String>> held = new ArrayList<>();
        Cache<String, String> small = new CacheBuilder<String, String>().capacity(2)
                .wrap(rule -> {
                    held.add(new ExactAdmission<>(rule));
                    return held.get(0);
                }).build();
        small.put("a", "1");
        small.put("b", "2");
        small.get("a");
        small.get("b");
        for (int i = 0; i < 100000; i++) small.put("once-" + i, "9");
        int tracked = held.get(0).tracked();
        Out.line("  entries in the cache " + small.size() + "   rejected "
                + small.stats().rejected + "   keys the wrapper keeps a count "
                + "for " + tracked);
        boolean grows = small.size() == 2 && tracked == 100002;

        Out.line(lost && earned && free && grows
                ? "VERDICT: PASS  n refused at ask 1, admitted at ask 7; a cache of "
                        + "2 kept counts for 100002 keys"
                : "VERDICT: FAIL  lost " + lost + ", earned " + earned + ", free "
                        + free + ", grows " + grows);
    }
}
