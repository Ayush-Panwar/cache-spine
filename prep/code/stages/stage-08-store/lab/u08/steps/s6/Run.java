package lab.u08.steps.s6;

import java.util.ArrayList;
import java.util.List;
import repository.MapStore;
import repository.Store;

/**
 * Step 6. invalidate drops an entry from the cache only; invalidateAll drops
 * them all. Then the next need: a store that refuses a write, on a cache that
 * has already taken it.
 */
public final class Run {
    public static void main(String[] args) {
        MapStore<String, String> truth = new MapStore<>();
        List<String> heard = new ArrayList<>();
        Cache<String, String> cache = new CacheBuilder<String, String>()
                .capacity(4).store(truth)
                .listener(event -> heard.add(event.toString())).build();
        cache.put("price", "10");
        truth.write("price", "12");
        cache.invalidate("price");
        System.out.println("put price=10; the store is set to 12; invalidate "
                + "price");
        System.out.println("  keys " + cache.keys() + "   store " + truth.rows()
                + "   told " + heard);
        String served = cache.get("price");
        System.out.println("  get price -> " + served);

        cache.put("a", "1");
        cache.put("b", "2");
        heard.clear();
        cache.invalidateAll();
        System.out.println("put a, put b; invalidateAll   keys " + cache.keys()
                + "   store " + truth.rows());
        System.out.println("  told " + heard);
        boolean dropped = "12".equals(served) && cache.keys().isEmpty()
                && truth.rows().size() == 3 && heard.size() == 3;

        System.out.println("the next need: the store refuses the write of a");
        MapStore<String, String> behind = new MapStore<>();
        Store<String, String> refusesA = new Store<>() {
            public String read(String key) {
                return behind.read(key);
            }

            public void write(String key, String value) throws Exception {
                if (key.equals("a")) throw new java.io.IOException("disk full");
                behind.write(key, value);
            }

            public void delete(String key) {
                behind.delete(key);
            }
        };
        Cache<String, String> strict = new CacheBuilder<String, String>()
                .capacity(4).store(refusesA).build();
        String first = attempt(() -> strict.put("a", "1"));
        System.out.println("  put a: " + first);
        System.out.println("  keys " + strict.keys() + "   it holds a: "
                + strict.audit().index.contains("a") + "   store "
                + behind.rows());
        String read = attempt(() -> strict.get("a"));
        System.out.println("  get a: " + read);
        String second = attempt(() -> strict.put("b", "2"));
        System.out.println("  put b: " + second);
        System.out.println("  keys " + strict.keys() + "   store "
                + behind.rows() + "   waiting: " + strict.audit().queued);

        boolean shown = dropped && first.contains("refused a")
                && strict.audit().index.contains("a")
                && read.contains("refused a")
                && second.contains("refused a")
                && behind.rows().isEmpty() && strict.audit().queued == 2;
        System.out.println(shown
                ? "VERDICT: PASS  invalidate left " + truth.rows().size()
                        + " rows; one refused write: a is held, every call "
                        + "throws"
                : "VERDICT: FAIL  the run did not show what the page says");
    }

    private static String attempt(Runnable write) {
        try {
            write.run();
            return "returned";
        } catch (IllegalStateException refused) {
            return "threw: " + refused.getMessage();
        }
    }
}
