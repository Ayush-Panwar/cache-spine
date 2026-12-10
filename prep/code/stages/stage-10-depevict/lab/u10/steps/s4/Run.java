package lab.u10.steps.s4;

import lab.u10.steps.Out;
import java.util.ArrayList;
import java.util.List;

/**
 * Step 4: a cost on the node, and a second rule around a rule that offers the
 * cheapest entry first. Three runs: the cheap one leaves; a tie keeps the rule's
 * order; and an entry that is cheap by itself with a dear one computed from it.
 */
public class Run {
    public static void main(String[] args) {
        Out.line("cost((key, value) -> value).leastImpact(): dear 100, "
                + "mid 10, cheap 1");
        Cache<String, Integer> least = new CacheBuilder<String, Integer>()
                .capacity(3).cost((key, value) -> value).leastImpact().build();
        least.put("dear", 100);
        least.put("mid", 10);
        least.put("cheap", 1);
        least.put("new", 5);
        Out.line("  put new                   cheapest first "
                + least.keys() + "   cheap left");
        boolean cheapest = least.keys().equals(List.of("new", "mid", "dear"));

        Out.line("no cost given, so every entry costs 1: a tie");
        Cache<String, Integer> tie = new CacheBuilder<String, Integer>()
                .capacity(2).leastImpact().build();
        tie.put("a", 1);
        tie.put("b", 2);
        tie.get("a");
        tie.put("c", 3);
        Out.line("  put a, put b, get a, put c   " + tie.keys()
                + "   b left, as least recently used alone would choose");
        boolean tied = tie.keys().equals(List.of("a", "c"));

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
        long lost = 0;
        for (String event : heard) {
            lost += Long.parseLong(event.substring(event.indexOf('=') + 1));
        }
        Out.line("  put new                   cheapest first "
                + graph.keys() + "   heard " + heard);
        Out.line("  the victim cost 1; what has to be computed again "
                + "costs " + lost + "; evicting mid would have cost 10");
        boolean dear = heard.equals(List.of("EVICTED base=1",
                "DEPENDENCY report=50"));
        Out.line(cheapest && tied && dear
                ? "VERDICT: PASS  cheapest left; a tie kept the rule's order; a "
                        + "victim of cost 1 took " + lost + " with it"
                : "VERDICT: FAIL  cheapest " + cheapest + ", tie " + tied
                        + ", cascade " + dear);
    }
}
