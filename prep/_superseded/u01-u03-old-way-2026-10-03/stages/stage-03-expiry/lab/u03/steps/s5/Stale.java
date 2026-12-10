package lab.u03.steps.s5;

import services.Cache;
import strategies.AfterWrite;
import strategies.LruPolicy;

/**
 * A key is put again before its first deadline. The heap still holds the pair of
 * the first put. run-all.sh runs this on the finished cache and on the wrong one
 * in lab/u03/wrong, which believes every pair it takes off the heap.
 */
public class Stale {
    static long now = 0;

    static void show(String what, Cache<String, Integer> cache) {
        System.out.printf("tick %d  %-22s deadlines %-10s heap %s%n", now, what,
            cache.audit().get("deadlines"), cache.audit().get("heap"));
    }

    public static void main(String[] args) {
        Cache<String, Integer> cache = new Cache<>(3, new LruPolicy<>(), () -> now, 0,
            new AfterWrite());
        cache.put("A", 1, 5);
        show("put(A, 1) for 5", cache);
        now = 3;
        cache.put("A", 2, 100);
        show("put(A, 2) for 100", cache);
        now = 6;
        cache.put("B", 9);
        show("put(B, 9)", cache);
        Integer got = cache.get("A");
        System.out.println("tick 6  get(A) = " + got
            + "      A was due to live until tick 103");
        if (args[0].equals("lost")) {
            System.out.println("VERDICT: " + (got == null
                ? "PASS the pair of the first put removed the value of the second"
                : "FAIL A was expected to be lost and was kept"));
        } else {
            System.out.println("VERDICT: " + (got != null
                ? "PASS the stale pair removed nothing, and A kept its value"
                : "FAIL A was lost to a stale pair"));
        }
    }
}
