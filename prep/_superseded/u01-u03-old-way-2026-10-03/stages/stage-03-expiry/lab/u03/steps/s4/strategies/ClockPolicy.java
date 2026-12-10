package strategies;

import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * CLOCK: the keys sit in a ring of slots, one bit beside each. A use sets the bit
 * and moves nothing. To evict, a hand walks the ring: a set bit is cleared and
 * passed, and the first key found with a clear bit leaves.
 */
public class ClockPolicy<K> implements EvictionPolicy<K> {
    private final List<K> ring = new ArrayList<>();          // one slot per key
    private final List<Boolean> used = new ArrayList<>();    // the bit of each slot
    private final Map<K, Integer> slotOf = new HashMap<>();
    private int hand = 0;     // the slot the hand looks at next
    private int free = -1;    // the slot the last eviction emptied, or -1

    @Override
    public void onInsert(K key) {
        if (free < 0) {
            ring.add(key);
            used.add(false);
            slotOf.put(key, ring.size() - 1);
            return;
        }
        ring.set(free, key);
        used.set(free, false);
        slotOf.put(key, free);
        free = -1;
    }

    @Override
    public void onRead(K key) {
        used.set(slotOf.get(key), true);
    }

    @Override
    public void onWrite(K key) {
        used.set(slotOf.get(key), true);
    }

    @Override
    public K evict() {
        while (used.get(hand)) {
            used.set(hand, false);
            hand = (hand + 1) % ring.size();
        }
        K victim = ring.get(hand);
        slotOf.remove(victim);
        ring.set(hand, null);
        free = hand;
        hand = (hand + 1) % ring.size();
        return victim;
    }

    /** The first thing to try: empty the slot, as evict() does. */
    @Override
    public void remove(K key) {
        int slot = slotOf.remove(key);
        ring.set(slot, null);
        free = slot;
    }

    @Override
    public List<K> keys() {
        List<K> clear = new ArrayList<>();
        List<K> set = new ArrayList<>();
        for (int i = 0; i < ring.size(); i++) {
            int slot = (hand + i) % ring.size();
            if (ring.get(slot) == null) continue;
            (used.get(slot) ? set : clear).add(ring.get(slot));
        }
        clear.addAll(set);          // the order the hand would take them in
        Collections.reverse(clear);
        return clear;
    }
}
