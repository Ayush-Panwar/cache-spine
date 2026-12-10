package lab.u09.steps.s6;

import lab.u09.steps.Out;
import java.util.ArrayList;
import java.util.List;
import lab.oracle.Invariants;

/**
 * Step 6. The graph refuses an edge that would close a cycle, and stores nothing
 * when it does. Then what "drop" costs once the cache has a loader: the next
 * reader pays for the loads, and the edges left with the entries.
 */
public final class Run {
    public static void main(String[] args) {
        List<String> heard = new ArrayList<>();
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
        Out.line("total from price and tax, invoice from total");
        String before = cache.audit().parents.toString();
        int refusedEdges = 0;
        refusedEdges += refused(cache, "price", "invoice");
        refusedEdges += refused(cache, "price", "total");
        refusedEdges += refused(cache, "tax", "tax");
        boolean unchanged = before.equals(cache.audit().parents.toString());
        Out.line("  the edges after the three refusals are "
                + (unchanged ? "the same" : "DIFFERENT") + ": " + before);
        String diamond = "accepted";
        try {
            cache.addDependency("invoice", "price");
        } catch (IllegalStateException thrown) {
            diamond = "refused";
        }
        Out.line("  invoice from price    " + diamond
                + ": two ways down from price to invoice is not a cycle");
        cache.put("price", 300);
        Out.line("  put price=300         keys " + cache.keys()
                + "   price reads as " + cache.peek("price") + "   the sheet: "
                + Invariants.check(cache.audit()));
        boolean noCycle = refusedEdges == 3 && unchanged
                && diamond.equals("accepted") && cache.peek("price") == 300;

        Out.line("the same family behind a loader: total = price + tax, "
                + "invoice = total + price / 10");
        List<String> loads = new ArrayList<>();
        List<Cache<String, Integer>> self = new ArrayList<>();
        Cache<String, Integer> loading = new CacheBuilder<String, Integer>()
                .capacity(10)
                .loader(key -> {
            Cache<String, Integer> c = self.get(0);
            Integer value = null;
            if (key.equals("total")) value = c.get("price") + c.get("tax");
            if (key.equals("invoice")) {
                value = c.get("total") + c.get("price") / 10;
            }
            loads.add(key + "=" + value);
            return value;
        })
                .build();
        self.add(loading);
        loading.put("price", 100);
        loading.put("tax", 18);
        loading.get("invoice");
        loading.addDependency("total", "price");
        loading.addDependency("total", "tax");
        loading.addDependency("invoice", "total");
        loading.addDependency("invoice", "price");
        loads.clear();
        loading.put("price", 200);
        Out.line("  put price=200         keys " + loading.keys()
                + "   loads so far " + loads);
        int invoice = loading.get("invoice");
        Out.line("  get invoice           " + invoice + "   the reader "
                + "waited for " + loads.size() + " loads " + loads);
        int paid = loads.size();
        Out.line("  the graph now holds " + loading.audit().parents);
        loading.put("price", 300);
        Out.line("  put price=300         total reads as "
                + loading.peek("total") + ", invoice as "
                + loading.peek("invoice") + "; price + tax is 318");
        boolean forgot = loading.audit().parents.isEmpty()
                && loading.peek("total") == 218;

        boolean shown = noCycle && paid == 2 && invoice == 238 && forgot;
        Out.line(shown
                ? "VERDICT: PASS  3 edges refused, a diamond accepted; after a "
                        + "drop the reader waited for " + paid + " loads"
                : "VERDICT: FAIL  the run is not the one the page describes");
    }

    private static int refused(Cache<String, Integer> cache, String child,
            String parent) {
        try {
            cache.addDependency(child, parent);
            Out.line(String.format("  %-22s", child + " from " + parent)
                    + "accepted");
            return 0;
        } catch (IllegalStateException thrown) {
            Out.line(String.format("  %-22s", child + " from " + parent)
                    + "refused: " + thrown.getMessage());
            return 1;
        }
    }
}
