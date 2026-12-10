package lab.u03.steps.s5;

import java.util.List;
import java.util.TreeSet;
import services.Cache;
import strategies.AfterWrite;
import strategies.LruPolicy;

/** The finished cache: a write first clears what the heap says is due. */
public class After {
    static long now = 0;

    static int pairs(Cache<?, ?> cache) {
        return ((List<?>) cache.audit().get("heap")).size();
    }

    public static void main(String[] args) {
        Cache<String, Integer> cache = new Cache<>(3, new LruPolicy<>(), () -> now, 0,
            new AfterWrite());
        cache.put("C", 3);
        cache.put("A", 1, 5);
        cache.put("B", 2, 5);
        now = 6;
        System.out.println("capacity 3. put C (never expires), A and B (time to live 5)."
            + " It is tick 6.");
        System.out.println("the heap, earliest first: " + cache.audit().get("heap"));
        cache.put("D", 4);
        System.out.println("put D. The cache holds:   "
            + new TreeSet<>((List<?>) cache.audit().get("mapKeys")));
        Integer live = cache.get("C");
        System.out.println("get(C) = " + live);

        System.out.println();
        now = 0;
        Cache<Integer, Integer> big = new Cache<>(1000, new LruPolicy<>(), () -> now, 0,
            new AfterWrite());
        for (int k = 0; k < 1000; k++) big.put(k, k, k < 3 ? 5 : 0);
        now = 6;
        int before = pairs(big);
        int left = big.sweep(Integer.MAX_VALUE);
        System.out.println("1000 entries held, 3 of them with a time to live of 5."
            + " It is tick 6.");
        System.out.println("a loop over the map would look at: " + 1000 + " entries");
        System.out.println("the heap held " + before + " pairs; the sweep took "
            + (before - pairs(big)) + " of them and removed " + left + " entries");
        System.out.println("VERDICT: " + (live != null && left == 3 && before - pairs(big) == 3
            ? "PASS the expired left first, C stayed, and the sweep took 3 pairs"
            : "FAIL C was lost, or the sweep did not take exactly 3 pairs"));
    }
}
