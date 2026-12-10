package lab.u04.steps.s4;

import lab.u04.steps.Schedules;

/**
 * Step 4. compute: the caller's function runs outside the lock, and the result is
 * stored only if nobody wrote the key in between. The two-cache schedule that
 * deadlocks the wrong version, a put forced into the middle, and a counter.
 */
public final class Run {
    public static void main(String[] args) throws Exception {
        Cache<String, Integer> x = new Cache<>(4);
        Cache<String, Integer> y = new Cache<>(4);
        x.put("x", 0);
        y.put("y", 0);
        boolean returned = Schedules.crossed(x::compute, x::get, y::compute, y::get);
        Cache<String, Integer> cache = new Cache<>(4);
        boolean again = Schedules.overtaken(cache::compute, cache::put, cache::get);
        int count = Schedules.counter(cache::compute, cache::put, cache::get);
        System.out.println(returned && again && count == 16_000
                ? "VERDICT: PASS  no deadlock; the overtaken function ran again; "
                        + "16000 of 16000 increments kept"
                : "VERDICT: FAIL  compute did not behave as the page says");
    }
}
