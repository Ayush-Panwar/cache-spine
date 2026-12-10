package lab.u05.steps.s1;

import models.Node;

/** What a listener is told. A copy: the node itself never leaves the cache. */
public final class RemovalEvent<K, V> {
    public final K key;
    public final V value;

    public RemovalEvent(Node<K, V> node) {
        this.key = node.key;
        this.value = node.value;
    }

    @Override
    public String toString() {
        return key + "=" + value;
    }
}
