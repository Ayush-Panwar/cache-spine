package lab.u01.steps.s7;

import java.util.function.Supplier;

/** Runs step 7: three bad inputs on step 6, which takes them, then on step 7. */
public final class Run {
    private static int quiet;
    private static int refused;

    public static void main(String[] args) {
        System.out.println("step 6, which refuses nothing");
        for (int capacity : new int[] {0, -1}) {
            lab.u01.steps.s6.Cache<String, Integer> cache =
                    new lab.u01.steps.s6.Cache<>(capacity);
            cache.put("a", 1);
            Integer a = cache.get("a");
            System.out.println("  capacity " + capacity + ": put a=1, get a -> " + a
                    + ", size " + cache.size());
            if (a == null && cache.size() == 0) quiet++;
        }
        lab.u01.steps.s6.Cache<String, Integer> two = new lab.u01.steps.s6.Cache<>(2);
        two.put("a", null);
        System.out.println("  capacity 2: put a=null, get a -> " + two.get("a")
                + ", size " + two.size());
        if (two.get("a") == null && two.size() == 1) quiet++;
        two.put(null, 1);
        System.out.println("  capacity 2: put null=1, get null -> " + two.get(null)
                + ", size " + two.size());

        System.out.println();
        System.out.println("step 7, the same inputs");
        attempt("new Cache(0)   ", () -> new Cache<String, Integer>(0));
        attempt("new Cache(-1)  ", () -> new Cache<String, Integer>(-1));
        Cache<String, Integer> cache = new Cache<>(2);
        attempt("put a=null     ", () -> {
            cache.put("a", null);
            return null;
        });
        attempt("put null=1     ", () -> {
            cache.put(null, 1);
            return null;
        });
        System.out.println("  after the refused puts: size " + cache.size());

        boolean shown = quiet == 3 && refused == 4 && cache.size() == 0;
        System.out.println(shown
                ? "VERDICT: PASS  step 6 took 3 bad inputs without a word, step 7 "
                        + "refused all 4 and stored nothing"
                : "VERDICT: FAIL  step 7 did not behave as the page says");
    }

    private static void attempt(String what, Supplier<Object> action) {
        try {
            action.get();
            System.out.println("  " + what + " accepted");
        } catch (IllegalArgumentException e) {
            refused++;
            System.out.println("  " + what + " refused: " + e.getMessage());
        }
    }
}
