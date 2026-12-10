package lab.u04.branch;

import java.util.ArrayList;
import java.util.List;
import java.util.function.Supplier;
import services.Cache;
import services.CacheBuilder;
import strategies.EvictionPolicy;

/**
 * A BRANCH, not the product: striping. N whole caches, each with its own lock; a
 * key always goes to the same one. Two threads on different stripes do not wait
 * for each other. Everything the cache held ONCE is now held N times: the capacity,
 * the rule's order, the expiry heap, the sweeper.
 */
public final class StripedCache<K, V> {
    private final List<Cache<K, V>> stripes = new ArrayList<>();

    public StripedCache(int capacity, int count,
            Supplier<EvictionPolicy<K, V>> rule) {
        for (int i = 0; i < count; i++) {
            // the capacity is split: no stripe can know how full the others are
            stripes.add(new CacheBuilder<K, V>().capacity(capacity / count)
                    .policy(rule).build());
        }
    }

    /**
     * The stripe of a key. A real one would spread the hash first; this one does
     * not, so that a run can choose its stripes: an Integer key k is in stripe
     * k % count.
     */
    private Cache<K, V> stripe(K key) {
        return stripes.get(Math.floorMod(key.hashCode(), stripes.size()));
    }

    public V get(K key) {
        return stripe(key).get(key);
    }

    public void put(K key, V value) {
        stripe(key).put(key, value);
    }

    /** N locks, one after another: a sum of N moments, never one moment. */
    public int size() {
        int total = 0;
        for (Cache<K, V> stripe : stripes) total += stripe.size();
        return total;
    }

    /** N orders laid end to end. There is no one order to give. */
    public List<K> keys() {
        List<K> keys = new ArrayList<>();
        for (Cache<K, V> stripe : stripes) keys.addAll(stripe.keys());
        return keys;
    }
}
