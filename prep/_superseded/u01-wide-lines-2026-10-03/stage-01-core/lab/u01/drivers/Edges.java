package lab.u01.drivers;

import services.Cache;

/**
 * The edges of the core: first on step 6, which refuses nothing, then on the finished
 * cache. Writes lab/u01/runs/edges.txt.
 */
public final class Edges {
    private static int asListed;
    private static int checked;

    public static void main(String[] args) {
        System.out.println("step 6, which refuses nothing");
        try {
            new lab.u01.steps.s6.Cache<String, Integer>(0).put("a", 1);
            expect("capacity 0, put a=1", "no error", false);
        } catch (NullPointerException thrown) {
            expect("capacity 0, put a=1", "threw NullPointerException", true);
        }
        lab.u01.steps.s6.Cache<Integer, Integer> minus = new lab.u01.steps.s6.Cache<>(-1);
        for (int i = 0; i < 5; i++) minus.put(i, i);
        expect("capacity -1, five puts", "size " + minus.size(), minus.size() == 5);
        lab.u01.steps.s6.Cache<String, Integer> holes = new lab.u01.steps.s6.Cache<>(2);
        holes.put("a", null);
        expect("put a=null, then get a", "-> " + holes.get("a") + ", size " + holes.size(),
            holes.get("a") == null && holes.size() == 1);

        System.out.println();
        System.out.println("the finished cache");
        expect("new Cache(0)", refusal(() -> new Cache<String, Integer>(0)), refused);
        expect("new Cache(-1)", refusal(() -> new Cache<String, Integer>(-1)), refused);
        Cache<String, Integer> cache = new Cache<>(2);
        cache.put("a", 1);
        cache.put("b", 2);
        expect("put(null, 1)", refusal(() -> cache.put(null, 1)), refused);
        expect("put(\"c\", null)", refusal(() -> cache.put("c", null)), refused);
        expect("keys after the two refused puts", "" + cache.keys(),
            cache.keys().toString().equals("[a, b]"));
        expect("get(\"zz\"), never put", "-> " + cache.get("zz"), cache.get("zz") == null);
        expect("get(null)", "-> " + cache.get(null), cache.get(null) == null);
        expect("keys after the two misses", "" + cache.keys(),
            cache.keys().toString().equals("[a, b]"));
        Cache<String, Integer> one = new Cache<>(1);
        one.put("a", 1);
        one.put("b", 2);
        expect("capacity 1: put a=1, put b=2", "keys " + one.keys() + ", get a -> "
            + one.get("a"), one.keys().toString().equals("[b]"));

        System.out.println("VERDICT: " + (asListed == checked ? "PASS" : "FAIL")
            + "  " + asListed + " of " + checked + " edges behaved as listed");
    }

    private static boolean refused;

    private static String refusal(Runnable call) {
        try {
            call.run();
            refused = false;
            return "accepted";
        } catch (IllegalArgumentException thrown) {
            refused = true;
            return "refused: " + thrown.getMessage();
        }
    }

    private static void expect(String what, String got, boolean right) {
        checked++;
        if (right) asListed++;
        System.out.printf("  %-34s %s%s%n", what, got, right ? "" : "   <-- not as listed");
    }
}
