//@file 12
package strategies;

import models.Node;

/** A pinned entry is never a victim. */
public final class PinningPolicy<K, V> extends PolicyWrapper<K, V> {
    public PinningPolicy(EvictionPolicy<K, V> inner) {
        super(inner);
    }

    @Override
    public boolean protects(Node<K, V> node) {
        return node.pinned || inner.protects(node);
    }
}
