package lab.u10.wrong;

import java.util.ArrayList;
import java.util.List;
import java.util.function.Predicate;
import models.Node;
import strategies.EvictionPolicy;
import strategies.PolicyWrapper;

/**
 * The wrong version: protect an entry by not OFFERING it. The victim walk reads
 * coldFirst(), so a node left out of it can never be chosen, and no new method is
 * needed on the rule. It is wrong because coldFirst() is not only the victim
 * walk's: keys() reads it, the sheet reads it, and setPolicy hands the next rule
 * exactly the nodes it lists.
 */
public final class HidesParents<K, V> extends PolicyWrapper<K, V> {
    private final Predicate<K> isParent;

    public HidesParents(EvictionPolicy<K, V> inner, Predicate<K> isParent) {
        super(inner);
        this.isParent = isParent;
    }

    @Override
    public Iterable<Node<K, V>> coldFirst() {
        List<Node<K, V>> offered = new ArrayList<>();
        for (Node<K, V> node : inner.coldFirst()) {
            if (!isParent.test(node.key)) offered.add(node);
        }
        return offered;
    }
}
