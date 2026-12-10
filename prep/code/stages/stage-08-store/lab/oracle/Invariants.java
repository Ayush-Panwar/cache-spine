package lab.oracle;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import models.Audit;

/**
 * The invariant sheet. One method reads one audit and returns every rule it finds
 * broken.
 * A rule that needs more than one audit (an exit told once, a refused put that
 * changes nothing)
 * is checked by the oracle, which holds the before and the after.
 */
public final class Invariants {
    private Invariants() {
    }

    public static <K> List<String> check(Audit<K> a) {
        List<String> broken = new ArrayList<>();

        // I1  the map and the rule hold the same keys, each once
        if (a.index.size() != a.order.size() || !new HashSet<>(a.index)
                .equals(new HashSet<>(a.order))) {
            broken.add("I1 the map holds " + a.index + " and the rule holds "
                    + a.order);
        }

        // I2  never more entries than the capacity

        // I3 every live entry that expires has a heap pair no later than its
        // deadline
        for (Map.Entry<K, Long> e : a.deadlines.entrySet()) {
            Long pair = a.heap.get(e.getKey());
            if (pair == null || pair > e.getValue()) {
                broken.add("I3 " + e.getKey() + " expires at " + e.getValue()
                        + ", earliest heap pair " + pair);
            }
        }

        // I8  the counters add up: every key ever inserted is live or has left
        if (a.stats.inserts != a.index.size() + a.stats.left()) {
            broken.add("I8 inserts " + a.stats.inserts + " != live "
                    + a.index.size() + " + left " + a.stats.left());
        }

        // I9 the weight is the sum of the live weights, and within the budget (this
        // is I2 in bytes)
        long sum = 0;
        for (int w : a.weights.values()) sum += w;
        if (sum != a.weight) {
            broken.add("I9 weight says " + a.weight + ", the entries add up to "
                    + sum);
        }
        if (a.weight > a.capacity) {
            broken.add("I9 weight " + a.weight + " over the budget " + a.capacity);
        }

        // I12 an entry not yet in the store has its write waiting in the queue
        if (!a.dirty.isEmpty() && a.queued == 0) {
            broken.add("I12 " + a.dirty + " not in the store, and no write is "
                    + "queued");
        }

        return broken;
    }
}
