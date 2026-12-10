//@file 3
package strategies;

/** The deadline counts from the last write. A read does not move it. */
public final class ExpireAfterWrite implements ExpiryPolicy {
    public long afterCreate(long now, long ttl) {
        return now + ttl;
    }

    public long afterUpdate(long now, long ttl, long current) {
        return now + ttl;
    }

    public long afterRead(long now, long ttl, long current) {
        return current;
    }
}
