package lab.u02.steps.s4;

import java.util.List;
import services.Cache;
import strategies.EvictionPolicy;
import strategies.FifoPolicy;
import strategies.LruPolicy;

/** Step 4, after the change: the seam says read and write apart. Same two scripts. */
public class After {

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

    /** The asked-for rule that also prints every call the cache makes to it. */
    static class Told extends LrmPolicy<String> {
        @Override
        public void onInsert(String key) {
            System.out.println("onInsert(" + key + ")");
            super.onInsert(key);
        }

        @Override
        public void onRead(String key) {
            System.out.println("onRead(" + key + ")");
            super.onRead(key);
        }

        @Override
        public void onWrite(String key) {
            System.out.println("onWrite(" + key + ")");
            super.onWrite(key);
        }
    }

    public static void main(String[] args) {
        System.out.println("script 1: put A, B, C; get(A);     put D    wanted: A leaves");
        System.out.println("script 2: put A, B, C; put(A, 10); put D    wanted: B leaves");
        System.out.println();
        System.out.println("rule    script 1   script 2");
        String l1 = whoLeft(new LruPolicy<>(), 1), l2 = whoLeft(new LruPolicy<>(), 2);
        String f1 = whoLeft(new FifoPolicy<>(), 1), f2 = whoLeft(new FifoPolicy<>(), 2);
        String m1 = whoLeft(new LrmPolicy<>(), 1), m2 = whoLeft(new LrmPolicy<>(), 2);
        System.out.println("lru     " + l1 + "          " + l2);
        System.out.println("fifo    " + f1 + "          " + f2);
        System.out.println("lrm     " + m1 + "          " + m2);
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
        boolean same = (l1 + l2 + f1 + f2).equals("BBAA");
        System.out.println("VERDICT: " + ((m1 + m2).equals("AB") && same ? "PASS" : "FAIL")
            + " the new rule gives " + m1 + " then " + m2
            + "; lru and fifo answer as they did before the change");
    }
}
