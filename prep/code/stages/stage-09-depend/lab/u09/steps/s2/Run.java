package lab.u09.steps.s2;

import lab.u09.steps.Out;
import java.util.ArrayList;
import java.util.List;
import lab.oracle.Invariants;

/**
 * Step 2. The cache is told which entry is computed from which, and a put that
 * changes a value drops everything computed from it. Then two things it does not
 * do yet: the dropped entries are still in the graph, and an entry that is
 * removed leaves what was computed from it behind.
 */
public final class Run {
    public static void main(String[] args) {
        List<String> heard = new ArrayList<>();
        Cache<String, Integer> cache = family(heard);
        Out.line("total is computed from price and tax; invoice from "
                + "total");
        cache.put("price", 200);
        Out.line("  put price=200         keys " + cache.keys() + "   "
                + heard);
        boolean dropped = cache.keys().equals(List.of("tax", "price"))
                && heard.size() == 3;
        List<String> afterPut = Invariants.check(cache.audit());
        Out.line("  the graph still holds " + cache.audit().parents);
        for (String line : afterPut) Out.line("  the sheet: " + line);

        heard.clear();
        Cache<String, Integer> second = family(heard);
        second.remove("tax");
        Out.line("an entry is removed");
        Out.line("  remove tax            keys " + second.keys() + "   "
                + heard);
        Out.line("  total = " + second.peek("total") + ", invoice = "
                + second.peek("invoice") + ": both still answered, computed from "
                + "a tax that is gone");
        List<String> afterRemove = Invariants.check(second.audit());
        for (String line : afterRemove) Out.line("  the sheet: " + line);

        boolean shown = dropped && !afterPut.isEmpty() && !afterRemove.isEmpty()
                && second.peek("total") != null;
        Out.line(shown
                ? "VERDICT: PASS  a put dropped 2 dependents; the sheet: "
                        + afterPut.size() + " lines, then " + afterRemove.size()
                        + ": edges outlive entries"
                : "VERDICT: FAIL  the run is not the one the page describes");
    }

    static Cache<String, Integer> family(List<String> heard) {
        Cache<String, Integer> cache = new CacheBuilder<String, Integer>()
                .capacity(10)
                .listener(event -> heard.add(event.toString()))
                .build();
        cache.put("price", 100);
        cache.put("tax", 18);
        cache.put("total", 118);
        cache.put("invoice", 118);
        cache.addDependency("total", "price");
        cache.addDependency("total", "tax");
        cache.addDependency("invoice", "total");
        return cache;
    }
}
