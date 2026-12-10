'use strict';
// Prints, for each step's Cache.java, the line of each landmark. A writing aid for
// the page's line ranges; it changes nothing.  node lab/u08/lines.js
const fs = require('fs');
const path = require('path');
const marks = [
  'private final Map<K, Load<V>> loads', 'public Cache(int capacity)',
  'this.loader = b.loader', 'this.policy = b.policy.get();',
  'public void put(K key, V value, long ttl)', 'public V putIfAbsent',
  'private Node<K, V> newNode', 'private boolean write(',
  'node.absent = fresh.absent;',
  'if (node.expiresAt < earlier) heap.add(node);', 'private List<Node<K, V>> selectVictims',
  'public V remove(K key)', 'private V erase', 'public void clear()',
  'public void invalidate(K key)', 'public void invalidateAll()', '// ---- leaving ----',
  'private void exit(', 'private void tell(',
  'private void afterUnlock()', 'private void deliver()', 'sweep(maxWork);',
  'public void close()', '// ---- the rule ----', 'private V finishLoad',
  'value = loader.load(key);', 'fresh.absent = value == null;',
  '// ---- the store behind ----', 'private void toStore', 'private boolean flushWanted',
  'public void flush()', 'if (next == null) return;', 'writes.poll();',
  'private void flushQuietly', 'public CacheStats stats()', 'audit.loading.addAll',
  'audit.weights.put',
];
const files = [1, 2, 3, 4, 5, 6, 7].map(no =>
  fs.readFileSync(path.join(__dirname, 'steps', 's' + no, 'Cache.java'), 'utf8')
    .split('\n'));
for (const mark of marks) {
  const row = files.map(lines => {
    const at = lines.findIndex(line => line.includes(mark));
    return String(at < 0 ? '-' : at + 1).padStart(4);
  });
  console.log(row.join(' ') + '  ' + mark);
}
