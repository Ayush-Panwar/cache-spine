package strategies;

import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;

/**
 * Least frequently used: the key used the fewest times leaves. When several keys
 * share the lowest count, the one used longest ago leaves.
 */
public class LfuPolicy<K> implements EvictionPolicy<K> {
    private final Map<K, Integer> counts = new HashMap<>();
    // For each count, the keys that have it. The least recently used is first.
    private final Map<Integer, LinkedHashSet<K>> buckets = new HashMap<>();
    private int lowest = 0;   // the smallest count any key has

    @Override
    public void onInsert(K key) {
        counts.put(key, 1);
        bucket(1).add(key);
        lowest = 1;
    }

    @Override
    public void onRead(K key) {
        bump(key);
    }

    @Override
    public void onWrite(K key) {
        bump(key);
    }

    @Override
    public K evict() {
        if (!buckets.containsKey(lowest)) {
            // A removal emptied the lowest bucket.
            lowest = Collections.min(buckets.keySet());
        }
        LinkedHashSet<K> fewest = buckets.get(lowest);
        K victim = fewest.iterator().next();
        remove(victim);
        return victim;
    }

    /**
     * O(1). The count goes with the key: stored again, it
     * starts at one. `lowest` may now name a bucket that is
     * gone; evict() checks for that.
     */
    @Override
    public void remove(K key) {
        int count = counts.remove(key);
        LinkedHashSet<K> bucket = buckets.get(count);
        bucket.remove(key);
        if (bucket.isEmpty()) buckets.remove(count);
    }

    @Override
    public List<K> keys() {
        List<Integer> ascending = new ArrayList<>(buckets.keySet());
        Collections.sort(ascending);
        List<K> keys = new ArrayList<>();
        for (int count : ascending) {
            keys.addAll(buckets.get(count));
        }
        Collections.reverse(keys);
        return keys;
    }

    /** One more use: the key moves up one bucket, to the back of it. */
    private void bump(K key) {
        int count = counts.get(key);
        counts.put(key, count + 1);
        LinkedHashSet<K> from = buckets.get(count);
        from.remove(key);
        if (from.isEmpty()) {
            buckets.remove(count);
            if (lowest == count) lowest = count + 1;
        }
        bucket(count + 1).add(key);
    }

    private LinkedHashSet<K> bucket(int count) {
        return buckets.computeIfAbsent(count, c -> new LinkedHashSet<>());
    }
}
