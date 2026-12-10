package models;

/**
 * One intended change to one key: a value and the second it expires at. A null
 * value is a delete. The deadline is absolute, so the same object means the same
 * thing in a transaction, in the store and in the log.
 */
public final class Write {
    public static final long NEVER = Long.MAX_VALUE;
    public final String value;
    public final long expiresAt;

    public Write(String value, long expiresAt) {
        this.value = value;
        this.expiresAt = expiresAt;
    }

    public static Write delete() {
        return new Write(null, NEVER);
    }

    public boolean isDelete() {
        return value == null;
    }
}
