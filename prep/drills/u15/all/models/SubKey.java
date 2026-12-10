package models;

import java.util.Objects;

/**
 * A key and a sub-key, as one cache key. Each pair is an entry of its own: its own
 * deadline, its own weight, its own place in the rule's order.
 */
public final class SubKey implements Grouped {
    public final String key;
    public final String sub;

    public SubKey(String key, String sub) {
        this.key = Objects.requireNonNull(key);
        this.sub = Objects.requireNonNull(sub);
    }

    public Object group() {
        return key;
    }

    @Override
    public boolean equals(Object other) {
        if (!(other instanceof SubKey that)) return false;
        return key.equals(that.key) && sub.equals(that.sub);
    }

    @Override
    public int hashCode() {
        return 31 * key.hashCode() + sub.hashCode();
    }

    @Override
    public String toString() {
        return key + "/" + sub;
    }
}
