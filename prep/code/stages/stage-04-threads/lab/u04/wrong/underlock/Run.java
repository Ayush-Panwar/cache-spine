package lab.u04.wrong.underlock;

import lab.u04.steps.Schedules;

/**
 * The wrong compute: the caller's function is called while the lock is held. Two
 * caches, and two functions that each read the other cache.
 */
public final class Run {
    public static void main(String[] args) throws Exception {
        Cache<String, Integer> x = new Cache<>(4);
        Cache<String, Integer> y = new Cache<>(4);
        x.put("x", 0);
        y.put("y", 0);
        boolean returned = Schedules.crossed(x::compute, x::get, y::compute, y::get);
        System.out.println(!returned
                ? "VERDICT: PASS  reproduced: the function under the lock "
                        + "deadlocks; the JVM reports it"
                : "VERDICT: FAIL  the wrong version did not deadlock");
    }
}
