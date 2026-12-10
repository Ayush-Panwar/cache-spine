//@file 5
package models;

/** What a listener is told. A copy: the node itself never leaves the cache. */
public final class RemovalEvent<K, V> {
    public final K key;
    public final V value;
    public final RemovalCause cause;
    // so an entry moved to another level keeps its deadline    //@11
    public final long expiresAt;    //@11

    public RemovalEvent(Node<K, V> node, RemovalCause cause) {
        this.key = node.key;
        this.value = node.value;
        this.cause = cause;
        this.expiresAt = node.expiresAt;      //@11
    }

    //@11{
    /**
     * For a cache made of caches, which reports an exit that none of its levels saw
     * as one.
     */
    public RemovalEvent(K key, V value, RemovalCause cause, long expiresAt) {
        this.key = key;
        this.value = value;
        this.cause = cause;
        this.expiresAt = expiresAt;
    }

    //@}
    @Override
    public String toString() {
        return cause + " " + key + "=" + value;
    }
}
