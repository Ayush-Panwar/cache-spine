package lab.u01.steps.s2;

/** Runs step 2: the size is held, and the wrong entry leaves. */
public final class Run {
    public static void main(String[] args) {
        Cache<String, Integer> cache = new Cache<>(2);
        cache.put("a", 1);
        cache.put("b", 2);
        System.out.println("capacity 2");
        System.out.println("put a=1, put b=2      size " + cache.size());
        System.out.println("get a -> " + cache.get("a") + "            a was just used");
        cache.put("c", 3);
        System.out.println("put c=3               size " + cache.size());
        Integer a = cache.get("a");
        Integer b = cache.get("b");
        Integer c = cache.get("c");
        System.out.println("get a -> " + a);
        System.out.println("get b -> " + b);
        System.out.println("get c -> " + c);

        boolean shown = cache.size() == 2 && a == null && b != null;
        System.out.println(shown
                ? "VERDICT: PASS  the size held at 2, and the entry that left was a, "
                        + "the one just read"
                : "VERDICT: FAIL  step 2 did not behave as the page says");
    }
}
