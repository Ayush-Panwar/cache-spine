package lab.u01.steps.s1;

/** Runs step 1: it answers, a miss is null, and nothing ever leaves. */
public final class Run {
    public static void main(String[] args) {
        Cache<String, Integer> cache = new Cache<>();
        cache.put("a", 1);
        cache.put("b", 2);
        System.out.println("put a=1, put b=2");
        System.out.println("get a -> " + cache.get("a"));
        System.out.println("get z -> " + cache.get("z") + "      a miss");
        System.out.println("size " + cache.size());

        Cache<Integer, Integer> big = new Cache<>();
        int puts = 1_000_000;
        for (int i = 0; i < puts; i++) big.put(i, i);
        System.out.printf("after %,d puts of different keys: size %,d%n", puts,
                big.size());

        boolean shown = cache.get("z") == null && big.size() == puts;
        System.out.println(shown
                ? "VERDICT: PASS  a miss is null, and all " + puts
                        + " keys are still held: nothing ever leaves"
                : "VERDICT: FAIL  step 1 did not behave as the page says");
    }
}
