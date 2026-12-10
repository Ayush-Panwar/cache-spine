package lab.u04.steps.s3;

import lab.u04.steps.Schedules;

/**
 * What step 3's cache cannot do: a new value that depends on the old one. The
 * caller writes a counter as a get and then a put.
 */
public final class Need {
    public static void main(String[] args) throws Exception {
        Cache<String, Integer> cache = new Cache<>(4);
        int n = Schedules.lostUpdate(cache::get, cache::put);
        System.out.println(n == 1
                ? "VERDICT: PASS  reproduced: 2 increments, the counter says 1; one "
                        + "update is lost"
                : "VERDICT: FAIL  the counter says " + n + "; the page says 1");
    }
}
