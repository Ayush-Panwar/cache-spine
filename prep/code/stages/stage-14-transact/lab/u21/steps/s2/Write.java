package lab.u21.steps.s2;

/**
 * Step 2: one intended change to one key. It holds what put would have been told:
 * a value and how long it should live. A null value is a delete.
 */
public final class Write<V> {
    public final V value;
    public final long ttl;

    public Write(V value, long ttl) {
        this.value = value;
        this.ttl = ttl;
    }

    public static <V> Write<V> delete() {
        return new Write<>(null, 0);
    }

    public boolean isDelete() {
        return value == null;
    }
}
