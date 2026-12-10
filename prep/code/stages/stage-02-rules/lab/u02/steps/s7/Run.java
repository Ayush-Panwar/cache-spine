package lab.u02.steps.s7;

import lab.u02.steps.s2.EvictionPolicy;
import lab.u02.steps.s3.Cache;

/**
 * Step 7. A rule by its name. The names here are plain strings, as they would come
 * from a configuration file or a command line; nothing in this file names a rule's
 * class.
 */
public final class Run {
    public static void main(String[] args) {
        String[] asked = {"LRU", "LFU", "FIFO", "CLOCK", "lfu"};
        int built = 0;
        System.out.println("capacity 2: put a, put b, get a, get a, get b, put c");
        for (String name : asked) {
            EvictionPolicy<String, Integer> rule = Policies.byName(name);
            Cache<String, Integer> cache = new Cache<>(2, rule);
            cache.put("a", 1);
            cache.put("b", 2);
            cache.get("a");
            cache.get("a");
            cache.get("b");
            cache.put("c", 3);
            String left = cache.get("a") == null ? "a" : "b";
            System.out.printf("  %-8s -> %-12s evicted %s%n", "\"" + name + "\"",
                    rule.getClass().getSimpleName(), left);
            built++;
        }
        String refusal = null;
        try {
            Policies.byName("NEWEST");
        } catch (IllegalArgumentException refused) {
            refusal = refused.getMessage();
        }
        System.out.println("  \"NEWEST\" -> refused: " + refusal);
        boolean right = built == asked.length && refusal != null;
        System.out.println(right
                ? "VERDICT: PASS  " + built + " names gave a rule, 1 name was refused"
                : "VERDICT: FAIL  a name that is not a rule was accepted");
    }
}
