package lab.u08.steps.s3;

import lab.u08.steps.Gate;
import repository.MapStore;

/**
 * Step 3. Every write is queued under the cache's lock, in the cache's own
 * order, and one flusher at a time empties the queue. The two writers of step 2
 * are forced again. Then the cost: each put waits for one call to the store.
 */
public final class Run {
    public static void main(String[] args) {
        System.out.println("the two writers of step 2, forced the same way");
        Gate gate = new Gate("1");
        Cache<String, String> shared = new CacheBuilder<String, String>()
                .capacity(2).store(gate).build();
        gate.force(() -> shared.put("k", "1"), () -> shared.put("k", "2"));
        String held = shared.peek("k");
        String row = gate.rows().get("k");
        System.out.println("  the cache holds k=" + held
                + "   the store took them in the order " + gate.order
                + "   it holds k=" + row);

        MapStore<String, String> store = new MapStore<>();
        Cache<String, String> cache = new CacheBuilder<String, String>()
                .capacity(2).store(store).build();
        cache.putIfAbsent("p", "9");
        cache.compute("p", (key, value) -> value + "9");
        System.out.println("putIfAbsent p, compute p        store " + store.rows()
                + "   every writer goes through write()");
        cache.remove("p");
        System.out.println("remove p                        store "
                + store.rows());
        boolean all = store.rows().isEmpty() && store.writes.get() == 3;

        MapStore<String, String> counted = new MapStore<>();
        Cache<String, String> busy = new CacheBuilder<String, String>()
                .capacity(100).store(counted).build();
        int puts = 50;
        int waited = 0;
        for (int i = 0; i < puts; i++) {
            int before = counted.writes.get();
            busy.put("key" + i, "v");
            waited += counted.writes.get() - before;
        }
        System.out.println(puts + " puts                         calls to the "
                + "store made inside those puts: " + waited);

        boolean shown = "2".equals(held) && "2".equals(row) && all
                && waited == puts;
        System.out.println(shown
                ? "VERDICT: PASS  the cache and the store both hold k=" + row
                        + "; " + puts + " puts waited for " + waited
                        + " calls to the store"
                : "VERDICT: FAIL  the run did not show what the page says");
    }
}
