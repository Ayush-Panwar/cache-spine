//@file 1
package lab.oracle;

import java.util.ArrayDeque;      //@9
import java.util.ArrayList;
import java.util.Deque;           //@9
import java.util.HashSet;
import java.util.List;
import java.util.Map;             //@3
import java.util.Set;             //@9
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

        // I1  the map and the list hold the same keys, each once      //@1-1
        // I1  the map and the rule hold the same keys, each once      //@2
        if (a.index.size() != a.order.size() || !new HashSet<>(a.index)
                .equals(new HashSet<>(a.order))) {
            broken.add("I1 the map holds " + a.index + " and the list holds "    //@1-1
                    + a.order);    //@1-1
            broken.add("I1 the map holds " + a.index + " and the rule holds "    //@2
                    + a.order);    //@2
        }

        // I2  never more entries than the capacity
        if (a.index.size() > a.capacity) {    //@1-5
            broken.add("I2 " + a.index.size() + " entries, capacity " + a.capacity);    //@1-5
        }    //@1-5

        //@3{
        // I3 every live entry that expires has a heap pair no later than its
        // deadline
        for (Map.Entry<K, Long> e : a.deadlines.entrySet()) {
            Long pair = a.heap.get(e.getKey());
            if (pair == null || pair > e.getValue()) {
                broken.add("I3 " + e.getKey() + " expires at " + e.getValue()
                        + ", earliest heap pair " + pair);
            }
        }
        //@}

        //@5{
        // I8  the counters add up: every key ever inserted is live or has left
        if (a.stats.inserts != a.index.size() + a.stats.left()) {
            broken.add("I8 inserts " + a.stats.inserts + " != live "
                    + a.index.size() + " + left " + a.stats.left());
        }
        //@}

        //@6{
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
        //@}

        //@8{
        // I12 an entry not yet in the store has its write waiting in the queue
        if (!a.dirty.isEmpty() && a.queued == 0) {
            broken.add("I12 " + a.dirty + " not in the store, and no write is "
                    + "queued");
        }
        //@}

        //@9{
        // I14 no cycle among the dependencies I15 every edge joins two live entries
        Set<K> live = new HashSet<>(a.index);
        for (Map.Entry<K, Set<K>> e : a.parents.entrySet()) {
            if (!live.contains(e.getKey())) {
                broken.add("I15 " + e.getKey() + " has dependencies and is not in "
                        + "the cache");
            }
            for (K parent : e.getValue()) {
                if (!live.contains(parent)) {
                    broken.add("I15 " + e.getKey() + " depends on " + parent
                            + ", which is not in the cache");
                }
            }
            if (reaches(a.parents, e.getKey(), e.getKey())) {
                broken.add("I14 " + e.getKey() + " depends on itself");
            }
        }
        //@}

        //@12{
        // I20 (half of it) a pinned entry is a live entry
        for (K key : a.pinned) {
            if (!a.index.contains(key)) {
                broken.add("I20 " + key + " is pinned and is not in the cache");
            }
        }
        //@}
        return broken;
    }

    //@9{
    private static <K> boolean reaches(Map<K, Set<K>> parents, K from, K target) {
        Deque<K> stack = new ArrayDeque<>();
        Set<K> seen = new HashSet<>();
        stack.push(from);
        while (!stack.isEmpty()) {
            for (K parent : parents.getOrDefault(stack.pop(), Set.of())) {
                if (parent.equals(target)) return true;
                if (seen.add(parent)) stack.push(parent);
            }
        }
        return false;
    }
    //@}
}
