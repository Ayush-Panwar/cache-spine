package lab.u07.steps.s1;

import java.util.Map;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Step 1. Unit six's cache, where the caller loads by hand at every place it reads;
 * then this step's cache, which is handed a loader and calls it on a miss. One
 * thread. Run from the stage root.
 */
public final class Run {
    private static final Map<String, String> DATABASE =
            Map.of("a", "A, from the database", "b", "B, from the database");

    public static void main(String[] args) {
        AtomicInteger reads = new AtomicInteger();
        lab.u07.steps.s0.Cache<String, String> plain =
                new lab.u07.steps.s0.CacheBuilder<String, String>()
                        .capacity(10).build();
        System.out.println("unit six's cache: every place that reads loads by hand");
        for (int place = 1; place <= 3; place++) {
            String value = plain.get("a");
            String how = "a hit";
            if (value == null) {
                reads.incrementAndGet();
                value = DATABASE.get("a");
                plain.put("a", value);
                how = "null, so the caller read the database and put the value";
            }
            System.out.println("  place " + place + ": get a -> " + how);
        }
        int byHand = reads.get();
        System.out.println("  database reads: " + byHand
                + "; places that had to carry the four lines: 3");

        AtomicInteger calls = new AtomicInteger();
        Cache<String, String> cache = new CacheBuilder<String, String>()
                .capacity(10)
                .loader(key -> {
                    calls.incrementAndGet();
                    return DATABASE.get(key);
                })
                .build();
        System.out.println("this step's cache: the builder is handed a loader");
        String first = cache.get("a");
        String second = cache.get("a");
        String third = cache.get("a");
        int forOneKey = calls.get();
        System.out.println("  get a -> " + first);
        System.out.println("  get a -> " + second);
        System.out.println("  get a -> " + third);
        System.out.println("  loader calls: " + forOneKey + "; hits "
                + cache.stats().hits + ", misses " + cache.stats().misses);
        String other = cache.get("b");
        System.out.println("  get b -> " + other + "; loader calls: " + calls.get());

        Cache<String, String> none = new CacheBuilder<String, String>()
                .capacity(10).build();
        String miss = none.get("a");
        System.out.println("  with no loader set: get a -> " + miss);

        boolean right = byHand == 1 && forOneKey == 1 && calls.get() == 2
                && "A, from the database".equals(third) && miss == null;
        System.out.println(right
                ? "VERDICT: PASS  3 gets of one key called the loader 1 time; with"
                + " no loader a miss is null"
                : "VERDICT: FAIL  the loader was not called once per missing key");
    }
}
