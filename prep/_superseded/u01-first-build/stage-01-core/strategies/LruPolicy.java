package strategies;

import java.util.Iterator;
import java.util.NoSuchElementException;
import models.Entry;

/**
 * Least recently used. A ring of entries through one sentinel: ring.next is the
 * coldest entry and ring.prev is the hottest. Every method here is O(1).
 */
public final class LruPolicy<K, V> implements EvictionPolicy<K, V> {
    private final Entry<K, V> ring = new Entry<>(null, null);

    public LruPolicy() {
        ring.prev = ring;
        ring.next = ring;
    }

    @Override public void onInsert(Entry<K, V> entry) { linkHot(entry); }

    @Override public void onRead(Entry<K, V> entry) { touch(entry); }

    @Override public void onWrite(Entry<K, V> entry) { touch(entry); }

    @Override public void onRemove(Entry<K, V> entry) { unlink(entry); }

    @Override public Iterator<Entry<K, V>> coldFirst() {
        return new Iterator<>() {
            private Entry<K, V> at = ring.next;

            @Override public boolean hasNext() { return at != ring; }

            @Override public Entry<K, V> next() {
                if (at == ring) throw new NoSuchElementException();
                Entry<K, V> entry = at;
                at = at.next;
                return entry;
            }
        };
    }

    private void touch(Entry<K, V> entry) {
        unlink(entry);
        linkHot(entry);
    }

    /** Put the entry just before the sentinel: the hot end. */
    private void linkHot(Entry<K, V> entry) {
        entry.prev = ring.prev;
        entry.next = ring;
        ring.prev.next = entry;
        ring.prev = entry;
    }

    private void unlink(Entry<K, V> entry) {
        entry.prev.next = entry.next;
        entry.next.prev = entry.prev;
        entry.prev = null;
        entry.next = null;
    }
}
