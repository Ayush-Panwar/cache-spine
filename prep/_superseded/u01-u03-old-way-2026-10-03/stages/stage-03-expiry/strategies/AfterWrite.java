package strategies;

import models.Entry;

/** A fixed time to live: the deadline is set by a write and a read leaves it. */
public class AfterWrite implements ExpiryPolicy {

    @Override
    public long afterWrite(long now, long ttl) {
        return ttl == 0 ? Entry.NEVER : now + ttl;
    }

    @Override
    public long afterRead(long now, long ttl, long deadline) {
        return deadline;
    }
}
