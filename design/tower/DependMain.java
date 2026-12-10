//@file 9
import java.util.ArrayList;
import java.util.List;
import services.Cache;
import services.CacheBuilder;

/**
 * Entries computed from entries: a cycle refused, a change dropping or recomputing
 * what depends on it, in order.
 */
public class DependMain {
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

        System.out.println("total is computed from price and tax; invoice from "
                + "total");
        try {
            cache.addDependency("price", "invoice");
        } catch (IllegalStateException refused) {
            System.out.println("  price from invoice    refused: "
                    + refused.getMessage());
        }
        try {
            cache.addDependency("total", "missing");
        } catch (IllegalStateException refused) {
            System.out.println("  total from missing    refused: "
                    + refused.getMessage());
        }

        System.out.println("a value changes: what was computed from it is dropped");
        cache.put("price", 200);
        System.out.println("  put price=200         keys " + cache.keys() + "   "
                + heard);
        heard.clear();

        System.out.println("an entry leaves: what was computed from it leaves with "
                + "it");
        cache.put("total", 236);
        cache.addDependency("total", "tax");
        cache.remove("tax");
        System.out.println("  remove tax            keys " + cache.keys() + "   "
                + heard);
        heard.clear();

        System.out.println("recompute instead of drop: each entry after everything "
                + "it depends on");
        List<String> order = new ArrayList<>();
        List<Cache<String, Integer>> self = new ArrayList<>();
        Cache<String, Integer> live = new CacheBuilder<String, Integer>()
                .capacity(10)
                .recomputeDependents()
                .loader(key -> {
                    order.add(key);
                    Cache<String, Integer> c = self.get(0);
                    if (key.equals("total")) return c.get("price") + c.get("tax");
                    if (key.equals("invoice")) {
                        return c.get("total") + c.get("shipping");
                    }
                    return null;
                })
                .build();
        self.add(live);
        live.put("price", 100);
        live.put("tax", 18);
        live.put("shipping", 10);
        live.put("total", 118);
        live.put("invoice", 128);
        live.addDependency("invoice", "total");
        live.addDependency("invoice", "shipping");
        live.addDependency("total", "price");
        live.addDependency("total", "tax");
        live.put("price", 200);
        System.out.println("  put price=200         recomputed in order " + order
                + "   total = " + live.peek("total") + ", invoice = "
                + live.peek("invoice"));

        System.out.println("no dependencies declared: a put drops nothing");
        Cache<String, Integer> plain = new Cache<>(2);
        plain.put("a", 1);
        plain.put("a", 2);
        System.out.println("  keys " + plain.keys());
    }
}
