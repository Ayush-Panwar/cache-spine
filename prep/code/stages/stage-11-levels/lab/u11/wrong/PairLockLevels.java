package lab.u11.wrong;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.locks.ReentrantLock;
import models.Clock;
import models.RemovalCause;
import models.RemovalEvent;
import services.Cache;
import services.CacheBuilder;

/**
 * WRONG, and kept to be run. Levels with one lock EACH instead of one lock around
 * the operation. A move holds the lock of the level the entry comes from and then
 * takes the lock of the level it goes to. A move up takes them bottom first; a
 * move down takes them top first. Two threads moving in opposite directions each
 * hold the lock the other one wants.
 */
public final class PairLockLevels<K, V> {
    private final List<Cache<K, V>> levels = new ArrayList<>();
    private final List<ReentrantLock> locks = new ArrayList<>();
    private final Clock clock;
    private final ThreadLocal<RemovalEvent<K, V>> taken = new ThreadLocal<>();

    public PairLockLevels(int count, int capacity, Clock clock) {
        this.clock = clock;
        for (int i = 0; i < count; i++) {
            int index = i;
            levels.add(new CacheBuilder<K, V>()
                    .capacity(capacity)
                    .clock(clock)
                    .listener(event -> left(index, event))
                    .build());
            locks.add(new ReentrantLock());
        }
    }

    /** Top level first, each under its own lock. A hit lower down moves up. */
    public V get(K key) {
        for (int i = 0; i < levels.size(); i++) {
            locks.get(i).lock();
            try {
                V value = levels.get(i).get(key);
                if (value == null) continue;
                if (i > 0) {
                    levels.get(i).remove(key);
                    carry(taken.get(), 0);
                }
                return value;
            } finally {
                locks.get(i).unlock();
            }
        }
        return null;
    }

    public void put(K key, V value, long ttl) {
        locks.get(0).lock();
        try {
            levels.get(0).put(key, value, ttl);
        } finally {
            locks.get(0).unlock();
        }
    }

    /** A level's own listener. The thread still holds that level's lock here. */
    private void left(int index, RemovalEvent<K, V> event) {
        if (event.cause == RemovalCause.REMOVED) {
            taken.set(event);
            return;
        }
        if (event.cause == RemovalCause.EVICTED && index + 1 < levels.size()) {
            carry(event, index + 1);
        }
    }

    /**
     * Holding the lock of the level the entry came from, take the lock of the
     * level it goes to.
     */
    private void carry(RemovalEvent<K, V> entry, int to) {
        long now = clock.now();
        long ttl = Cache.NO_TTL;
        if (entry.expiresAt != Long.MAX_VALUE) ttl = entry.expiresAt - now;
        locks.get(to).lock();
        try {
            levels.get(to).put(entry.key, entry.value, ttl);
        } finally {
            locks.get(to).unlock();
        }
    }

    public List<K> keys(int level) {
        return levels.get(level).keys();
    }
}
