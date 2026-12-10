package lab.oracle;

import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * The invariant sheet: what must be true of the cache after EVERY operation.
 * It reads only what audit() hands over. Each later stage adds its own lines here.
 *
 *   I1  the map and the list hold the same keys, each key once
 *   I2  the size is at most the capacity
 */
public class Invariants {

    /** Null when every line holds; otherwise the first broken line, and how. */
    public static String check(Map<String, Object> audit) {
        int capacity = (Integer) audit.get("capacity");
        List<?> mapKeys = (List<?>) audit.get("mapKeys");
        List<?> listKeys = (List<?>) audit.get("listKeys");

        Set<Object> inMap = new HashSet<>(mapKeys);
        Set<Object> inList = new HashSet<>(listKeys);
        if (inList.size() != listKeys.size()) {
            return "I1 broken: a key is in the list twice: " + listKeys;
        }
        if (!inMap.equals(inList)) {
            return "I1 broken: the map holds " + mapKeys + " and the list holds "
                + listKeys;
        }
        if (mapKeys.size() > capacity) {
            return "I2 broken: " + mapKeys.size() + " entries in a capacity of "
                + capacity;
        }
        return null;
    }
}
