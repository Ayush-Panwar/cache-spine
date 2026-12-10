package lab.u22.steps.s1;

/**
 * One intended change to one key: a value and the tick it expires at. A null value
 * is a delete.
 */
public final class Write<V> {
    public static final long NEVER = Long.MAX_VALUE;
    public final V value;
    public final long expiresAt;

    public Write(V value, long expiresAt) {
        this.value = value;
        this.expiresAt = expiresAt;
    }

    public static <V> Write<V> delete() {
        return new Write<>(null, NEVER);
    }

    public boolean isDelete() {
        return value == null;
    }
}
