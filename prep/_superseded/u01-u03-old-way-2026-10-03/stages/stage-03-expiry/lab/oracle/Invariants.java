package lab.oracle;

import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * The invariant sheet: what must be true of the cache after EVERY operation.
 * It reads only what audit() hands over. Each later stage adds its own lines here.
 *
 *   I1  the map and the rule hold the same keys, each key once
 *       (stage 2: whichever rule it is, and straight after the rule is changed)
 *   I2  the size is at most the capacity
 *   I3  (stage 3) every held entry that has a deadline has a pair in the heap
 *       with that key and that deadline
 *   I4  (stage 3) no expired entry is ever returned by get
 */
public class Invariants {

    /** Null when every line holds; otherwise the first broken line, and how. */
    public static String check(Map<String, Object> audit) {
        int capacity = (Integer) audit.get("capacity");
        List<?> mapKeys = (List<?>) audit.get("mapKeys");
        List<?> ruleKeys = (List<?>) audit.get("listKeys");

        Set<Object> inMap = new HashSet<>(mapKeys);
        Set<Object> inRule = new HashSet<>(ruleKeys);
        if (inRule.size() != ruleKeys.size()) {
            return "I1 broken: the rule holds a key twice: " + ruleKeys;
        }
        if (!inMap.equals(inRule)) {
            return "I1 broken: the map holds " + mapKeys + " and the rule holds "
                + ruleKeys;
        }
        if (mapKeys.size() > capacity) {
            return "I2 broken: " + mapKeys.size() + " entries in a capacity of "
                + capacity;
        }
        // A cache of an earlier stage has no deadlines; then I3 has nothing to say.
        Map<?, ?> deadlines = (Map<?, ?>) audit.get("deadlines");
        List<?> heap = (List<?>) audit.get("heap");
        if (deadlines != null && heap != null) {
            Set<Object> pairs = new HashSet<>(heap);
            for (Map.Entry<?, ?> held : deadlines.entrySet()) {
                String pair = held.getValue() + ":" + held.getKey();
                if (!pairs.contains(pair)) {
                    return "I3 broken: " + held.getKey() + " expires at "
                        + held.getValue() + " and the heap has no such pair";
                }
            }
        }
        return null;
    }

    /**
     * I4, asked around one get. `before` is audit() taken just before the call.
     * Null when it holds; otherwise what was returned that should not have been.
     */
    public static String checkGet(Map<String, Object> before, Object key,
            Object returned) {
        Map<?, ?> deadlines = (Map<?, ?>) before.get("deadlines");
        if (returned == null || deadlines == null) return null;
        Long deadline = (Long) deadlines.get(key);
        long now = (Long) before.get("now");
        if (deadline != null && now >= deadline) {
            return "I4 broken: get(" + key + ") returned " + returned + " at tick "
                + now + ", and the entry expired at " + deadline;
        }
        return null;
    }
}
