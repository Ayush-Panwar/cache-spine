package models;

import java.util.EnumMap;

/** Counters. The cache changes them under its lock and hands out copies. */
public final class CacheStats {
    public long hits;
    public long misses;
    // new keys stored (an update is a REPLACED exit, not an insert)
    public long inserts;
    public long listenerFailures;
    public long rejected;           // writes refused: nothing changed
    public long loads;
    public long loadFailures;
    public long storeFailures;
    private final EnumMap<RemovalCause, Long> exits =
            new EnumMap<>(RemovalCause.class);

    public void exit(RemovalCause cause) {
        exits.merge(cause, 1L, Long::sum);
    }

    public long exits(RemovalCause cause) {
        return exits.getOrDefault(cause, 0L);
    }

    /**
     * Entries that left, for any cause. A REPLACED value is not an entry leaving.
     */
    public long left() {
        long total = 0;
        for (RemovalCause cause : RemovalCause.values()) {
            if (cause != RemovalCause.REPLACED) total += exits(cause);
        }
        return total;
    }

    public double hitRate() {
        long gets = hits + misses;
        return gets == 0 ? 0.0 : (double) hits / gets;
    }

    public CacheStats copy() {
        CacheStats c = new CacheStats();
        c.hits = hits;
        c.misses = misses;
        c.inserts = inserts;
        c.listenerFailures = listenerFailures;
        c.rejected = rejected;
        c.loads = loads;
        c.loadFailures = loadFailures;
        c.storeFailures = storeFailures;
        c.exits.putAll(exits);
        return c;
    }

    @Override
    public String toString() {
        return "hits=" + hits + " misses=" + misses + " inserts=" + inserts
                + " exits=" + exits;
    }
}
