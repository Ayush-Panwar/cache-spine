package lab.u09.steps.s7;

import lab.u09.steps.Out;
import java.util.ArrayList;
import java.util.List;
import lab.oracle.Invariants;

/**
 * Step 7. With recomputeDependents, a change does not drop what was computed
 * from it: it queues those keys, and after the lock is released the writer loads
 * each one again. The entries never leave, so their edges stay. The order of the
 * queue is still the order the walk found the keys in, and the run counts what
 * that costs. Step 8 runs this same program on the graph with Kahn's order.
 */
public final class Run {
    public static void main(String[] args) {
        List<String> loads = new ArrayList<>();
        List<String> seen = new ArrayList<>();
        List<Cache<String, Integer>> self = new ArrayList<>();
        Cache<String, Integer> cache = new CacheBuilder<String, Integer>()
                .capacity(10)
                .recomputeDependents()
                .loader(key -> {
            Cache<String, Integer> c = self.get(0);
            Integer value = null;
            if (key.equals("total")) {
                seen.add("invoice=" + c.peek("invoice"));
                value = c.get("price") + c.get("tax");
            }
            if (key.equals("invoice")) {
                value = c.get("total") + c.get("price") / 10;
            }
            loads.add(key + "=" + value);
            return value;
        })
                .build();
        self.add(cache);
        cache.put("price", 100);
        cache.put("tax", 18);
        cache.get("invoice");
        // invoice is declared on price BEFORE total is: a walk down from price
        // meets invoice first
        cache.addDependency("invoice", "price");
        cache.addDependency("invoice", "total");
        cache.addDependency("total", "price");
        cache.addDependency("total", "tax");
        Out.line("total = price + tax, invoice = total + price / 10; "
                + "price 100, tax 18: total " + cache.peek("total") + ", invoice "
                + cache.peek("invoice"));
        loads.clear();
        seen.clear();
        cache.put("price", 200);
        int first = loads.size();
        String firstLoads = loads.toString();
        String held = seen.toString();
        Out.line("  put price=200         keys " + cache.keys());
        Out.line("  loads made by the put, in order: " + firstLoads);
        Out.line("  while total was being loaded the cache held "
                + held + "; the right invoice for price 200 is 238");
        loads.clear();
        int total = cache.get("total");
        int invoice = cache.get("invoice");
        Out.line("  get total, get invoice  " + total + ", " + invoice
                + "   loads the reader waited for: " + loads.size());
        int edges = 0;
        for (var parents : cache.audit().parents.values()) edges += parents.size();
        loads.clear();
        cache.put("price", 300);
        Out.line("  put price=300         total " + cache.peek("total")
                + ", invoice " + cache.peek("invoice") + "   edges still held: "
                + edges + "   the sheet: " + Invariants.check(cache.audit()));
        boolean fresh = total == 218 && invoice == 238 && edges == 4
                && cache.peek("total") == 318 && cache.peek("invoice") == 348;

        boolean shown = fresh && first == 3 && held.equals("[invoice=138]");
        Out.line(shown
                ? "VERDICT: PASS  the reader waited for 0 loads; the put made "
                        + first + " loads and held invoice=138"
                : "VERDICT: FAIL  the run is not the one the page describes: "
                        + first + " loads, held " + held);
    }
}
