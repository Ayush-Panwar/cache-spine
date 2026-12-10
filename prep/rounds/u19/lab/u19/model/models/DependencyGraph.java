package models;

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
 * Which entry is computed from which. An edge reads "child depends on parent".
 * Never a cycle.
 */
public final class DependencyGraph<K> {
    // child -> what it is computed from
    private final Map<K, Set<K>> parents = new HashMap<>();
    // parent -> what is computed from it
    private final Map<K, Set<K>> children = new HashMap<>();

    /** Refused, with nothing stored, if the edge would close a cycle. */
    public void add(K child, K parent) {
        if (child.equals(parent) || dependsOn(parent, child)) {
            throw new IllegalStateException("cycle: " + parent
                    + " depends on " + child);
        }
        parents.computeIfAbsent(child, k -> new LinkedHashSet<>()).add(parent);
        children.computeIfAbsent(parent, k -> new LinkedHashSet<>()).add(child);
    }

    /** Does key depend on target, directly or through others? A walk up. */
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
     * Everything computed from key, directly or not, each one after everything
     * it is computed from. Kahn's algorithm over the part of the graph below key.
     */
    public List<K> order(K key) {
        Set<K> below = new LinkedHashSet<>();
        Deque<K> stack = new ArrayDeque<>();
        stack.push(key);
        while (!stack.isEmpty()) {
            for (K child : children.getOrDefault(stack.pop(), Set.of())) {
                if (below.add(child)) stack.push(child);
            }
        }
        // for each entry below: how many of its parents below are not placed yet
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

    /** Forget key and every edge that touches it. Returns its direct dependents. */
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
}
