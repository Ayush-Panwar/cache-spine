package lab.u10.steps;

import java.util.Arrays;
import java.util.HashSet;
import java.util.Set;
import models.Node;
import strategies.EvictionPolicy;
import strategies.PolicyWrapper;

/**
 * A stand-in from the lab: a rule around a rule that protects the keys it was told
 * to keep, whatever the graph says. The product has one protector, the parent
 * guard; this is a second one, to see what the victim walk does when the entry that
 * may not leave is a DEPENDENT. It needs nothing from the cache, so a caller hands
 * it in as the rule.
 */
public final class Keeps<K, V> extends PolicyWrapper<K, V> {
    private final Set<K> kept;

    @SafeVarargs
    public Keeps(EvictionPolicy<K, V> inner, K... kept) {
        super(inner);
        this.kept = new HashSet<>(Arrays.asList(kept));
    }

    @Override
    public boolean protects(Node<K, V> node) {
        return kept.contains(node.key) || inner.protects(node);
    }
}
