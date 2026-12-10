import services.Cache;
import services.CacheBuilder;

/**
 * push(id, data) and pull(id), ids always increasing: the newest `capacity` ids are
 * kept. This class keeps no order of its own. It is the cache, with the rule
 * "first in, first out", under the names the interviewer used.
 */
public final class PushPull {
    private final Cache<Long, String> cache;
    private long last = Long.MIN_VALUE;

    public PushPull(int capacity) {
        cache = new CacheBuilder<Long, String>().capacity(capacity)
                .policy("FIFO").build();
    }

    /** Ids only go up. One that does not is refused, and nothing changes. */
    public synchronized void push(long id, String data) {
        if (id <= last) {
            throw new IllegalArgumentException("id " + id + " after " + last);
        }
        cache.put(id, data);
        last = id;
    }

    /** The data, or null if the id was never pushed or has been dropped. */
    public String pull(long id) {
        return cache.get(id);
    }

    public int size() {
        return cache.size();
    }
}
