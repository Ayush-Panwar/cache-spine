package lab.u06.steps;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.function.Function;
import models.Node;
import strategies.EvictionPolicy;
import strategies.LruPolicy;

/**
 * A rule that refuses: least recently used, except that it never offers the keys
 * it was told to keep. The cache cannot evict what the rule does not offer, so
 * with this rule a put can find that there is no room and no way to make any.
 * Nothing in the product withholds an entry yet; a later stage adds entries that
 * may not be evicted, with a method of their own on the rule. Until then this
 * stand-in simply leaves the kept keys out of coldFirst(), which also hides them
 * from keys() and from the sheet's first rule. So the programs that use it list
 * what is held by reading each key, and read only the sheet's budget lines.
 */
public final class Withholds<K, V> implements EvictionPolicy<K, V> {
    private final LruPolicy<K, V> inner = new LruPolicy<>();
    private final Set<K> kept;

    @SafeVarargs
    public Withholds(K... kept) {
        this.kept = new HashSet<>(Arrays.asList(kept));
    }

    public void onInsert(Node<K, V> node) {
        inner.onInsert(node);
    }

    public void onAccess(Node<K, V> node) {
        inner.onAccess(node);
    }

    public void onRemove(Node<K, V> node) {
        inner.onRemove(node);
    }

    /**
     * The keys a cache really holds, by reading each one. keys() cannot be used
     * on a cache with this rule: it lists what the rule offers.
     */
    @SafeVarargs
    public static <K> List<K> held(Function<K, ?> peek, K... keys) {
        List<K> held = new ArrayList<>();
        for (K key : keys) {
            if (peek.apply(key) != null) held.add(key);
        }
        return held;
    }

    /** The lines of the sheet about the budget. */
    public static List<String> budgetLines(List<String> sheet) {
        List<String> lines = new ArrayList<>();
        for (String line : sheet) {
            if (line.startsWith("I9")) lines.add(line);
        }
        return lines;
    }

    public Iterable<Node<K, V>> coldFirst() {
        List<Node<K, V>> offered = new ArrayList<>();
        for (Node<K, V> node : inner.coldFirst()) {
            if (!kept.contains(node.key)) offered.add(node);
        }
        return offered;
    }
}
