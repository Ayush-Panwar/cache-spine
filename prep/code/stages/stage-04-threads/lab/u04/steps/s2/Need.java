package lab.u04.steps.s2;

import lab.u04.steps.Schedules;

/**
 * What step 2's cache cannot do. Each call is safe; two calls in a row are not one
 * step. The caller writes "store it only if nobody has" as a get and then a put.
 */
public final class Need {
    public static void main(String[] args) throws Exception {
        Cache<String, Integer> cache = new Cache<>(4);
        int stored = Schedules.checkThenAct(cache::get, cache::put);
        System.out.println(stored == 2
                ? "VERDICT: PASS  reproduced: 2 threads each stored a value under "
                        + "\"only if absent\""
                : "VERDICT: FAIL  " + stored + " threads stored; the page says 2");
    }
}
