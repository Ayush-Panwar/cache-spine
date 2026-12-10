'use strict';
// How each step's Cache.java was made from the step before it: the edits, in order.
// s1 is the previous stage's cache with its package line changed. Every later step
// is the one before it plus the edits listed here, and nothing else. Step 8 must
// come out as services/Cache.java with a different package line; run-all.sh checks.
//
//   node lab/u09/steps/grow.js        (from the stage root)
const fs = require('fs');
const path = require('path');

const dir = n => path.join(__dirname, 's' + n);
const read = n => fs.readFileSync(path.join(dir(n), 'Cache.java'), 'utf8');
const L = lines => lines.join('\n') + '\n';

function swap(text, was, now, what) {
  const at = text.indexOf(was);
  if (at < 0 || text.indexOf(was, at + 1) >= 0) {
    throw new Error('not found exactly once: ' + what);
  }
  return text.slice(0, at) + now + text.slice(at + was.length);
}
const after = (text, anchor, added, what) => swap(text, anchor, anchor + added, what);
const before = (text, anchor, added, what) => swap(text, anchor, added + anchor, what);

function step(n, edits) {
  let text = read(n - 1).replace('package lab.u09.steps.s' + (n - 1) + ';',
    'package lab.u09.steps.s' + n + ';');
  for (const edit of edits) text = edit(text);
  fs.writeFileSync(path.join(dir(n), 'Cache.java'), text);
}
const graphFrom = (was, now) => text => swap(text,
  'import ' + was + '.DependencyGraph;\n', 'import ' + now + '.DependencyGraph;\n',
  'the import of the graph');

// ---- step 2: a graph, addDependency, and a change drops what was computed from it
step(2, [
  t => after(t, 'import models.Clock;\n',
    'import lab.u09.steps.s2.DependencyGraph;\n', 'import'),
  t => after(t, '    private boolean flushDue;\n',
    '    private final DependencyGraph<K> graph = new DependencyGraph<>();\n', 'field'),
  t => after(t, '            node.dirty = node.dirty || fresh.dirty;\n',
    '            dependentsChanged(key);\n', 'the call in write'),
  t => before(t, '    public CacheStats stats() {\n', L([
    '    // ---- dependencies ----',
    '',
    '    /**',
    '     * `child` is computed from `parent`. Both must be live.',
    '     */',
    '    public void addDependency(K child, K parent) {',
    '        lock.lock();',
    '        try {',
    '            if (find(child) == null || find(parent) == null) {',
    '                throw new IllegalStateException("both entries must be in the "',
    '                        + "cache");',
    '            }',
    '            graph.add(child, parent);',
    '        } finally {',
    '            lock.unlock();',
    '            afterUnlock();',
    '        }',
    '    }',
    '',
    '    /**',
    '     * A value changed, so everything computed from it is wrong: drop those entries.',
    '     */',
    '    private void dependentsChanged(K key) {',
    '        List<K> order = graph.order(key);',
    '        if (order.isEmpty()) return;',
    '        for (K dependent : order) {',
    '            Node<K, V> node = map.get(dependent);',
    '            if (node != null) exit(node, RemovalCause.DEPENDENCY);',
    '        }',
    '    }',
    '',
  ]), 'the dependencies block'),
  t => after(t, '            audit.queued = writes.size();\n',
    '            audit.parents = graph.edges();\n', 'the audit'),
]);

// ---- step 3: an exit forgets its edges and takes its dependents with it
step(3, [
  graphFrom('lab.u09.steps.s2', 'lab.u09.steps.s3'),
  t => after(t, '        if (node.dirty) flushDue = true;\n        tell(node, cause);\n', L([
    '        for (K child : graph.remove(node.key)) {',
    '            Node<K, V> dependent = map.get(child);',
    '            if (dependent != null) exit(dependent, RemovalCause.DEPENDENCY);',
    '        }',
  ]), 'the cascade in exit'),
]);

// ---- step 4: two loops check the entry is still there before it leaves
step(4, [
  t => swap(t, '            exit(victim, RemovalCause.EVICTED);\n',
    '            if (map.get(victim.key) == victim) exit(victim, RemovalCause.EVICTED);\n',
    'the victim loop'),
  t => swap(t, '                exit(node, RemovalCause.CLEARED);\n',
    '                if (map.get(node.key) == node) exit(node, RemovalCause.CLEARED);\n',
    'clear'),
]);

// ---- step 5: a victim's family is counted before anything leaves
step(5, [
  t => after(t, 'import java.util.HashMap;\n', 'import java.util.HashSet;\n', 'import'),
  t => after(t, 'import java.util.Map;\n', 'import java.util.Set;\n', 'import'),
  t => swap(t, L([
    '        List<Node<K, V>> victims = new ArrayList<>();',
    '        for (Node<K, V> candidate : policy.coldFirst()) {',
    '            if (candidate == self) continue;',
    '            victims.add(candidate);',
    '            free += candidate.weight;',
  ]), L([
    '        List<Node<K, V>> victims = new ArrayList<>();',
    '        Set<Node<K, V>> chosen = new HashSet<>();',
    '        for (Node<K, V> candidate : policy.coldFirst()) {',
    '            if (candidate == self) continue;',
    '            List<Node<K, V>> family = family(candidate);',
    '            if (family.contains(self)) continue;',
    '            for (Node<K, V> member : family) {',
    '                if (!chosen.add(member)) continue;',
    '                victims.add(member);',
    '                free += member.weight;',
    '            }',
  ]), 'selectVictims'),
  t => before(t, '    /**\n     * A value changed, so everything computed from it', L([
    '    /** The node, then every live entry computed from it. */',
    '    private List<Node<K, V>> family(Node<K, V> node) {',
    '        List<Node<K, V>> family = new ArrayList<>();',
    '        family.add(node);',
    '        for (K key : graph.order(node.key)) {',
    '            Node<K, V> dependent = map.get(key);',
    '            if (dependent != null) family.add(dependent);',
    '        }',
    '        return family;',
    '    }',
    '',
  ]), 'family'),
]);

// ---- step 6: the graph refuses a cycle; the cache only says so
step(6, [
  graphFrom('lab.u09.steps.s3', 'lab.u09.steps.s6'),
  t => swap(t, '     * `child` is computed from `parent`. Both must be live.\n',
    '     * `child` is computed from `parent`. Both must be live. Refused, with nothing\n'
    + '     * changed, if it would close a cycle.\n', 'the comment'),
]);

// ---- step 7: recompute instead of drop, after the lock, in the order the graph gives
step(7, [
  t => after(t, 'import java.util.HashSet;\n',
    'import java.util.Iterator;\nimport java.util.LinkedHashSet;\n', 'imports'),
  t => after(t, '    private final DependencyGraph<K> graph = new DependencyGraph<>();\n', L([
    '    private final boolean recompute;',
    '    private final Set<K> stale = new LinkedHashSet<>();',
    '    private Thread recomputer;',
  ]), 'fields'),
  t => after(t, '        this.writePolicy = b.writePolicy;\n',
    '        this.recompute = b.recompute;\n', 'the constructor'),
  t => after(t, '        if (flushWanted()) flush();\n', '        recompute();\n',
    'afterUnlock'),
  t => swap(t, L([
    '     * A value changed, so everything computed from it is wrong: drop those entries.',
    '     */',
    '    private void dependentsChanged(K key) {',
    '        List<K> order = graph.order(key);',
    '        if (order.isEmpty()) return;',
  ]), L([
    '     * A value changed, so everything computed from it is wrong: drop those entries,',
    '     * or queue them to be computed again.',
    '     */',
    '    private void dependentsChanged(K key) {',
    '        List<K> order = graph.order(key);',
    '        if (order.isEmpty()) return;',
    '        if (recompute && loader != null) {',
    '            stale.addAll(order);',
    '            return;',
    '        }',
  ]), 'dependentsChanged'),
  t => before(t, '    public CacheStats stats() {\n', L([
    '    /**',
    '     * Outside the lock: load the stale entries again, each one after everything it',
    '     * depends on.',
    '     * One thread does this at a time and takes one key at a time, so an entry made',
    '     * stale again',
    '     * while this runs is still computed only once more.',
    '     */',
    '    private void recompute() {',
    '        lock.lock();',
    '        try {',
    '            if (stale.isEmpty() || recomputer != null) return;',
    '            recomputer = Thread.currentThread();',
    '        } finally {',
    '            lock.unlock();',
    '        }',
    '        while (true) {',
    '            K key;',
    '            Load<V> load = null;',
    '            lock.lock();',
    '            try {',
    '                Iterator<K> first = stale.iterator();',
    '                if (!first.hasNext()) {',
    '                    recomputer = null;',
    '                    return;',
    '                }',
    '                key = first.next();',
    '                first.remove();',
    '                if (find(key) != null) load = joinLoad(key);',
    '            } finally {',
    '                lock.unlock();',
    '            }',
    '            if (load == null) continue;',
    '            try {',
    '                finishLoad(key, load);',
    '            } catch (IllegalStateException failed) {',
    '                invalidate(key);',
    '            }',
    '        }',
    '    }',
    '',
  ]), 'recompute'),
]);

// ---- step 8: the same cache; the graph's order() is now Kahn's algorithm
step(8, [graphFrom('lab.u09.steps.s6', 'models')]);

console.log('grew steps 2 to 8 from step 1');
