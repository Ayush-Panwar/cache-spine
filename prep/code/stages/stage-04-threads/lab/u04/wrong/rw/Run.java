package lab.u04.wrong.rw;

import lab.u04.steps.Gate;
import lab.u04.steps.Schedules;
import strategies.LruPolicy;

/**
 * The wrong lock: a read-write lock, with get under the shared read lock. Two
 * reads of a least-recently-used cache at once.
 */
public final class Run {
    public static void main(String[] args) throws Exception {
        Gate gate = new Gate();
        Cache<String, Integer> cache = new CacheBuilder<String, Integer>()
                .capacity(3).policy(() -> gate.rule(new LruPolicy<>())).build();
        int most = Schedules.twoReaders(gate, cache::put, cache::get);
        System.out.println(most == 2
                ? "VERDICT: PASS  reproduced: under the read lock 2 threads were "
                        + "inside the rule's list at once"
                : "VERDICT: FAIL  " + most + " inside at once; the page says 2");
    }
}
