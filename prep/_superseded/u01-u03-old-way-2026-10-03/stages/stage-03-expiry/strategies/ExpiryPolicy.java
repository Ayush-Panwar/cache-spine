package strategies;

/**
 * Which events move an entry's deadline. The cache tells it the time, and the
 * entry's time to live in ticks (0 means the entry never expires). It answers with
 * the deadline: the first tick at which the entry is no longer served.
 */
public interface ExpiryPolicy {

    /** The entry was stored, or given a new value, at `now`. */
    long afterWrite(long now, long ttl);

    /** The entry was read at `now`. `deadline` is the one it has. */
    long afterRead(long now, long ttl, long deadline);
}
