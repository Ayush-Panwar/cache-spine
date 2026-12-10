package lab.oracle;

import java.util.HashSet;
import java.util.Set;
import models.Audit;
import services.Cache;

/**
 * The invariant sheet: what must be true of the cache after EVERY operation.
 * Each later stage adds its lines here.
 *
 *   I1  index = rule    the index and the rule hold the same keys, the same count
 *   I2  size at most capacity
 */
public final class Invariants {
    private Invariants() { }

    /** The first line of the sheet that is broken, in words; null when all hold. */
    public static <K, V> String firstBroken(Cache<K, V> cache) {
        Audit<K> audit = cache.audit();

        Set<K> index = new HashSet<>(audit.indexKeys());
        Set<K> rule = new HashSet<>(audit.ruleKeysColdFirst());
        int ordered = audit.ruleKeysColdFirst().size();
        boolean sameCount = audit.indexKeys().size() == ordered
            && rule.size() == ordered
            && cache.size() == ordered;
        if (!sameCount || !index.equals(rule)) {
            return "I1 index = rule: the index holds " + audit.indexKeys()
                + " (size " + cache.size() + ") and the rule orders "
                + audit.ruleKeysColdFirst();
        }

        if (cache.size() > audit.capacity()) {
            return "I2 size at most capacity: size " + cache.size()
                + ", capacity " + audit.capacity();
        }
        return null;
    }
}
