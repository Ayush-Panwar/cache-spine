'use strict';
// Makes the reference answer of the fifteen-minute rep from this stage's Cache.java:
// drill/reference/services/Cache.java. Run once, by hand, from anywhere:
//   node lab/u21/make-reference.js
const fs = require('fs');
const path = require('path');
const here = __dirname;
let text = fs.readFileSync(path.join(here, '../../services/Cache.java'), 'utf8');
const once = (find, repl) => {
  if (text.split(find).length !== 2) throw new Error('not exactly once: ' + find);
  text = text.replace(find, repl);
};
once('    private long seq;\n',
  '    private long seq;\n'
  + '    // value -> the keys that hold it; kept true under the lock\n'
  + '    private final Map<V, Set<K>> byValue = new HashMap<>();\n');
once('            node.value = value;\n',
  '            unindex(node);\n            node.value = value;\n');
once('        node.version = ++seq;\n',
  '        node.version = ++seq;\n        index(node);\n');
once('        map.remove(node.key);\n',
  '        map.remove(node.key);\n        unindex(node);\n');
once('    // ---- write-sets ----\n', `    // ---- the value index ----

    /** The number of live keys that hold this value. O(keys with the value). */
    public int countOf(V value) {
        return keysOf(value).size();
    }

    /** The live keys that hold this value. O(keys with the value). */
    public Set<K> keysOf(V value) {
        lock.lock();
        try {
            Set<K> live = new LinkedHashSet<>();
            long now = clock.now();
            for (K key : byValue.getOrDefault(value, Set.of())) {
                if (map.get(key).expiresAt > now) live.add(key);
            }
            return live;
        } finally {
            lock.unlock();
            afterUnlock();
        }
    }

    private void index(Node<K, V> node) {
        if (node.value == null) return;
        byValue.computeIfAbsent(node.value, v -> new LinkedHashSet<>())
                .add(node.key);
    }

    private void unindex(Node<K, V> node) {
        if (node.value == null) return;
        Set<K> keys = byValue.get(node.value);
        if (keys == null) return;
        keys.remove(node.key);
        if (keys.isEmpty()) byValue.remove(node.value);
    }

    // ---- write-sets ----
`);
const out = path.join(here, 'drill/reference/services');
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'Cache.java'), text);
console.log('made drill/reference/services/Cache.java');
