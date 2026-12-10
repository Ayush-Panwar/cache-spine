package lab.u10.steps.s2;

import lab.u10.steps.Out;
import java.util.ArrayList;
import java.util.List;
import lab.oracle.Invariants;
import strategies.LruPolicy;

/**
 * Step 2: the victim walk asks the rule protects(node), and a guard built by the
 * constructor answers. Three runs: the parent is spared; nobody may leave; the
 * rule is changed on the live cache.
 */
public class Run {
    static Cache<String, Integer> family(List<String> heard) {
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
        return cache;
    }

    public static void main(String[] args) {
        Out.line("skipParents(): the same three entries, derived computed "
                + "from base");
        List<String> heard = new ArrayList<>();
        Cache<String, Integer> cache = family(heard);
        Out.line("  before                    coldest first "
                + cache.keys());
        cache.put("new", 4);
        Out.line("  put new                   coldest first "
                + cache.keys() + "   heard " + heard);
        boolean spared = cache.keys().equals(List.of("base", "derived", "new"))
                && heard.equals(List.of("EVICTED other=3"));

        Out.line("nobody may leave: a budget of 10 bytes, parent 8, "
                + "child 2, child computed from parent");
        List<String> told = new ArrayList<>();
        Cache<String, String> full = new CacheBuilder<String, String>()
                .capacity(10)
                .weigher((key, value) -> value.length())
                .skipParents()
                .listener(event -> told.add(event.toString()))
                .build();
        full.put("parent", "pppppppp");
        full.put("child", "cc");
        full.addDependency("child", "parent");
        String before = full.keys() + " weight " + full.audit().weight;
        full.put("big", "xxxxx");
        String after = full.keys() + " weight " + full.audit().weight;
        Out.line("  before                    " + before);
        Out.line("  put big, 5 bytes          " + after + "   rejected "
                + full.stats().rejected + "   heard " + told + "   sheet "
                + Invariants.check(full.audit()));
        boolean refused = before.equals(after) && full.stats().rejected == 1
                && told.isEmpty() && full.peek("big") == null;

        Out.line("the rule is changed on the live cache: setPolicy(new "
                + "LruPolicy())");
        List<String> later = new ArrayList<>();
        Cache<String, Integer> changed = family(later);
        changed.setPolicy(new LruPolicy<>());
        changed.put("new", 4);
        Out.line("  put new                   coldest first "
                + changed.keys() + "   heard " + later);
        boolean lost = later.equals(List.of("EVICTED base=1",
                "DEPENDENCY derived=2"));
        Out.line(spared && refused && lost
                ? "VERDICT: PASS  parent spared; the stuck put refused, nothing "
                        + "changed; setPolicy lost the guard"
                : "VERDICT: FAIL  spared " + spared + ", refused " + refused
                        + ", guard lost " + lost);
    }
}
