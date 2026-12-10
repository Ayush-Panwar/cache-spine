import models.Clock;
import services.Cache;
import services.CacheBuilder;

/**
 * hit(key), hits(key), live(): a key stops counting `ttl` ticks after its last hit,
 * and there is no limit on how many keys. It is the cache with a time to live and
 * no capacity; this class holds no map, no deadline and no lock of its own.
 */
public final class ExpiringCounter<K> {
    private final Cache<K, Long> cache;

    public ExpiringCounter(long ttl, Clock clock) {
        cache = new CacheBuilder<K, Long>().expireAfterWrite(ttl).clock(clock)
                .build();
    }

    /** Count one more for this key and start its time again. The new count. */
    public long hit(K key) {
        return cache.compute(key, (k, count) -> count == null ? 1L : count + 1);
    }

    /** This key's count, or 0 once it has expired. Asking moves nothing. */
    public long hits(K key) {
        Long count = cache.peek(key);
        return count == null ? 0 : count;
    }

    /** How many keys are live now: the expired are cleared, then counted. */
    public int live() {
        cache.sweep(Integer.MAX_VALUE);
        return cache.size();
    }
}
