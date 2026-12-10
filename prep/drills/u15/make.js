'use strict';
// Builds the reference answer of each card from the final solution, design/final/.
//
//   node prep/drills/u15/make.js
//
// A card is a list of INSERTIONS into files of design/final/ (nothing is rewritten and
// nothing is removed), plus the new files that sit in the card's folder already. For
// each card this writes:
//   <card>/Main.java models/ services/ strategies/ repository/ lab/oracle/   the product
//   <card>/drill/wrong/...        the plausible wrong version, as files laid over it
//   <card>/DIFF.json              what the card added, against design/final/
// and, once, runs/cost.txt: what each card cost, counted from the files.
// The folder all/ is the seven cards on one tree.

const fs = require('fs');
const path = require('path');

const HERE = __dirname;
const BASE = path.resolve(HERE, '..', '..', '..', 'design', 'final');
const PRODUCT = ['models', 'services', 'strategies', 'repository'];
const CACHE = 'services/Cache.java';
const NODE = 'models/Node.java';

const read = f => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
const write = (f, text) => {
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, text);
};
const javaFiles = (root, dir) => fs.existsSync(path.join(root, dir))
  ? fs.readdirSync(path.join(root, dir)).filter(f => f.endsWith('.java'))
    .map(f => dir + '/' + f)
  : [];
const baseFiles = () => ['Main.java', ...PRODUCT.flatMap(d => javaFiles(BASE, d)),
  ...javaFiles(BASE, 'lab/oracle')];

// One insertion: `text` goes after (or before) the first line that starts with the
// anchor once its indent is taken off. `skip` moves the place that many lines on.
function insert(lines, e, file) {
  const at = lines.findIndex(l => l.trim().startsWith(e.after || e.before));
  if (at < 0) throw new Error(`${file}: no line starts with "${e.after || e.before}"`);
  const where = (e.after ? at + 1 : at) + (e.skip || 0);
  const fresh = e.text.split('\n');
  lines.splice(where, 0, ...fresh);
  // the same splice on the flags, so each inserted line is known as inserted
  lines.flags.splice(where, 0, ...fresh.map(() => true));
}

function apply(edits) {
  const out = new Map();
  for (const e of edits) {
    if (!out.has(e.file)) {
      const lines = read(path.join(BASE, e.file)).split('\n');
      lines.flags = lines.map(() => false);
      out.set(e.file, lines);
    }
    insert(out.get(e.file), e, e.file);
  }
  return new Map([...out].map(([f, lines]) => [f, { text: lines.join('\n'),
    marks: lines.flags.map((on, i) => (on ? i + 1 : 0)).filter(Boolean) }]));
}

// ------------------------------------------------------------------ the methods

const METHODS = '// ---- writing ----';
const FIELDS = 'private Journal<K, V> journal;';
const method = text => ({ file: CACHE, before: METHODS, text: text + '\n' });

const scan = body => method(`    /**
     * The live keys that start with \`prefix\`, in key order. A peek: it is not a
     * use, so it promotes nothing. O(log n + matches).
     */
    public List<K> scan(String prefix) {
        lock.lock();
        try {
            long now = clock.now();
            List<K> found = new ArrayList<>();
            for (Map.Entry<String, K> e : sorted.tailMap(prefix, true).entrySet()) {
                if (!e.getKey().startsWith(prefix)) break;
${body}
            }
            return found;
        } finally {
            lock.unlock();
        }
    }`);

const C11_FIELD = [
  { file: CACHE, after: 'import java.util.Set;', text: 'import java.util.TreeMap;' },
  { file: CACHE, after: FIELDS, text: `    // C11: every key the map holds, by its text, in order
    private final TreeMap<String, K> sorted = new TreeMap<>();` },
];
const C11 = [
  ...C11_FIELD,
  { file: CACHE, after: 'map.put(key, node);',
    text: '            sorted.put(String.valueOf(key), key);' },
  { file: CACHE, after: 'map.remove(node.key);',
    text: '        sorted.remove(String.valueOf(node.key));' },
  scan(`                Node<K, V> node = map.get(e.getValue());
                if (!node.absent && node.expiresAt > now) found.add(node.key);`),
];
// The wrong version: the index is kept where the caller's put and remove are, so an
// entry that leaves or enters any other way is never heard of.
const C11_WRONG = [
  ...C11_FIELD,
  { file: CACHE, after: 'write(fresh);',
    text: '            sorted.put(String.valueOf(key), key);' },
  { file: CACHE, before: 'return erase(key);',
    text: '            sorted.remove(String.valueOf(key));' },
  scan('                found.add(e.getValue());'),
];

const C12_FIELD = [
  { file: CACHE, after: FIELDS, text: `    // C12: each value, and the keys that hold it now
    private final Map<V, Set<K>> byValue = new HashMap<>();` },
];
const C12_HELPERS = method(`    /** C12: this key now holds this value. Called under the lock. */
    private void index(V value, K key) {
        if (value == null) return;
        byValue.computeIfAbsent(value, v -> new HashSet<>()).add(key);
    }

    /** C12: this key no longer holds this value. Called under the lock. */
    private void unindex(V value, K key) {
        Set<K> keys = value == null ? null : byValue.get(value);
        if (keys == null) return;
        keys.remove(key);
        if (keys.isEmpty()) byValue.remove(value);
    }
`);
const count = first => method(`    /**
     * How many live keys hold this value. One lookup, after the entries that are
     * due have left through exit().
     */
    public int count(V value) {
        lock.lock();
        try {
${first}            Set<K> keys = byValue.get(value);
            return keys == null ? 0 : keys.size();
        } finally {
            lock.unlock();
            afterUnlock();
        }
    }

    /** The live keys that hold this value, as a copy. */
    public Set<K> keysWith(V value) {
        lock.lock();
        try {
${first}            Set<K> keys = byValue.get(value);
            return keys == null ? new HashSet<>() : new HashSet<>(keys);
        } finally {
            lock.unlock();
            afterUnlock();
        }
    }`);
const C12 = [
  ...C12_FIELD,
  { file: CACHE, after: 'tell(node, RemovalCause.REPLACED);',
    text: '            unindex(node.value, key);' },
  { file: CACHE, before: 'if (node.expiresAt < earlier) heap.add(node);',
    text: '        index(value, key);' },
  { file: CACHE, after: 'map.remove(node.key);',
    text: '        unindex(node.value, node.key);' },
  C12_HELPERS,
  count('            expireDue(Integer.MAX_VALUE);\n'),
];
const C12_WRONG = [
  ...C12_FIELD,
  { file: CACHE, after: 'write(fresh);', text: '            index(value, key);' },
  { file: CACHE, before: 'return erase(key);',
    text: `            Node<K, V> old = map.get(key);
            if (old != null) unindex(old.value, key);` },
  C12_HELPERS,
  count(''),
];

const asOf = body => method(`    /**
     * The value this key had at \`tick\`: the last write at or before it. Null
     * before the first write, and from the tick the entry stops being live. A peek.
     */
    public V getAsOf(K key, long tick) {
        lock.lock();
        try {
${body}
            return at == null ? null : at.getValue();
        } finally {
            lock.unlock();
            afterUnlock();
        }
    }`);
const C13 = [
  { file: NODE, after: 'package models;', text: '\nimport java.util.TreeMap;' },
  { file: NODE, after: 'public long version;',
    text: `    // C13: the tick of each write, and the value it wrote
    public final TreeMap<Long, V> history = new TreeMap<>();` },
  { file: CACHE, after: 'node.version = ++seq;',
    text: '        node.history.put(clock.now(), value);' },
  asOf(`            Node<K, V> node = find(key);
            if (node == null || tick >= node.expiresAt) return null;
            Map.Entry<Long, V> at = node.history.floorEntry(tick);`),
];
// The wrong version: the textbook answer bolted on beside the cache. A second map,
// written by put alone, that no exit ever clears.
const C13_WRONG = [
  { file: CACHE, after: 'import java.util.Set;', text: 'import java.util.TreeMap;' },
  { file: CACHE, after: FIELDS, text: `    // C13: per key, the tick of each write and the value it wrote
    private final Map<K, TreeMap<Long, V>> histories = new HashMap<>();` },
  { file: CACHE, after: 'write(fresh);',
    text: `            histories.computeIfAbsent(key, x -> new TreeMap<>())
                    .put(clock.now(), value);` },
  asOf(`            TreeMap<Long, V> history = histories.get(key);
            if (history == null) return null;
            Map.Entry<Long, V> at = history.floorEntry(tick);`),
];

const nth = (live) => method(`    /**
     * The n-th live key in the rule's order; 1 is the one that would leave first.
     * Under FIFO that is the n-th received. Null if there are fewer. O(n).
     */
    public K nth(int n) {
        lock.lock();
        try {
            long now = clock.now();
            for (Node<K, V> node : policy.coldFirst()) {
${live}                if (--n == 0) return node.key;
            }
            return null;
        } finally {
            lock.unlock();
        }
    }
`);
const LIVE = '                if (node.absent || node.expiresAt <= now) continue;\n';
const C35 = [
  { file: 'models/NodeList.java', before: 'public int size() {',
    text: `    /** The hottest node, or null when the list is empty. */
    public Node<K, V> first() {
        return head.next == head ? null : head.next;
    }

    /** The next node towards the cold end, or null after the coldest. */
    public Node<K, V> colder(Node<K, V> node) {
        return node.next == head ? null : node.next;
    }

    /** Every node, hottest first. */
    public Iterable<Node<K, V>> hotFirst() {
        return () -> new Iterator<>() {
            private Node<K, V> cursor = first();

            public boolean hasNext() {
                return cursor != null;
            }

            public Node<K, V> next() {
                Node<K, V> node = cursor;
                cursor = colder(node);
                return node;
            }
        };
    }
` },
  { file: 'strategies/EvictionPolicy.java', before: 'import java.util.List;',
    text: 'import java.util.ArrayList;\nimport java.util.Collections;' },
  { file: 'strategies/EvictionPolicy.java', after: 'Iterable<Node<K, V>> coldFirst();',
    text: `
    /**
     * Every node, the one the rule would evict last at the front. The default
     * turns coldFirst() round, O(n); a rule that keeps one list starts at its hot
     * end instead.
     */
    default Iterable<Node<K, V>> hotFirst() {
        List<Node<K, V>> all = new ArrayList<>();
        for (Node<K, V> node : coldFirst()) all.add(node);
        Collections.reverse(all);
        return all;
    }` },
  ...['strategies/LruPolicy.java', 'strategies/FifoPolicy.java'].map(file => ({
    file, after: 'return list.coldFirst();', skip: 1,
    text: `
    public Iterable<Node<K, V>> hotFirst() {
        return list.hotFirst();
    }` })),
  { file: 'strategies/PolicyWrapper.java', after: 'return inner.coldFirst();', skip: 1,
    text: `
    public Iterable<Node<K, V>> hotFirst() {
        return inner.hotFirst();
    }` },
  nth(LIVE),
  method(`    /**
     * The \`count\` most recent live keys, the newest first. O(count) under LRU and
     * FIFO, which start at the hot end of their list.
     */
    public List<K> recent(int count) {
        lock.lock();
        try {
            long now = clock.now();
            List<K> found = new ArrayList<>();
            for (Node<K, V> node : policy.hotFirst()) {
                if (found.size() == count) break;
                if (!node.absent && node.expiresAt > now) found.add(node.key);
            }
            return found;
        } finally {
            lock.unlock();
        }
    }

    /** What a live key costs of the capacity; 0 if it has no live value. A peek. */
    public int weightOf(K key) {
        lock.lock();
        try {
            Node<K, V> node = find(key);
            return node == null || node.absent ? 0 : node.weight;
        } finally {
            lock.unlock();
            afterUnlock();
        }
    }`),
];
// The wrong version: the order is read as it stands, so an entry whose deadline has
// passed and that nobody has swept yet is still counted.
const C35_WRONG = [
  nth(''),
  method(`    public List<K> recent(int count) {
        List<K> all = keys();
        List<K> found = new ArrayList<>();
        for (int i = all.size() - 1; i >= 0 && found.size() < count; i--) {
            found.add(all.get(i));
        }
        return found;
    }

    public int weightOf(K key) {
        lock.lock();
        try {
            Node<K, V> node = map.get(key);
            return node == null ? 0 : node.weight;
        } finally {
            lock.unlock();
        }
    }`),
];

const C37_FIELD = [
  { file: CACHE, after: 'import models.ExpiryHeap;', text: 'import models.Grouped;' },
  { file: CACHE, after: FIELDS, text: `    // C37: each group, and the keys of it the map holds
    private final Map<Object, Set<K>> groups = new HashMap<>();` },
];
const group = live => method(`    /** C37: this key left its group. Called under the lock. */
    private void ungroup(Object group, K key) {
        Set<K> members = groups.get(group);
        if (members == null) return;
        members.remove(key);
        if (members.isEmpty()) groups.remove(group);
    }

    /** The live keys of one group, in the order they were first written. A peek. */
    public List<K> group(Object group) {
        lock.lock();
        try {
            long now = clock.now();
            List<K> found = new ArrayList<>();
            for (K key : groups.getOrDefault(group, Set.of())) {
${live}
            }
            return found;
        } finally {
            lock.unlock();
        }
    }

    /**
     * Remove every entry of a group. Each one leaves through exit(), told as
     * REMOVED. Returns how many left.
     */
    public int removeGroup(Object group) {
        lock.lock();
        try {
            int removed = 0;
            for (K key : new ArrayList<>(groups.getOrDefault(group, Set.of()))) {
                if (erase(key) != null) removed++;
            }
            return removed;
        } finally {
            lock.unlock();
            afterUnlock();
        }
    }`);
const C37 = [
  ...C37_FIELD,
  { file: CACHE, after: 'map.put(key, node);',
    text: `            if (key instanceof Grouped g) {
                groups.computeIfAbsent(g.group(), x -> new LinkedHashSet<>())
                        .add(key);
            }` },
  { file: CACHE, after: 'map.remove(node.key);',
    text: '        if (node.key instanceof Grouped g) ungroup(g.group(), node.key);' },
  group(`                Node<K, V> node = map.get(key);
                if (!node.absent && node.expiresAt > now) found.add(key);`),
];
const C37_WRONG = [
  ...C37_FIELD,
  { file: CACHE, after: 'write(fresh);',
    text: `            if (key instanceof Grouped g) {
                groups.computeIfAbsent(g.group(), x -> new LinkedHashSet<>())
                        .add(key);
            }` },
  { file: CACHE, before: 'return erase(key);',
    text: '            if (key instanceof Grouped g) ungroup(g.group(), key);' },
  group('                found.add(key);'),
];

// A card with no edits is made of new files only; they are in its folder already.
const CARDS = [
  { id: 'c11-scan', edits: C11, wrong: C11_WRONG },
  { id: 'c12-count', edits: C12, wrong: C12_WRONG },
  { id: 'c13-asof', edits: C13, wrong: C13_WRONG },
  { id: 'c35-nth', edits: C35, wrong: C35_WRONG },
  { id: 'c36-querykey', edits: [] },
  { id: 'c37-subkeys', edits: C37, wrong: C37_WRONG },
  { id: 'c30-storage', edits: [] },
];

// ------------------------------------------------------------------ build

// The lines of `after` that `before` does not have, read top to bottom. Insertions
// only: if a line of `before` is missing from `after`, that is counted as lost.
function added(before, after) {
  const a = before.split('\n'), b = after.split('\n');
  const marks = [];
  let i = 0;
  for (let j = 0; j < b.length; j++) {
    if (i < a.length && a[i] === b[j]) i++;
    else marks.push(j + 1);
  }
  return { marks, lost: a.length - i };
}

function build(id, edits, extraFrom) {
  const root = path.join(HERE, id);
  const base = baseFiles();
  const patched = apply(edits);
  for (const f of base) {
    write(path.join(root, f), patched.has(f) ? patched.get(f).text
      : read(path.join(BASE, f)));
  }
  for (const from of extraFrom || []) {
    for (const f of PRODUCT.flatMap(d => javaFiles(path.join(HERE, from), d))) {
      if (!base.includes(f)) write(path.join(root, f), read(path.join(HERE, from, f)));
    }
  }
  const diff = { previous: 'design/final', files: {} };
  let lost = 0;
  for (const f of ['Main.java', ...PRODUCT.flatMap(d => javaFiles(root, d))].sort()) {
    const now = read(path.join(root, f));
    const lines = now.replace(/\n$/, '').split('\n').length;
    if (!base.includes(f)) {
      diff.files[f] = { status: 'new', lines, added: [], changed: [], removed: 0 };
      continue;
    }
    const d = added(read(path.join(BASE, f)), now);
    lost += d.lost;
    // which lines were inserted is known from the insertions themselves
    const marks = patched.has(f) ? patched.get(f).marks : [];
    diff.files[f] = { status: marks.length ? 'changed' : 'same', lines,
      added: marks, changed: [], removed: d.lost };
  }
  write(path.join(root, 'DIFF.json'), JSON.stringify(diff, null, 1) + '\n');
  return { diff, lost };
}

const costLines = [
  'What each card cost, counted from its files against design/final/ by make.js.',
  'card          new files  their lines  files opened  lines added  rewritten  untouched',
];
let rewritten = 0;
for (const card of [...CARDS, { id: 'all', edits: CARDS.flatMap(c => c.edits),
  from: CARDS.map(c => c.id) }]) {
  const { diff, lost } = build(card.id, card.edits, card.from);
  if (card.wrong) {
    const wrong = { previous: 'design/final', files: {} };
    for (const [f, made] of apply(card.wrong)) {
      write(path.join(HERE, card.id, 'drill', 'wrong', f), made.text);
      wrong.files[f] = { status: 'changed', added: made.marks };
    }
    write(path.join(HERE, card.id, 'drill', 'wrong', 'DIFF.json'),
      JSON.stringify(wrong, null, 1) + '\n');
  }
  const files = Object.values(diff.files);
  const fresh = files.filter(f => f.status === 'new');
  const opened = files.filter(f => f.status === 'changed');
  rewritten += lost;
  const cell = (v, w) => String(v).padStart(w);
  costLines.push(card.id.padEnd(13) + cell(fresh.length, 10)
    + cell(fresh.reduce((a, f) => a + f.lines, 0), 13) + cell(opened.length, 14)
    + cell(opened.reduce((a, f) => a + f.added.length, 0), 13) + cell(lost, 11)
    + cell(files.filter(f => f.status === 'same').length, 11));
  for (const [name, f] of Object.entries(diff.files)) {
    if (f.status === 'changed') {
      costLines.push(`    ${card.id} opened ${name}: ${f.added.length} lines added`);
    }
  }
}
// How many places call the one way in and the one way out: a line that calls the
// method, not the line that declares it and not stats.exit().
{
  const cache = read(path.join(BASE, CACHE)).split('\n');
  const calls = name => cache.filter(l => l.includes(name + '(')
    && !l.includes('.' + name + '(') && !l.includes('private ')
    && !l.trim().startsWith('*')).length;
  costLines.push('design/final ' + CACHE + ': calls of write() ' + calls('write')
    + ', calls of exit() ' + calls('exit'));
}
costLines.push(rewritten === 0
  ? 'VERDICT: PASS  every card is additions only: lines rewritten or removed 0'
  : `VERDICT: FAIL  ${rewritten} lines of design/final were rewritten or removed`);
write(path.join(HERE, 'runs', 'cost.txt'), costLines.join('\n') + '\n');
console.log(costLines.join('\n'));
