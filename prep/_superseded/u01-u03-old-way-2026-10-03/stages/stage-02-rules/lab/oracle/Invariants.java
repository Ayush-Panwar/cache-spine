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
        return null;
    }
}
