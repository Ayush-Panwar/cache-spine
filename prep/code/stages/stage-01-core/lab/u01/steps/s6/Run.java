package lab.u01.steps.s6;

import java.util.List;

/** Runs step 6: the list is a class of its own, and nothing a caller sees has moved. */
public final class Run {
    public static void main(String[] args) {
        Cache<String, Integer> cache = new Cache<>(2);
        cache.put("a", 1);
        cache.put("b", 2);
        System.out.println("capacity 2");
        System.out.println("put a=1, put b=2      keys " + cache.keys());
        System.out.println("get a -> " + cache.get("a") + "            keys "
                + cache.keys());
        cache.put("c", 3);
        System.out.println("put c=3               keys " + cache.keys());
        Integer a = cache.get("a");
        Integer b = cache.get("b");
        System.out.println("get a -> " + a);
        System.out.println("get b -> " + b);

        System.out.println();
        System.out.println("capacity 1: every put empties the list and fills it again");
        Cache<String, Integer> one = new Cache<>(1);
        one.put("a", 1);
        one.put("b", 2);
        one.put("c", 3);
        List<String> left = one.keys();
        System.out.println("put a=1, put b=2, put c=3      keys " + left);
        System.out.println("get c -> " + one.get("c") + "                       keys "
                + one.keys());

        boolean shown = a != null && b == null && left.equals(List.of("c"));
        System.out.println(shown
                ? "VERDICT: PASS  the same answers as step 5, at capacity 2 and at "
                        + "capacity 1"
                : "VERDICT: FAIL  step 6 did not behave as the page says");
    }
}
