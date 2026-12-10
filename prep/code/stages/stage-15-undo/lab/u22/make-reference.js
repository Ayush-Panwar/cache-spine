'use strict';
// Makes the reference answer of the fifteen-minute rep (the value a key held at an
// earlier tick) from this stage's own Cache.java, so the answer can never drift from
// the stage: lab/u22/drill/reference/services/Cache.java.
//
//   node lab/u22/make-reference.js        (from the stage root)
//
// Four additions: an import, a field, one line in the one write path and one in the
// one way out, and two methods. A place that is not found stops the script.

const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..', '..');
let s = fs.readFileSync(path.join(root, 'services', 'Cache.java'), 'utf8')
  .replace(/\r/g, '');
const swap = (from, to) => {
  if (!s.includes(from)) throw new Error('not found: ' + from);
  s = s.replace(from, to);
};

swap('import java.util.Set;\n', 'import java.util.Set;\nimport java.util.TreeMap;\n');
swap('    private long seq;\n', `    private long seq;
    // per key: the tick of each change, and what the key held from then on
    private final Map<K, TreeMap<Long, Write<V>>> past = new HashMap<>();
`);
swap('        node.version = ++seq;\n', `        node.version = ++seq;
        remember(key, new Write<>(node.absent ? null : value, node.expiresAt));
`);
swap(`    private void exit(Node<K, V> node, RemovalCause cause) {
        map.remove(node.key);
`, `    private void exit(Node<K, V> node, RemovalCause cause) {
        map.remove(node.key);
        remember(node.key, Write.delete());
`);
swap('    public CacheStats stats() {\n', `    /** Under the lock. Two changes in one tick: the later one counts. */
    private void remember(K key, Write<V> write) {
        past.computeIfAbsent(key, k -> new TreeMap<>()).put(clock.now(), write);
    }

    /**
     * The value this key held at that tick: the latest change at or before it,
     * unless that value's deadline had passed by then. O(log changes of the key).
     */
    public V getAsOf(K key, long tick) {
        lock.lock();
        try {
            TreeMap<Long, Write<V>> changes = past.get(key);
            Map.Entry<Long, Write<V>> at = changes == null ? null
                    : changes.floorEntry(tick);
            if (at == null || at.getValue().expiresAt <= tick) return null;
            return at.getValue().value;
        } finally {
            lock.unlock();
        }
    }

    public CacheStats stats() {
`);

const out = path.join(__dirname, 'drill', 'reference', 'services');
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'Cache.java'), s);
console.log('reference answer written: lab/u22/drill/reference/services/Cache.java');
