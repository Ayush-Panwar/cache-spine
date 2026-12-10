package models;

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Deque;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Which entry is computed from which. An edge says "child depends on parent". Never
 * a cycle.
 */
public final class DependencyGraph<K> {
    // child -> what it is computed from
    private final Map<K, Set<K>> parents = new HashMap<>();
    // parent -> what is computed from it
    private final Map<K, Set<K>> children = new HashMap<>();

    /**
     * child depends on parent. Refused, with nothing stored, if the edge would
     * close a cycle.
     */
    public void add(K child, K parent) {
        if (child.equals(parent) || dependsOn(parent, child)) {
            throw new IllegalStateException("cycle: " + child + " would depend on "
                    + parent + ", which depends on " + child);
        }
        parents.computeIfAbsent(child, k -> new LinkedHashSet<>()).add(parent);
        children.computeIfAbsent(parent, k -> new LinkedHashSet<>()).add(child);
    }

    /**
     * Does `key` depend on `target`, directly or through others? A walk up the
     * parents.
     */
    private boolean dependsOn(K key, K target) {
        Deque<K> stack = new ArrayDeque<>();
        Set<K> seen = new HashSet<>();
        stack.push(key);
        while (!stack.isEmpty()) {
            for (K parent : parents.getOrDefault(stack.pop(), Set.of())) {
                if (parent.equals(target)) return true;
                if (seen.add(parent)) stack.push(parent);
            }
        }
        return false;
    }

    public boolean hasDependents(K key) {
        return children.containsKey(key);
    }

    /**
     * Every entry computed from `key`, directly or not, each one after everything
     * it depends on:
     * Kahn's algorithm over the part of the graph below `key`. Empty, in O(1), when
     * nothing depends on it.
     */
    public List<K> order(K key) {
        if (!children.containsKey(key)) return List.of();
        return order(List.of(key));
    }

    /**
     * The same for a SET of changed keys: everything below any of them, once,
     * each after everything in the list it depends on. A changed key that hangs
     * from another changed key is in the list. Only the start of the walk
     * differs: it starts from all of them.
     */
    public List<K> order(Collection<K> keys) {
        Set<K> below = new LinkedHashSet<>();
        Deque<K> stack = new ArrayDeque<>(keys);
        while (!stack.isEmpty()) {
            for (K child : children.getOrDefault(stack.pop(), Set.of())) {
                if (below.add(child)) stack.push(child);
            }
        }
        // parents inside `below` not yet placed
        Map<K, Integer> waiting = new HashMap<>();
        Deque<K> ready = new ArrayDeque<>();
        for (K k : below) {
            int count = 0;
            for (K parent : parents.get(k)) {
                if (below.contains(parent)) count++;
            }
            waiting.put(k, count);
            if (count == 0) ready.add(k);
        }
        List<K> order = new ArrayList<>();
        while (!ready.isEmpty()) {
            K next = ready.poll();
            order.add(next);
            for (K child : children.getOrDefault(next, Set.of())) {
                if (waiting.merge(child, -1, Integer::sum) == 0) ready.add(child);
            }
        }
        return order;
    }

    /**
     * Forget `key` and every edge that touches it. Returns the entries that
     * depended on it directly.
     */
    public Set<K> remove(K key) {
        for (K parent : parents.getOrDefault(key, Set.of())) {
            unlink(children, parent, key);
        }
        parents.remove(key);
        Set<K> dependents = children.remove(key);
        if (dependents == null) return Set.of();
        for (K child : dependents) unlink(parents, child, key);
        return dependents;
    }

    private void unlink(Map<K, Set<K>> side, K from, K to) {
        Set<K> set = side.get(from);
        if (set == null) return;
        set.remove(to);
        if (set.isEmpty()) side.remove(from);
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
