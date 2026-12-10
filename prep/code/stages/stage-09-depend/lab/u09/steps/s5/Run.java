package lab.u09.steps.s5;

import lab.u09.steps.Out;
import java.util.ArrayList;
import java.util.List;
import lab.oracle.Invariants;

/**
 * Step 5. The decision counts a victim's whole family, and never picks a victim
 * whose family holds the entry being written. The two puts of step 4 again, a
 * put that has to be refused, and then an edge that should never have been
 * accepted.
 */
public final class Run {
    public static void main(String[] args) {
        List<String> heard = new ArrayList<>();
        Out.line("a budget of 10 bytes; coldest first is price, other, "
                + "total; total is computed from price");
        Cache<String, String> second = weighed(heard, "price", "other", "total");
        second.put("big", "bbbbb");
        Out.line("  put big, 5 bytes      keys " + second.keys()
                + "   weight " + second.audit().weight + "   told " + heard);
        boolean counted = heard.size() == 2
                && second.keys().equals(List.of("other", "big"));

        Out.line("coldest first is price, total, other; total grows to "
                + "6 bytes");
        Cache<String, String> third = weighed(heard, "price", "total", "other");
        third.put("total", "tttttt");
        Out.line("  put total, 6 bytes    keys " + third.keys()
                + "   weight " + third.audit().weight + "   told " + heard);
        boolean kept = "tttttt".equals(third.peek("total"))
                && third.peek("price") != null
                && Invariants.check(third.audit()).isEmpty();

        Out.line("only price and total are held, 6 bytes; total grows "
                + "to 8 bytes");
        Cache<String, String> fourth = weighed(heard, "price", "total");
        fourth.put("total", "tttttttt");
        Out.line("  put total, 8 bytes    keys " + fourth.keys()
                + "   weight " + fourth.audit().weight + "   told " + heard
                + "   rejected " + fourth.stats().rejected + "   total reads as "
                + fourth.peek("total"));
        boolean refused = fourth.stats().rejected == 1 && heard.isEmpty()
                && "ttt".equals(fourth.peek("total"));

        Out.line("total from price and tax, invoice from total; then "
                + "price from invoice");
        heard.clear();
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
        String edge = "accepted";
        try {
            cache.addDependency("price", "invoice");
        } catch (IllegalStateException thrown) {
            edge = "refused";
        }
        Out.line("  price from invoice    " + edge);
        cache.put("price", 300);
        Out.line("  put price=300         keys " + cache.keys()
                + "   price reads as " + cache.peek("price"));
        Out.line("  told " + heard);
        boolean lost = edge.equals("accepted") && cache.peek("price") == null;

        boolean shown = counted && kept && refused && lost;
        Out.line(shown
                ? "VERDICT: PASS  2 left for 5 bytes; 1 put refused; an accepted "
                        + "cycle made put price drop price"
                : "VERDICT: FAIL  the run is not the one the page describes");
    }

    /** Entries put in this order, coldest first; total depends on price. */
    static Cache<String, String> weighed(List<String> heard, String... order) {
        Cache<String, String> cache = new CacheBuilder<String, String>()
                .capacity(10)
                .weigher((key, value) -> value.length())
                .listener(event -> heard.add(event.toString()))
                .build();
        for (String key : order) {
            cache.put(key, key.equals("other") ? "oooo"
                    : key.substring(0, 1).repeat(3));
        }
        cache.addDependency("total", "price");
        heard.clear();
        return cache;
    }
}
