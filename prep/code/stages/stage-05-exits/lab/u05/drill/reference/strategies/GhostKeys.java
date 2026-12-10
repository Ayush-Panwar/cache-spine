package strategies;

import java.util.Iterator;
import java.util.LinkedHashSet;
import models.RemovalCause;
import models.RemovalEvent;

/**
 * A listener that remembers the keys of the entries evicted lately, and no values.
 * A miss on a remembered key is a miss a bigger cache would have served. The cache
 * calls it from any thread, after its lock, so every method here takes this
 * object's own lock.
 */
public final class GhostKeys<K, V> implements RemovalListener<K, V> {
    private final int limit;
    private final LinkedHashSet<K> ghosts = new LinkedHashSet<>();
    private long ghostHits;

    public GhostKeys(int limit) {
        this.limit = limit;
    }

    @Override
    public synchronized void onRemoval(RemovalEvent<K, V> event) {
        if (event.cause != RemovalCause.EVICTED) return;
        ghosts.remove(event.key);
        ghosts.add(event.key);
        if (ghosts.size() > limit) {
            Iterator<K> oldest = ghosts.iterator();
            oldest.next();
            oldest.remove();
        }
    }

    /** The caller reports a get that returned null. True if the key was evicted. */
    public synchronized boolean missed(K key) {
        if (!ghosts.remove(key)) return false;
        ghostHits++;
        return true;
    }

    public synchronized long ghostHits() {
        return ghostHits;
    }

    /** SIZE when at least half of the misses were for keys evicted lately. */
    public synchronized String verdict(long misses) {
        return misses > 0 && ghostHits * 2 >= misses ? "SIZE" : "NOT SIZE";
    }
}
