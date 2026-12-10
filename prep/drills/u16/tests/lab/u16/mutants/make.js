'use strict';
// Writes the seven broken caches the tests card is graded with. Each is ONE file of
// the product with ONE plausible mistake in it, kept whole under
// lab/u16/mutants/<id>/ so it can be opened and read. Run from anywhere:
//
//   node lab/u16/mutants/make.js
//
// A replacement that does not match exactly once stops the script: a broken cache
// that is not broken would make the grader pass tests that catch nothing.
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..', '..');     // the card folder
const HERE = __dirname;

const MUTANTS = [
  { id: 'm1', file: 'strategies/LruPolicy.java',
    what: 'a read does not count as a use',
    from: '    public void onAccess(Node<K, V> node) {\n        list.moveToFront(node);\n    }',
    to: '    public void onAccess(Node<K, V> node) {\n    }' },
  { id: 'm2', file: 'services/Cache.java',
    what: 'the cache holds one entry more than its capacity',
    from: '        long free = capacity - weight;',
    to: '        long free = capacity - weight + 1;' },
  { id: 'm3', file: 'services/Cache.java',
    what: 'a read returns an entry whose time has passed',
    from: '        if (node == null || node.expiresAt > clock.now()) return node;',
    to: '        if (node == null || node.expiresAt > 0) return node;' },
  { id: 'm4', file: 'strategies/LruPolicy.java',
    what: 'a full cache drops the most recently used entry',
    from: '        return list.coldFirst();',
    to: '        java.util.ArrayDeque<Node<K, V>> hot = new java.util.ArrayDeque<>();\n'
      + '        for (Node<K, V> node : list.coldFirst()) hot.push(node);\n'
      + '        return hot;' },
  { id: 'm5', file: 'services/Cache.java',
    what: 'a removed entry still counts against the capacity',
    from: '        policy.onRemove(node);\n        weight -= node.weight;',
    to: '        policy.onRemove(node);' },
  { id: 'm6', file: 'services/Cache.java',
    what: 'an update of a held key, when full, evicts another entry',
    from: '        long need = node == null ? fresh.weight : fresh.weight - node.weight;',
    to: '        long need = fresh.weight;' },
  { id: 'm7', file: 'services/Cache.java',
    what: 'an update does not count as a use',
    from: '            node.value = value;\n            policy.onAccess(node);',
    to: '            node.value = value;' },
];

const list = [];
for (const m of MUTANTS) {
  const real = fs.readFileSync(path.join(ROOT, m.file), 'utf8').replace(/\r\n/g, '\n');
  const parts = real.split(m.from);
  if (parts.length !== 2) {
    console.error(`${m.id}: the line to break was found ${parts.length - 1} times in ${m.file}`);
    process.exit(1);
  }
  const out = path.join(HERE, m.id, m.file);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, parts.join(m.to));
  list.push(`${m.id}\t${m.file}\t${m.what}`);
}
fs.writeFileSync(path.join(HERE, 'LIST.tsv'), list.join('\n') + '\n');
console.log(`wrote ${MUTANTS.length} broken caches, one changed file each`);
