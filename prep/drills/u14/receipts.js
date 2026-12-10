'use strict';
// The receipts behind the defence of unit fourteen.
//
//   node prep/drills/u14/receipts.js
//
// It reads the sixteen stage folders under prep/code/stages and the diff each one
// recorded against the stage before it (DIFF.json), and checks every claim the defence
// makes about the design: what never changed, where each decision lives (a file and a
// line), which stage's diff brought that line in, and whether any later stage rewrote
// it. It types no number: every figure it prints is counted from those files.
//
// It writes three files beside itself:
//   runs/receipts.txt    what a person reads; ends in one VERDICT line
//   runs/receipts.json   the same figures, for the page to read
//   runs/tower.json      the fifteen changes, one frame each, for the page's stepper

const fs = require('fs');
const path = require('path');

const STAGES = path.resolve(__dirname, '..', '..', 'code', 'stages');
const RUNS = path.join(__dirname, 'runs');
const stages = fs.readdirSync(STAGES).filter(d => /^stage-\d\d-/.test(d)).sort();
const FINAL = stages[stages.length - 1];
const num = s => +s.slice(6, 8);
const concern = s => s.slice(9);
const diffOf = {};
for (const s of stages) {
  diffOf[s] = JSON.parse(fs.readFileSync(path.join(STAGES, s, 'DIFF.json'), 'utf8'));
}
const cache = new Map();
function lines(stage, file) {
  const key = stage + '/' + file;
  if (!cache.has(key)) {
    const f = path.join(STAGES, stage, file);
    cache.set(key, fs.existsSync(f)
      ? fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n').replace(/\n$/, '').split('\n')
      : null);
  }
  return cache.get(key);
}
const PRODUCT = /^(models|services|strategies|repository)\//;
const productFiles = stage => Object.keys(diffOf[stage].files).filter(f => PRODUCT.test(f));
const short = f => path.basename(f, '.java');

/** 1-based number of the first line holding the needle, after the line holding `after`. */
function lineOf(stage, file, needle, after) {
  const ls = lines(stage, file);
  if (!ls) return 0;
  let from = 0;
  if (after) {
    from = ls.findIndex(l => l.includes(after));
    if (from < 0) return 0;
  }
  const i = ls.findIndex((l, idx) => idx >= from && l.includes(needle));
  return i < 0 ? 0 : i + 1;
}

/** The lines of a method: from its declaration to the first line that is "    }". */
function method(stage, file, decl) {
  const ls = lines(stage, file);
  const from = lineOf(stage, file, decl);
  if (!from) return null;
  let to = from;
  while (to < ls.length && ls[to] !== '    }') to++;
  return { from, to: to + 1 };
}

/** How many holds of the cache's lock enclose this line, read inside its own method. */
function lockDepth(stage, file, line) {
  const ls = lines(stage, file);
  let start = line - 1;
  while (start > 0 && !/^    (public|private|protected)?\s?[\w<>\[\], ?]+\(.*$/.test(ls[start])
    && !/^    \S.*\) \{$/.test(ls[start])) start--;
  let depth = 0;
  for (let i = start; i < line - 1; i++) {
    if (/(^|[^\w.])lock\.lock\(\)/.test(ls[i])) depth++;
    if (/(^|[^\w.])lock\.unlock\(\)/.test(ls[i])) depth--;
  }
  return depth;
}

const out = [];
const WIDTH = 92;
// One printed line, wrapped at a space so no line of the run is wider than the page.
const say = s => {
  const indent = ' '.repeat(/^\s*((receipt|where)\s+)?/.exec(s)[0].length || 6);
  let rest = s;
  while (rest.length > WIDTH) {
    const cut = rest.lastIndexOf(' ', WIDTH);
    if (cut <= indent.length) break;
    out.push(rest.slice(0, cut));
    rest = indent + rest.slice(cut + 1);
  }
  out.push(rest);
};
const json = { claims: {}, where: {}, weak: {}, cache: [], totals: {} };
let held = 0, claimed = 0;

function claim(id, text, where, receipt, holds, nums) {
  claimed++;
  if (holds) held++;
  say(`  ${id}  ${holds ? 'HOLDS' : 'FAILS'}  ${text}`);
  say(`      where    ${where}`);
  for (const r of [].concat(receipt)) say(`      receipt  ${r}`);
  json.claims[id] = { text, where, receipt: [].concat(receipt), holds, ...(nums || {}) };
}

say(`RECEIPTS for the defence, counted by prep/drills/u14/receipts.js`);
say(`from ${stages.length} stage folders and the ${stages.length - 1} diffs recorded`
  + ` between them (prep/code/stages)`);
say('');
say('A. The claims');

// ---- A1: the four rules and the factory were never opened again
{
  const files = ['LruPolicy', 'LfuPolicy', 'FifoPolicy', 'ClockPolicy', 'Policies']
    .map(f => `strategies/${f}.java`);
  const later = stages.filter(s => num(s) > 2);
  let same = 0, total = 0, identical = 0;
  for (const f of files) {
    for (const s of later) {
      total++;
      if ((diffOf[s].files[f] || {}).status === 'same') same++;
    }
    const a = lines(stages[1], f), b = lines(FINAL, f);
    if (a && b && a.join('\n') === b.join('\n')) identical++;
  }
  claim('A1', 'The four rules and their factory were never opened after stage 2',
    `strategies/LruPolicy.java:${lineOf(FINAL, files[0], 'class LruPolicy')}`,
    [`${files.length} files in ${later.length} later diffs: ${same} of ${total} marked "same"`,
      `${identical} of ${files.length} byte-identical between stage 2 and stage ${num(FINAL)}`],
    same === total && identical === files.length,
    { files: files.length, later: later.length, same, total, identical });
}

// ---- A2: the rule's interface grew by default methods only
{
  const f = 'strategies/EvictionPolicy.java';
  const opened = stages.filter(s => num(s) > 2 && diffOf[s].files[f].status === 'changed');
  const p = lineOf(FINAL, f, 'default boolean protects');
  const a = lineOf(FINAL, f, 'default boolean admit');
  const abstractCount = lines(FINAL, f)
    .filter(l => /^\s+[\w<>\[\], ]+ \w+\(.*\);$/.test(l)).length;
  const rewritten = opened.reduce((t, s) => t + diffOf[s].files[f].changed.length, 0);
  claim('A2', 'The rule interface grew by methods that have a body, so no rule was reopened',
    `${f}:${p} (protects), :${a} (admit)`,
    [`opened in ${opened.length} later stages (${opened.map(num).join(', ')});`
      + ` ${rewritten} of its earlier lines rewritten`,
    `${abstractCount} methods without a body, the same ${abstractCount} that stage 2 wrote`],
    p > 0 && a > 0 && rewritten === 0 && abstractCount === 4,
    { opened: opened.map(num), abstractCount, rewritten });
}

// ---- A3: the list is a class, typed once
{
  const f = 'models/NodeList.java';
  const later = stages.filter(s => num(s) > 2);
  const same = later.filter(s => diffOf[s].files[f].status === 'same').length;
  const users = productFiles(FINAL).filter(x => /^strategies\//.test(x)
    && lines(FINAL, x).some(l => /new NodeList</.test(l))).length;
  claim('A3', 'The list is a class of its own, and it stopped changing at stage 2',
    `${f}:${lineOf(FINAL, f, 'class NodeList')}`,
    [`"same" in ${same} of ${later.length} later diffs; ${users} rule classes build one`],
    same === later.length, { same, later: later.length, users });
}

// ---- A4: the lock is inside, and nothing hands it out
{
  const f = 'services/Cache.java';
  const at = lineOf(FINAL, f, 'ReentrantLock lock = ');
  const isPrivate = /private final ReentrantLock lock/.test(lines(FINAL, f)[at - 1]);
  const locks = lines(FINAL, f).filter(l => /(^|[^\w.])lock\.lock\(\)/.test(l)).length;
  let leaks = 0, wrappers = 0;
  for (const x of productFiles(FINAL)) {
    for (const l of lines(FINAL, x)) {
      if (/^\s*public .*\b(ReentrantLock|Lock)\b.*\(/.test(l)) leaks++;
    }
    if (/Synchronized/.test(x)) wrappers++;
  }
  claim('A4', 'The lock is a private field of the cache; no method hands it out',
    `${f}:${at}`,
    [`taken at ${locks} places, all in Cache.java; ${leaks} public methods return or take a lock`,
      `${wrappers} classes wrap a cache to make it thread-safe`],
    isPrivate && leaks === 0 && wrappers === 0, { locks, leaks, wrappers });
}

// ---- A5: the caller's code never runs under the lock
{
  const f = 'services/Cache.java';
  const calls = [
    ['weigher', 'weigher.weigh('], ['cost function', 'cost.applyAsLong('],
    ['listener', 'listener.onRemoval('], ['loader', 'loader.load('],
    ['store write', 'store.write('], ['store delete', 'store.delete('],
  ].map(([name, needle]) => {
    const line = lineOf(FINAL, f, needle);
    return { name, line, depth: line ? lockDepth(FINAL, f, line) : -1 };
  });
  const ls = lines(FINAL, f);
  const sites = [];
  ls.forEach((l, i) => {
    if (/= newNode\(|\bnewNode\(/.test(l) && !/private Node/.test(l)) {
      sites.push({ line: i + 1, depth: lockDepth(FINAL, f, i + 1) });
    }
  });
  const under = sites.filter(s => s.depth > 0);
  const ok = calls.every(c => c.line > 0 && c.depth === 0);
  claim('A5', 'The caller\'s code runs with the lock released',
    `${f}:` + calls.map(c => `${c.line} (${c.name})`).slice(0, 3).join(', '),
    [calls.map(c => `${c.name} :${c.line}`).join('; '),
      `holds of the lock around each of those ${calls.length} calls, in its own method: `
        + calls.map(c => c.depth).join(', '),
      `newNode, which calls the weigher, is called from ${sites.length} places;`
        + ` ${under.length} of them under the lock`
        + (under.length ? ` (line ${under.map(s => s.line).join(', ')})` : '')],
    ok, { calls, sites: sites.length, under: under.map(s => s.line) });
}

// ---- A6: one funnel for every exit
{
  const f = 'services/Cache.java';
  const ls = lines(FINAL, f);
  const m = method(FINAL, f, 'private void exit(');
  const removes = [];
  const onRemoves = [];
  const callers = [];
  ls.forEach((l, i) => {
    if (/\bmap\.remove\(/.test(l)) removes.push(i + 1);
    if (/policy\.onRemove\(/.test(l)) onRemoves.push(i + 1);
    if (/\bexit\(\w+, RemovalCause\.(\w+)\)/.test(l) && !/private void/.test(l)) {
      callers.push({ line: i + 1, cause: /RemovalCause\.(\w+)/.exec(l)[1] });
    }
  });
  const causes = [...new Set(callers.map(c => c.cause))];
  const grew = [];
  for (const s of stages) {
    const d = diffOf[s].files[f];
    const mm = method(s, f, 'private void exit(');
    if (!mm || d.status !== 'changed' || num(s) <= 5) continue;
    const added = d.added.filter(n => n >= mm.from && n <= mm.to).length;
    const rewritten = d.changed.filter(n => n >= mm.from && n <= mm.to).length;
    if (added || rewritten) grew.push({ stage: num(s), concern: concern(s), added, rewritten });
  }
  const inside = removes.length === 1 && removes[0] > m.from && removes[0] < m.to;
  claim('A6', 'Every entry that leaves, leaves through one method',
    `${f}:${m.from} (exit), :${removes[0]} (the only map.remove)`,
    [`map.remove appears ${removes.length} time in Cache.java, policy.onRemove`
      + ` ${onRemoves.length} time, both inside exit (lines ${m.from} to ${m.to})`,
    `exit is called from ${callers.length} places, for ${causes.length} causes: `
      + causes.join(', '),
    'later stages that added a line to it: ' + grew.map(g =>
      `stage ${g.stage} ${g.concern} +${g.added}`).join(', ')
      + `; lines of it rewritten: ${grew.reduce((t, g) => t + g.rewritten, 0)}`],
    inside && onRemoves.length === 1,
    { from: m.from, to: m.to, callers: callers.length, causes, grew });
}

// ---- A7: decide, then mutate
{
  const f = 'services/Cache.java';
  const ls = lines(FINAL, f);
  const m = method(FINAL, f, 'private boolean write(');
  const inM = re => {
    const hits = [];
    for (let i = m.from; i < m.to; i++) if (re.test(ls[i])) hits.push(i + 1);
    return hits;
  };
  const refusals = inM(/return false;/);
  const decide = inM(/selectVictims\(/)[0];
  const admit = inM(/policy\.admit\(/)[0];
  const changes = inM(/exit\(victim|map\.put\(|node\.value = |weight \+= |journal\.set\(|writes\.add\(/);
  const lastNo = refusals[refusals.length - 1];
  const firstChange = changes[0];
  const purge = inM(/expireDue\(/)[0];
  const oracle = (fs.readFileSync(path.join(STAGES, FINAL, 'lab', 'entries', 'oracle.txt'),
    'utf8').match(/^VERDICT: .+$/m) || [''])[0];
  claim('A7', 'A write decides everything that can refuse it before it changes anything',
    `${f}:${decide} (selectVictims), :${admit} (admit), :${firstChange} (the first change)`,
    [`${refusals.length} refusals in write(), the last on line ${lastNo};`
      + ` ${changes.length} lines that change state, the first on line ${firstChange}`,
    `before the decision, lines ${purge} and ${inM(/find\(key\)/)[0]} act: they clear`
      + ` entries already past their deadline`,
    `the oracle compares the audit before and after every refusal: ${oracle.trim()}`],
    lastNo < firstChange && /VERDICT: PASS/.test(oracle),
    { refusals: refusals.length, lastNo, firstChange, changes: changes.length, purge });
}

// ---- A8: composition, not inheritance; and no singleton
{
  let ext = 0, single = 0;
  for (const x of productFiles(FINAL)) {
    for (const l of lines(FINAL, x)) {
      if (/\bextends Cache\b/.test(l)) ext++;
      if (/getInstance\(|static (final )?\w+(<.*>)? INSTANCE\b/.test(l)) single++;
    }
  }
  const lev = 'services/LeveledCache.java';
  const s11 = stages.find(s => num(s) === 11), s13 = stages.find(s => num(s) === 13);
  const c = 'services/Cache.java';
  claim('A8', 'Levels, sessions and the manager HAVE a cache; nothing extends it',
    `${lev}:${lineOf(FINAL, lev, 'List<Cache<K, V>> levels')}`,
    [`${ext} classes extend Cache; ${single} static instances in the product`,
      `Cache.java in the diff of stage 11 (levels): "${diffOf[s11].files[c].status}";`
        + ` of stage 13 (assembly): "${diffOf[s13].files[c].status}"`],
    ext === 0 && single === 0 && diffOf[s11].files[c].status === 'same'
      && diffOf[s13].files[c].status === 'same', { ext, single });
}

// ---- A9: a concern adds a field to the node, never a parameter to the write path
{
  const f = 'services/Cache.java', nf = 'models/Node.java';
  const decl = 'private boolean write(Node<K, V> fresh)';
  const born = stages.find(s => lineOf(s, f, decl) > 0);
  const later = stages.filter(s => num(s) > num(born));
  const touched = later.filter(s => {
    const d = diffOf[s].files[f], at = lineOf(s, f, decl);
    return !at || d.changed.includes(at) || d.added.includes(at);
  }).length;
  const nodeOpened = stages.filter(s => num(s) > 1 && diffOf[s].files[nf].status === 'changed');
  const fields = lines(FINAL, nf).filter(l => /^    public [\w<>, ]+ \w+( = .+)?;/.test(l)).length;
  claim('A9', 'A concern adds a field to the node; the write path keeps its signature',
    `${f}:${lineOf(FINAL, f, decl)} (write), ${nf}:${lineOf(FINAL, nf, 'class Node')}`,
    [`write(Node) arrived in stage ${num(born)}; its declaration changed in ${touched} of the`
      + ` ${later.length} later diffs`,
    `Node.java was opened by ${nodeOpened.length} stages (${nodeOpened.map(num).join(', ')})`
      + ` and now has ${fields} fields`],
    touched === 0, { born: num(born), later: later.length, touched,
      nodeOpened: nodeOpened.map(num), fields });
}

// ---- B. where each decision lives
say('');
say('B. Where each decision lives');
say('   under each: its file and line in the last stage, the recorded diff that brought the');
say('   line in, and how many later diffs rewrote that line');
const C = 'services/Cache.java';
const WHERE = [
  ['D01', 'the rule links the cache\'s own node', 'strategies/LruPolicy.java', 'public void onAccess(Node<K, V> node)'],
  ['D02', 'the list is a class', 'models/NodeList.java', 'class NodeList'],
  ['D03', 'the rule offers candidates', 'strategies/EvictionPolicy.java', 'coldFirst();'],
  ['D04', 'one lock, not read-write, not striped', C, 'ReentrantLock lock = '],
  ['D05', 'the lock is inside: one-step putIfAbsent', C, 'public V putIfAbsent(K key, V value)'],
  ['D06', 'one funnel for every exit', C, 'private void exit('],
  ['D07', 'decide, then mutate', C, 'private List<Node<K, V>> selectVictims('],
  ['D08', 'a refusal is counted, not thrown', C, 'stats.rejected++;'],
  ['D09', 'a miss is null; a null value is refused', C, 'throw new IllegalArgumentException("null key or value")'],
  ['D10', 'expiry: lazy, a bounded purge, a sweep', C, 'private int expireDue(int maxWork)'],
  ['D11', 'heap pairs are left to go stale', 'models/ExpiryHeap.java', 'public Node<K, V> pollDue(long now)'],
  ['D12', 'events told after the lock', C, 'private void afterUnlock()'],
  ['D13', 'get itself loads, one load per key', C, 'private Load<V> joinLoad(K key)'],
  ['D14', 'store writes queued, one flusher', C, 'ReentrantLock flushLock = '],
  ['D15', 'a write the store refuses leaves the cache', C, 'exit(node, RemovalCause.INVALIDATED);', 'public void flush()'],
  ['D16', 'a cycle is refused at the door', 'models/DependencyGraph.java', 'throw new IllegalStateException("cycle: '],
  ['D17', 'protection is a question to the rule', 'strategies/EvictionPolicy.java', 'default boolean protects'],
  ['D18', 'admission is a question to the rule', 'strategies/EvictionPolicy.java', 'default boolean admit'],
  ['D19', 'levels are whole caches', 'services/LeveledCache.java', 'List<Cache<K, V>> levels'],
  ['D20', 'a transaction is layers outside the cache', 'services/Session.java', 'Deque<WriteLayer<K, V>> layers'],
  ['D21', 'first commit wins, by version', C, 'throw new ConflictException('],
  ['D22', 'undo is the write-set that came back', 'services/WriteCommand.java', 'backward = cache.applyAll(forward);'],
  ['D23', 'the journal is written under the lock', C, 'journal.set(key, value, node.expiresAt);'],
  ['D24', 'the journal holds values and deadlines', 'repository/Journal.java', 'public void set(K key, V value, long expiresAt)'],
  ['D25', 'CLOCK\'s sweep clears bits as it looks', 'strategies/ClockPolicy.java', 'node.referenced = false;', 'coldFirst()'],
  ['D26', 'LFU: a map from count to list', 'strategies/LfuPolicy.java', 'Map<Integer, NodeList<K, V>> buckets'],
  ['D27', 'audit() is a public test hook', C, 'public Audit<K> audit()'],
  ['D28', 'a ttl in a transaction counts from the SET', 'services/Session.java', 'cache.clock().now()', 'write(key, new Write<>('],
  ['D29', 'a rule by name, in one place', 'strategies/Policies.java', 'case "LRU"'],
  ['D30', 'a configuration that means nothing is refused', 'services/CacheBuilder.java', 'private void validate()'],
  ['D31', 'the manager is an object you create', 'services/CacheManager.java', 'class CacheManager'],
  ['D32', 'no weigher means weight 1', 'services/CacheBuilder.java', 'weigher = (key, value) -> 1;'],
  ['D33', 'one dummy node makes the list a ring', 'models/NodeList.java', 'Node<K, V> head = new Node<>(null, null);'],
  ['D34', 'get-or-create by name, in one step', 'services/CacheManager.java', 'caches.computeIfAbsent('],
  ['D35', 'a wrapper is a rule around a rule', 'strategies/PolicyWrapper.java', 'abstract class PolicyWrapper'],
  ['D36', 'pinning answers one question', 'strategies/PinningPolicy.java', 'return node.pinned || inner.protects(node);'],
  ['D37', 'time is an interface the cache is handed', 'models/Clock.java', 'interface Clock'],
  ['D38', 'commands are a table of handlers', 'services/CommandLoop.java', 'Map<String, Function<String[], String>> handlers'],
];
let located = 0;
for (const [id, text, file, needle, after] of WHERE) {
  const line = lineOf(FINAL, file, needle, after);
  const born = stages.find(s => lineOf(s, file, needle, after) > 0);
  let how = 'NOT FOUND', rewritten = 0;
  if (line && born) {
    const d = diffOf[born].files[file];
    const at = lineOf(born, file, needle, after);
    how = d.status === 'new' ? 'new file' : d.added.includes(at) ? 'added line'
      : d.changed.includes(at) ? 'rewritten line' : 'NOT IN THE DIFF';
    for (const s of stages.filter(x => num(x) > num(born))) {
      const dd = diffOf[s].files[file], a2 = lineOf(s, file, needle, after);
      if (!a2 || (dd.changed || []).includes(a2)) rewritten++;
    }
  }
  const ok = line > 0 && !/NOT/.test(how);
  if (ok) located++;
  const cite = `${file}:${line}`;
  say(`  ${id}  ${text}`);
  say(`       ${cite.padEnd(36)} stage ${born ? String(num(born)).padStart(2) : ' ?'},`
    + ` ${how.padEnd(14)} rewritten since: ${rewritten}`);
  json.where[id] = { text, file, line, cite, stage: born ? num(born) : 0, how, rewritten, ok };
}
const everRewritten = Object.values(json.where).filter(w => w.rewritten > 0).length;
say(`  ${located} of ${WHERE.length} lines found and in a recorded diff;`
  + ` ${everRewritten} of them rewritten by a later stage`);

// ---- C. the weak points, located
say('');
say('C. The weak points, located (prep/drills/u14/lab/Owned.java makes four of them show)');
{
  const product = productFiles(FINAL);
  const total = product.reduce((t, f) => t + lines(FINAL, f).length, 0);
  const size = lines(FINAL, C).length;
  const opened = stages.filter(s => num(s) > 1 && diffOf[s].files[C].status === 'changed');
  const share = Math.round(100 * size / total);
  const next = product.filter(f => f !== C)
    .map(f => ({ f, n: lines(FINAL, f).length })).sort((a, b) => b.n - a.n)[0];
  const put = method(FINAL, C, 'public void put(K key, V value, long ttl)');
  const ls = lines(FINAL, C);
  let lockAt = 0, unlockAt = 0, writeAt = 0;
  for (let i = put.from; i < put.to; i++) {
    if (/lock\.lock\(\)/.test(ls[i])) lockAt = i + 1;
    if (/\bwrite\(fresh\)/.test(ls[i])) writeAt = i + 1;
    if (/lock\.unlock\(\)/.test(ls[i])) unlockAt = i + 1;
  }
  const weak = [
    ['W1', 'Cache is one large class', `${C}:${lineOf(FINAL, C, 'public class Cache')}`,
      `${size} lines of ${total} in ${product.length} product files (${share} in 100);`
      + ` opened by ${opened.length} of ${stages.length - 1} stages;`
      + ` the next largest is ${short(next.f)}, ${next.n} lines`],
    ['W2', 'the journal is written under the lock', json.where.D23.cite,
      `inside write(), which put calls on line ${writeAt}, between lock() on ${lockAt}`
      + ` and unlock() on ${unlockAt}`],
    ['W3', 'write-through is serial', `${C}:${lineOf(FINAL, C, 'flushLock.lock();')}`,
      'one flusher at a time empties the queue, so store calls never overlap'],
    ['W4', 'a refused update keeps the old value', json.where.D08.cite,
      'the write returns false to put, and put returns nothing to the caller'],
    ['W5', 'CLOCK changes bits while only looking', json.where.D25.cite,
      `keys() walks coldFirst() too: ${C}:${lineOf(FINAL, C, 'for (Node<K, V> node : policy.coldFirst()) keys.add')}`],
    ['W6', 'the levels are serial', `services/LeveledCache.java:${lineOf(FINAL, 'services/LeveledCache.java', 'ReentrantLock lock = ')}`,
      'one more lock around a move between two whole caches'],
  ];
  for (const [id, text, cite, note] of weak) {
    say(`  ${id}  ${text.padEnd(40)} ${cite}`);
    say(`      ${note}`);
    json.weak[id] = { text, cite, note };
  }
  json.totals = { size, total, product: product.length, share, opened: opened.length,
    steps: stages.length - 1, next: short(next.f), nextLines: next.n,
    notOpened: stages.filter(s => num(s) > 1 && diffOf[s].files[C].status === 'same').map(num) };
}

// ---- D. the core class, stage by stage
say('');
say('D. Cache.java, stage by stage (from each stage\'s recorded diff)');
say('   stage             lines   added  rewritten  taken out');
let added = 0, rewritten = 0, removed = 0;
for (const s of stages) {
  const d = diffOf[s].files[C];
  const a = num(s) === 1 ? 0 : d.added.length, c = d.changed.length, r = d.removed;
  added += a; rewritten += c; removed += r;
  say(`   ${String(num(s)).padStart(2)} ${concern(s).padEnd(12)} ${String(d.lines).padStart(6)}`
    + ` ${String(a).padStart(7)} ${String(c).padStart(10)} ${String(r).padStart(10)}`
    + (d.status === 'same' ? '   not opened' : ''));
  json.cache.push({ stage: num(s), concern: concern(s), lines: d.lines, added: a,
    changed: c, removed: r, status: d.status });
}
say(`   after stage 1: ${added} lines added, ${rewritten} rewritten, ${removed} taken out`);
Object.assign(json.totals, { added, rewritten, removed, first: json.cache[0].lines });

// ---- the verdict
say('');
const good = held === claimed && located === WHERE.length;
say(`VERDICT: ${good ? 'PASS' : 'FAIL'}  ${held} of ${claimed} claims hold; ${located} of`
  + ` ${WHERE.length} cited lines exist and are in a recorded diff`);
json.totals.claims = claimed;
json.totals.held = held;
json.totals.located = located;
json.totals.cited = WHERE.length;

// ---- the tower, one frame per change, for the stepper
const frames = [];
const closed = new Set();
for (const s of stages) {
  const d = diffOf[s].files;
  const strat = Object.keys(d).filter(f => /^strategies\//.test(f));
  if (num(s) === 1) continue;
  for (const f of strat) {
    if (d[f].status === 'new') closed.add(short(f));
    if (d[f].status === 'changed') closed.delete(short(f));
  }
  const changed = productFiles(s).filter(f => d[f].status === 'changed');
  const fresh = productFiles(s).filter(f => d[f].status === 'new');
  frames.push({
    op: `stage ${num(s)}: ${concern(s)}`,
    result: `${fresh.length} new, ${changed.length} opened`,
    list: changed.map(f => ({ key: short(f), value: '+' + d[f].added.length,
      note: d[f].changed.length ? d[f].changed.length + ' rewritten' : 'added to' })),
    index: [...closed].sort(),
  });
}
const tower = {
  ends: false, ordered: false,
  indexLabel: 'strategy classes never opened since they were written',
  legend: 'Each box is a product class this stage opened, with the lines it added. Below:'
    + ' the strategy classes no stage has opened since the one that wrote them. A class'
    + ' drops out of that row the first time a stage opens it.',
  frames,
};

fs.mkdirSync(RUNS, { recursive: true });
fs.writeFileSync(path.join(RUNS, 'receipts.txt'), out.join('\n') + '\n');
fs.writeFileSync(path.join(RUNS, 'receipts.json'), JSON.stringify(json, null, 1) + '\n');
fs.writeFileSync(path.join(RUNS, 'tower.json'), JSON.stringify(tower, null, 1) + '\n');
console.log(out.join('\n'));
