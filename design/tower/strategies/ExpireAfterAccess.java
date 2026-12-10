//@file 3
package strategies;

/** The deadline counts from the last use: a read pushes it out again. */
public final class ExpireAfterAccess implements ExpiryPolicy {
    public long afterCreate(long now, long ttl) {
        return now + ttl;
    }

    public long afterUpdate(long now, long ttl, long current) {
        return now + ttl;
    }

    public long afterRead(long now, long ttl, long current) {
        return now + ttl;
    }
}
