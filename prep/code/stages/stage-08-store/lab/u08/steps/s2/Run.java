package lab.u08.steps.s2;

import lab.u08.steps.Gate;
import repository.MapStore;

/**
 * Step 2. A store behind the cache: a miss reads it, and put and remove tell it
 * after the lock is released. One thread at a time it is right. Then two
 * writers of one key are forced into the two orders, and the cache and the
 * store end up holding different values.
 */
public final class Run {
    public static void main(String[] args) {
        MapStore<String, String> store = new MapStore<>();
        Cache<String, String> cache = new CacheBuilder<String, String>()
                .capacity(2).store(store).build();
        cache.put("a", "1");
        cache.put("b", "2");
        cache.put("c", "3");
        System.out.println("capacity 2, a store behind; put a, b, c");
        System.out.println("  keys " + cache.keys() + "   store " + store.rows());
        String a = cache.get("a");
        System.out.println("  get a -> " + a + "   read from the store on the "
                + "miss; store reads: " + store.reads.get());
        cache.remove("a");
        System.out.println("  remove a      store " + store.rows());
        boolean one = "1".equals(a) && store.rows().size() == 2;

        cache.putIfAbsent("p", "9");
        boolean missed = !store.rows().containsKey("p");
        System.out.println("  putIfAbsent p store " + store.rows()
                + "   only put and remove tell the store");

        System.out.println("two writers of k, forced: writer-1 is inside the "
                + "store with k=1 when writer-2 puts k=2");
        Gate gate = new Gate("1");
        Cache<String, String> shared = new CacheBuilder<String, String>()
                .capacity(2).store(gate).build();
        gate.force(() -> shared.put("k", "1"), () -> shared.put("k", "2"));
        String held = shared.peek("k");
        String row = gate.rows().get("k");
        System.out.println("  the cache took them in the order 1, 2   it holds k="
                + held);
        System.out.println("  the store took them in the order " + gate.order
                + "   it holds k=" + row);

        boolean shown = one && missed && "2".equals(held) && "1".equals(row);
        System.out.println(shown
                ? "VERDICT: PASS  one thread: right; two writers: cache k=" + held
                        + ", store k=" + row + ", for good"
                : "VERDICT: FAIL  the run did not show what the page says");
    }
}
