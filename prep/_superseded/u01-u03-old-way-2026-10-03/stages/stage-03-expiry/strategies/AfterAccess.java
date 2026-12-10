package strategies;

import models.Entry;

/** Expire after access: every use, a read too, starts the time to live again. */
public class AfterAccess implements ExpiryPolicy {

    @Override
    public long afterWrite(long now, long ttl) {
        return ttl == 0 ? Entry.NEVER : now + ttl;
    }

    @Override
    public long afterRead(long now, long ttl, long deadline) {
        return ttl == 0 ? Entry.NEVER : now + ttl;
    }
}
