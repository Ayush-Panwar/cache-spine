package lab.u07.drivers;

import java.util.concurrent.atomic.AtomicInteger;
import services.Cache;
import services.CacheBuilder;

/**
 * The loader against the byte budget of unit six, on the finished cache. A budget
 * of 10, each value weighing its length. A loaded value that fits makes room as a
 * put would. A loaded value heavier than the whole budget is handed to the caller
 * and not kept, and the cache is as it was. One thread. Run from the stage root.
 */
public final class Budget {
    public static void main(String[] args) {
        AtomicInteger calls = new AtomicInteger();
        Cache<String, String> cache = new CacheBuilder<String, String>()
                .capacity(10)
                .weigher((key, value) -> value.length())
                .loader(key -> {
                    calls.incrementAndGet();
                    return key.equals("big") ? "abcdefghijklmnopqrstuvwxyz" : "cccc";
                })
                .build();
        cache.put("a", "aaaa");
        cache.put("b", "bbbb");
        System.out.println("a budget of 10, a value weighs its length; holds "
                + cache.keys() + ", weight " + cache.audit().weight);

        String c = cache.get("c");
        String afterC = cache.keys().toString();
        System.out.println("get c, a miss; the loader returns " + c.length()
                + " characters");
        System.out.println("  holds " + afterC + ", weight "
                + cache.audit().weight + ", evicted "
                + cache.stats().exits(models.RemovalCause.EVICTED));

        String big = cache.get("big");
        String afterBig = cache.keys().toString();
        long rejected = cache.stats().rejected;
        System.out.println("get big, a miss; the loader returns " + big.length()
                + " characters");
        System.out.println("  the caller got " + big.length() + " characters; holds "
                + afterBig + ", weight " + cache.audit().weight + ", refused "
                + rejected);
        cache.get("big");
        System.out.println("get big again: loader calls for big so far "
                + (calls.get() - 1) + ", refused " + cache.stats().rejected
                + ", loads counted " + cache.stats().loads);

        boolean right = afterC.equals("[b, c]") && afterBig.equals("[b, c]")
                && big.length() == 26 && rejected == 1 && calls.get() == 3
                && cache.stats().rejected == 2 && cache.audit().weight == 8;
        System.out.println(right
                ? "VERDICT: PASS  a loaded value of 26 against a budget of 10:"
                + " returned, refused, not kept"
                : "VERDICT: FAIL  the loaded value and the budget did not behave as"
                + " the page says");
    }
}
