package lab.u10.steps.s5;

import lab.u10.steps.Out;
import java.util.ArrayList;
import java.util.List;
import lab.u10.steps.Keeps;
import strategies.LruPolicy;

/**
 * Step 5: the cache works out the impact of a node, its own cost and that of all
 * computed from it, and hands the function to the wrapper. Then the next need: a
 * protected entry that is a DEPENDENT of an unprotected one.
 */
public class Run {
    public static void main(String[] args) {
        Out.line("base costs 1; report costs 50 and is computed from "
                + "base; mid costs 10");
        List<String> heard = new ArrayList<>();
        Cache<String, Integer> graph = new CacheBuilder<String, Integer>()
                .capacity(3).cost((key, value) -> value).leastImpact()
                .listener(event -> heard.add(event.toString()))
                .build();
        graph.put("base", 1);
        graph.put("report", 50);
        graph.put("mid", 10);
        graph.addDependency("report", "base");
        graph.put("new", 5);
        Out.line("  put new                   least impact first "
                + graph.keys() + "   heard " + heard);
        Out.line("  impacts: new 5, report 50, base 1 + 50 = 51; mid, "
                + "10, was the least and left");
        boolean least = heard.equals(List.of("EVICTED mid=10"))
                && graph.keys().equals(List.of("new", "report", "base"));

        Out.line("a second protector from the lab, Keeps(derived): "
                + "derived may not leave; it is computed from base");
        List<String> told = new ArrayList<>();
        Cache<String, Integer> cache = new CacheBuilder<String, Integer>()
                .capacity(3)
                .policy(() -> new Keeps<>(new LruPolicy<String, Integer>(),
                        "derived"))
                .listener(event -> told.add(event.toString()))
                .build();
        cache.put("base", 1);
        cache.put("derived", 2);
        cache.put("other", 3);
        cache.addDependency("derived", "base");
        cache.put("new", 4);
        Out.line("  put new                   coldest first "
                + cache.keys() + "   heard " + told);
        boolean swept = told.equals(List.of("EVICTED base=1",
                "DEPENDENCY derived=2"));
        Out.line(least && swept
                ? "VERDICT: PASS  least impact left, 10 against 51; a protected "
                        + "entry left behind its parent"
                : "VERDICT: FAIL  least impact " + least + ", protected entry "
                        + "swept " + swept);
    }
}
