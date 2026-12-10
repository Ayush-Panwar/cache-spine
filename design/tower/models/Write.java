//@file 14
package models;

/**
 * One intended change to one key: a value and the tick it expires at. A null value
 * is a delete.
 * A write that puts back what was there before carries that value's version too, so    //@15
 * the key is    //@15
 * again exactly what everyone who saw it then saw.                                                 //@15
 */
public final class Write<V> {
    public static final long NEVER = Long.MAX_VALUE;
    public final V value;
    public final long expiresAt;
    public final long version;        // 0: a new write, the cache numbers it        //@15

    public Write(V value, long expiresAt) {
        this(value, expiresAt, 0);                //@15
        //@14-14{
        this.value = value;
        this.expiresAt = expiresAt;
        //@}
    }

    //@15{
    public Write(V value, long expiresAt, long version) {
        this.value = value;
        this.expiresAt = expiresAt;
        this.version = version;
    }
    //@}

    public static <V> Write<V> delete() {
        return new Write<>(null, NEVER);
    }

    public boolean isDelete() {
        return value == null;
    }
}
