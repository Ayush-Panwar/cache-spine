package models;

/**
 * What the store holds for one key. It never changes after it is made: a write
 * replaces the whole entry, so a reader holding one cannot see half a change.
 */
public final class Entry {
    public final String value;
    public final long expiresAt;
    public final long version;      // the number of the write that made it

    public Entry(String value, long expiresAt, long version) {
        this.value = value;
        this.expiresAt = expiresAt;
        this.version = version;
    }
}
