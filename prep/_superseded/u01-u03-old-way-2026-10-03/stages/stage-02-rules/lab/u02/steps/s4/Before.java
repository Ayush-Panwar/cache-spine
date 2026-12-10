package lab.u02.steps.s4;

import java.util.List;
import services.Cache;
import strategies.EvictionPolicy;
import strategies.FifoPolicy;
import strategies.LruPolicy;

/**
 * Step 4, before the change. A rule is asked for that the seam of step 2 cannot
 * carry: "the key WRITTEN longest ago leaves; a read does not count".
 */
public class Before {

    /** Script 1 reads A before D arrives. Script 2 writes A again before D arrives. */
    static String whoLeft(EvictionPolicy<String> rule, int script) {
        Cache<String, Integer> cache = new Cache<>(3, rule);
        cache.put("A", 1);
        cache.put("B", 2);
        cache.put("C", 3);
        if (script == 1) cache.get("A");
        else cache.put("A", 10);
        cache.put("D", 4);
        List<?> held = (List<?>) cache.audit().get("mapKeys");
        for (String k : new String[] {"A", "B", "C"}) {
            if (!held.contains(k)) return k;
        }
        return "nobody";
    }

    /** An LRU rule that also prints every call the cache makes to it. */
    static class Told extends LruPolicy<String> {
        @Override
        public void onInsert(String key) {
            System.out.println("onInsert(" + key + ")");
            super.onInsert(key);
        }

        @Override
        public void onUse(String key) {
            System.out.println("onUse(" + key + ")");
            super.onUse(key);
        }
    }

    public static void main(String[] args) {
        System.out.println("asked for: the key written longest ago leaves; a read "
            + "does not count");
        System.out.println("script 1: put A, B, C; get(A);     put D    wanted: A leaves");
        System.out.println("script 2: put A, B, C; put(A, 10); put D    wanted: B leaves");
        System.out.println();
        System.out.println("rule    script 1   script 2");
        String l1 = whoLeft(new LruPolicy<>(), 1), l2 = whoLeft(new LruPolicy<>(), 2);
        String f1 = whoLeft(new FifoPolicy<>(), 1), f2 = whoLeft(new FifoPolicy<>(), 2);
        System.out.println("lru     " + l1 + "          " + l2);
        System.out.println("fifo    " + f1 + "          " + f2);
        System.out.println();
        System.out.println("what a rule is told, call by call:");
        Cache<String, Integer> cache = new Cache<>(3, new Told());
        System.out.print("  put(A, 1)     ");
        cache.put("A", 1);
        System.out.print("  get(A)        ");
        cache.get("A");
        System.out.print("  put(A, 10)    ");
        cache.put("A", 10);
        System.out.println();
        boolean neither = !(l1 + l2).equals("AB") && !(f1 + f2).equals("AB");
        System.out.println("VERDICT: " + (neither ? "PASS" : "FAIL")
            + " neither rule gives A then B; a read and a write reach the rule as "
            + "the same call");
    }
}
