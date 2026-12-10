package lab.u10.steps.s3;

import lab.u10.steps.Out;
import java.util.ArrayList;
import java.util.List;
import strategies.FifoPolicy;
import strategies.LruPolicy;

/**
 * Step 3: both places that install a rule install wrap(rule). The guard outlives a
 * change of rule. Then the next need: three entries that cost different amounts to
 * compute again.
 */
public class Run {
    public static void main(String[] args) {
        Out.line("skipParents(), then the rule is changed twice on the "
                + "live cache");
        List<String> heard = new ArrayList<>();
        Cache<String, Integer> cache = new CacheBuilder<String, Integer>()
                .capacity(3)
                .skipParents()
                .listener(event -> heard.add(event.toString()))
                .build();
        cache.put("base", 1);
        cache.put("derived", 2);
        cache.put("other", 3);
        cache.addDependency("derived", "base");
        cache.get("derived");
        cache.setPolicy(new LruPolicy<>());
        cache.put("new", 4);
        Out.line("  setPolicy(LRU), put new   coldest first "
                + cache.keys() + "   heard " + heard);
        cache.setPolicy(new FifoPolicy<>());
        cache.put("newer", 5);
        Out.line("  setPolicy(FIFO), put newer coldest first "
                + cache.keys() + "   heard " + heard);
        boolean kept = cache.peek("base") != null && heard.size() == 2
                && !heard.contains("EVICTED base=1");

        Out.line("three entries whose values are what they cost to "
                + "compute again: dear 100, mid 10, cheap 1");
        Cache<String, Integer> plain = new CacheBuilder<String, Integer>()
                .capacity(3).build();
        plain.put("dear", 100);
        plain.put("mid", 10);
        plain.put("cheap", 1);
        plain.put("new", 5);
        Out.line("  put new                   coldest first "
                + plain.keys() + "   dear was the coldest, so dear left");
        boolean blind = plain.peek("dear") == null && plain.peek("cheap") != null;
        Out.line(kept && blind
                ? "VERDICT: PASS  base outlived 2 changes of rule; cost 100 was "
                        + "evicted while cost 1 stayed"
                : "VERDICT: FAIL  guard kept " + kept + ", blind to cost " + blind);
    }
}
