package lab.u08.drivers;

import lab.u08.steps.Gate;

/**
 * The wrong version beside the finished one, on the same forced interleaving:
 * writer-1 is inside the store with k=1 when writer-2 puts k=2. The wrong
 * version is step 2's cache (lab/u08/steps/s2/Cache.java): it calls the store
 * after unlocking, each writer for itself. The finished one is services.Cache.
 */
public final class WrongRun {
    public static void main(String[] args) {
        Gate wrongStore = new Gate("1");
        lab.u08.steps.s2.Cache<String, String> wrong =
                new lab.u08.steps.s2.CacheBuilder<String, String>()
                        .capacity(2).store(wrongStore).build();
        wrongStore.force(() -> wrong.put("k", "1"), () -> wrong.put("k", "2"));
        String wrongCache = wrong.peek("k");
        String wrongRow = wrongStore.rows().get("k");
        System.out.println("call the store after unlocking (step 2)");
        System.out.println("  the cache holds k=" + wrongCache
                + "   the store was written " + wrongStore.order
                + "   it holds k=" + wrongRow);
        wrong.put("x", "8");
        wrong.put("y", "9");
        System.out.println("  after k is evicted and read again: get k -> "
                + wrong.get("k") + "   the older write has won");

        Gate store = new Gate("1");
        services.Cache<String, String> cache =
                new services.CacheBuilder<String, String>()
                        .capacity(2).store(store).build();
        store.force(() -> cache.put("k", "1"), () -> cache.put("k", "2"));
        String held = cache.peek("k");
        String row = store.rows().get("k");
        System.out.println("queue under the lock, one flusher (this stage)");
        System.out.println("  the cache holds k=" + held
                + "   the store was written " + store.order
                + "   it holds k=" + row);
        cache.invalidate("k");
        System.out.println("  after the entry leaves and is read again: get k -> "
                + cache.get("k"));

        boolean shown = "2".equals(wrongCache) && "1".equals(wrongRow)
                && "2".equals(held) && "2".equals(row);
        System.out.println(shown
                ? "VERDICT: PASS  wrong: cache k=" + wrongCache + ", store k="
                        + wrongRow + "; this stage: cache k=" + held
                        + ", store k=" + row
                : "VERDICT: FAIL  the two versions did not differ as the page "
                        + "says");
    }
}
