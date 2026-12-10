package lab.u09.steps.s2;

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Step 2. Which entry is computed from which. An edge says "child depends on
 * parent". It can add an edge and list what is below a key. It cannot forget a
 * key, it refuses nothing, and its list is in the order the walk found things.
 */
public final class DependencyGraph<K> {
    // child -> what it is computed from
    private final Map<K, Set<K>> parents = new HashMap<>();
    // parent -> what is computed from it
    private final Map<K, Set<K>> children = new HashMap<>();

    /** child depends on parent. */
    public void add(K child, K parent) {
        parents.computeIfAbsent(child, k -> new LinkedHashSet<>()).add(parent);
        children.computeIfAbsent(parent, k -> new LinkedHashSet<>()).add(child);
    }

    /**
     * Every entry computed from `key`, directly or not, in the order a walk down
     * the children finds them. Empty, in O(1), when nothing depends on it.
     */
    public List<K> order(K key) {
        if (!children.containsKey(key)) return List.of();
        Set<K> below = new LinkedHashSet<>();
        Deque<K> stack = new ArrayDeque<>();
        stack.push(key);
        while (!stack.isEmpty()) {
            for (K child : children.getOrDefault(stack.pop(), Set.of())) {
                if (below.add(child)) stack.push(child);
            }
        }
        return new ArrayList<>(below);
    }

    /** For the audit: a copy of child -> parents. */
    public Map<K, Set<K>> edges() {
        Map<K, Set<K>> copy = new HashMap<>();
        for (Map.Entry<K, Set<K>> e : parents.entrySet()) {
            copy.put(e.getKey(), new HashSet<>(e.getValue()));
        }
        return copy;
    }
}
