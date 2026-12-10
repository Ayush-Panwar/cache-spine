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

    /** One key, its bit, and its two neighbours in the ring. */
    private static class Slot<K> {
        final K key;
        boolean used;
        Slot<K> prev;
        Slot<K> next;

        Slot(K key) {
            this.key = key;
        }
    }

    private final Map<K, Slot<K>> slotOf = new HashMap<>();
    private Slot<K> hand;   // the slot the hand looks at next; null: no keys

    /** A new key goes just behind the hand: the last slot the hand will reach. */
    @Override
    public void onInsert(K key) {
        Slot<K> slot = new Slot<>(key);
        slotOf.put(key, slot);
        if (hand == null) {
            slot.prev = slot;
            slot.next = slot;
            hand = slot;
            return;
        }
        slot.prev = hand.prev;
        slot.next = hand;
        hand.prev.next = slot;
        hand.prev = slot;
    }

    @Override
    public void onRead(K key) {
        slotOf.get(key).used = true;
    }

    @Override
    public void onWrite(K key) {
        slotOf.get(key).used = true;
    }

    @Override
    public K evict() {
        while (hand.used) {
            hand.used = false;
            hand = hand.next;
        }
        K victim = hand.key;
        remove(victim);
        return victim;
    }

    /** O(1). The slot is unlinked, so the ring never holds an empty slot. */
    @Override
    public void remove(K key) {
        Slot<K> slot = slotOf.remove(key);
        if (slot.next == slot) {
            hand = null;
            return;
        }
        slot.prev.next = slot.next;
        slot.next.prev = slot.prev;
        if (hand == slot) hand = slot.next;
    }

    @Override
    public List<K> keys() {
        List<K> clear = new ArrayList<>();
        List<K> set = new ArrayList<>();
        Slot<K> slot = hand;
        for (int i = 0; i < slotOf.size(); i++) {
            (slot.used ? set : clear).add(slot.key);
            slot = slot.next;
        }
        clear.addAll(set);          // the order the hand would take them in
        Collections.reverse(clear);
        return clear;
    }
}
