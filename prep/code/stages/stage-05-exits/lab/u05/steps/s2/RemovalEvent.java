package lab.u05.steps.s2;

import models.Node;

/** What a listener is told. A copy: the node itself never leaves the cache. */
public final class RemovalEvent<K, V> {
    public final K key;
    public final V value;
    public final RemovalCause cause;

    public RemovalEvent(Node<K, V> node, RemovalCause cause) {
        this.key = node.key;
        this.value = node.value;
        this.cause = cause;
    }

    @Override
    public String toString() {
        return cause + " " + key + "=" + value;
    }
}
