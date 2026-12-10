'use strict';
// Unit 9: entries computed from other entries, in eight steps, on the cache of unit
// eight. Nothing is shown finished first: the graph, the edge, the drop, the cascade in
// the one way out, the two guards, the family, the refusal of a cycle, the recompute
// after the lock and Kahn's order each arrive at the step whose run needed them. The
// stage's files come last, as the result.

const {
  c3, t, k, n, g, p, steps, table, fileBench, flow, pointedAt, diffBench, run, stepper,
  predict, check, say, defend, figure, completion, cold, ladder,
} = require('../dsl');

const S = 'stage-09-depend';
const R = name => 'lab/u09/runs/' + name;
const STEP = (no, file) => `lab/u09/steps/s${no}/${file || 'Cache.java'}`;
const GRAPH = no => STEP(no, 'DependencyGraph.java');
const stepRun = (no, opts) => run({ stage: S, file: R(`s${no}.txt`),
  by: STEP(no, 'Run.java'), ...(opts || {}) });

const SVG_G = '<g font-family="IBM Plex Sans, sans-serif" font-size="13"'
  + ' fill="currentColor">';
const MONO = 'font-family="IBM Plex Mono, monospace"';
const ARROW = id => `<defs><marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5"
 markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z"
 fill="currentColor"/></marker></defs>`;
const box = (x, y, w, h, extra) => `<rect x="${x}" y="${y}" width="${w}" height="${h}"
 rx="6" fill="none" stroke="currentColor" ${extra || ''}/>`;
const node = (x, y, name, extra) => box(x, y, 96, 34, extra)
  + `<text x="${x + 48}" y="${y + 22}" text-anchor="middle" ${MONO}>${name}</text>`;
const line = (x1, y1, x2, y2, id) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"
 stroke="currentColor" marker-end="url(#${id})"/>`;

// ---------------------------------------------------------------- the drawings

const figGraph = figure({
  svg: `<svg viewBox="0 0 720 270" role="img" aria-label="Four entries. Price and tax
 at the top, total under them with an arrow from each, invoice under total with an arrow
 from total. Beside the drawing, the same three edges written twice: once as a map from
 each child to its parents, once as a map from each parent to its children.">
 ${ARROW('gr')}${SVG_G}
 ${node(40, 30, 'price')}${node(190, 30, 'tax')}
 ${node(115, 120, 'total')}
 ${node(115, 210, 'invoice')}
 ${line(88, 64, 148, 116, 'gr')}${line(238, 64, 180, 116, 'gr')}
 ${line(163, 154, 163, 206, 'gr')}
 <text x="20" y="100">a change</text><text x="20" y="116">travels down</text>
 <text x="360" y="44" font-weight="600">parents: child, what it is computed from</text>
 <text x="360" y="68" ${MONO}>total   -> [price, tax]</text>
 <text x="360" y="88" ${MONO}>invoice -> [total]</text>
 <text x="360" y="112">asked by: "would this edge close a ring?"</text>
 <text x="360" y="158" font-weight="600">children: parent, what is computed from it</text>
 <text x="360" y="182" ${MONO}>price -> [total]</text>
 <text x="360" y="202" ${MONO}>tax   -> [total]</text>
 <text x="360" y="222" ${MONO}>total -> [invoice]</text>
 <text x="360" y="246">asked by: "price changed; who is now wrong?"</text>
 </g></svg>`,
  caption: `One edge, stored twice. Each of the two questions the cache asks walks in
one direction only, so each direction gets its own map and neither question has to
search.`,
});

const figKahn = figure({
  svg: `<svg viewBox="0 0 720 300" role="img" aria-label="Kahn's algorithm on two
 entries below price. Invoice is computed from price and from total; total is computed
 from price and tax. Each entry below price counts its parents that are also below
 price: total counts none, invoice counts one. Total is ready first. Placing total takes
 one off invoice's count, which makes invoice ready.">
 ${ARROW('kh')}${SVG_G}
 ${node(40, 30, 'price', 'stroke-dasharray="5 4"')}${node(250, 30, 'tax', 'stroke-dasharray="5 4"')}
 ${node(170, 120, 'total')}
 ${node(40, 220, 'invoice')}
 ${line(110, 64, 196, 116, 'kh')}${line(292, 64, 236, 116, 'kh')}
 ${line(196, 154, 112, 216, 'kh')}${line(72, 64, 78, 216, 'kh')}
 <text x="20" y="290">dashed: not in the list. price already has its new value.</text>
 <text x="400" y="40" font-weight="600">waiting = parents still to be placed</text>
 <text x="400" y="70" ${MONO}>start     total 0   invoice 1</text>
 <text x="400" y="90">ready: total. Nothing it waits for is in the list.</text>
 <text x="400" y="126" ${MONO}>place total</text>
 <text x="400" y="146" ${MONO}>          invoice 1 - 1 = 0</text>
 <text x="400" y="166">ready: invoice.</text>
 <text x="400" y="202" ${MONO}>place invoice</text>
 <text x="400" y="232" font-weight="600">order: total, invoice</text>
 <text x="400" y="256">A walk down from price met invoice first.</text>
 </g></svg>`,
  caption: `An entry is placed only when its count reaches zero, and its count reaches
zero only when every parent of it in the list has been placed. That sentence is the whole
algorithm.`,
});

const figAfter = figure({
  svg: `<svg viewBox="0 0 720 220" role="img" aria-label="A put of price in two parts.
 Under the lock: store the value, ask the graph for the order, put those keys in a queue.
 Then the lock is released. After it: take the first key, call the loader with the lock
 free, take the lock only to store the answer, and again for the next key.">
 ${ARROW('af')}${SVG_G}
 ${box(20, 30, 300, 150)}
 <text x="36" y="54" font-weight="600">under the lock</text>
 <text x="36" y="82">store price = 200</text>
 <text x="36" y="106">order(price): total, invoice</text>
 <text x="36" y="130">stale = [total, invoice]</text>
 <text x="36" y="158">no loader is called here</text>
 ${box(400, 30, 300, 150, 'stroke-dasharray="5 4"')}
 <text x="416" y="54" font-weight="600">after the lock is released</text>
 <text x="416" y="82">take total; the loader runs, lock free</text>
 <text x="416" y="106">lock, store total, unlock</text>
 <text x="416" y="130">take invoice; the loader runs</text>
 <text x="416" y="158">lock, store invoice, unlock</text>
 ${line(320, 105, 394, 105, 'af')}
 <text x="20" y="208">The left box decides WHAT is stale and in what order. The right
 box is the only place the caller's code runs.</text>
 </g></svg>`,
  caption: `The same split as the listener of unit five and the loader of unit seven:
what the cache decides, it decides under the lock; what belongs to the caller runs after
it.`,
});

const UNCHANGED = [
  'BytesMain.java', 'ExitsMain.java', 'ExpiryMain.java', 'LoadingMain.java',
  'RulesMain.java', 'StoreMain.java', 'ThreadsMain.java',
  'models/CacheStats.java', 'models/Clock.java', 'models/ExpiryHeap.java',
  'models/Load.java', 'models/ManualClock.java', 'models/Node.java',
  'models/NodeList.java', 'models/RemovalEvent.java', 'models/StoreWrite.java',
  'repository/MapStore.java', 'repository/Store.java',
  'strategies/ClockPolicy.java', 'strategies/EvictionPolicy.java',
  'strategies/ExpireAfterAccess.java', 'strategies/ExpireAfterWrite.java',
  'strategies/ExpiryPolicy.java', 'strategies/FifoPolicy.java',
  'strategies/LfuPolicy.java', 'strategies/Loader.java', 'strategies/LruPolicy.java',
  'strategies/Policies.java', 'strategies/RemovalListener.java',
  'strategies/Weigher.java', 'strategies/WriteBehind.java',
  'strategies/WritePolicy.java', 'strategies/WriteThrough.java',
];

module.exports = {
  repMinutes: 35,
  lede: `You hold the cache of unit eight: one lock, expiry, one way out, a byte budget,
a loader, a store behind. Every entry so far stands alone. An interviewer now says "some
of these values are computed from others; when one changes, the ones built on it must not
be served". Eight small steps teach the cache which entry is computed from which, and end
at two rules: a dependency that would close a ring is refused when it is declared, and whatever is
recomputed is recomputed after everything it depends on. Every step is a program that was
run, every name arrives at the step that needed it, and the stage's files come last.`,

  sections: [
    // ------------------------------------------------------------------ 1
    {
      id: 'stale', kind: 'mechanism', covers: ['K09'],
      short: 'A value computed from two others',
      nofig: 'one run of three lines; the entries and their edges are drawn in the next'
        + ' section, where the cache first holds them',
      question: 'What does the cache of unit eight answer for a value whose inputs changed?',
      parts: [
        p(`Three entries: a ${k('price')}, a ${k('tax')}, and a ${k('total')} that some`
          + ` code worked out by adding the two. The cache stores all three the same way:`
          + ` a key and a value. That ${k('total')} came from the other two is a fact`
          + ` about the program, and the cache was not told it.`),
        { part: 'step1', title: 'Step 1: the cache as it stands',
          html:
          p(`Start from the cache of unit eight and change nothing. Put ${k('price')}`
            + ` = ${g(100)} and ${k('tax')} = ${g(18)}. Read both, add them, put`
            + ` ${k('total')} = ${g(118)}. Then put ${k('price')} = ${g(200)}.`)
          + predict({ id: 'p-s1',
            q: `What does the cache answer for ${k('total')} now, and is that a hit or a`
              + ` miss?`,
            keys: '118|hit|old',
            a: `${g(118)}, as a hit. Nothing about ${k('total')} changed as far as the`
              + ` cache can see: nobody wrote it, removed it, or let it expire.` })
          + predict({ id: 'p-s1b',
            q: `Could the caller fix this from outside, by removing ${k('total')}`
              + ` whenever it puts ${k('price')}?`,
            keys: 'yes|every|forget|all',
            a: `For one caller and one computed value, yes. But then every piece of`
              + ` code that writes ${k('price')} has to know everything computed from`
              + ` it, and everything computed from THAT. The knowledge is spread over`
              + ` the callers and the first one who forgets serves a wrong total.` })
          + predict({ id: 'p-s1c',
            q: `Unit three gave entries a time to live. Would a short one on`
              + ` ${k('total')} fix this?`,
            keys: 'no|until|window|still|bound',
            a: `It bounds the damage and does not remove it: ${k('total')} is wrong`
              + ` from the moment ${k('price')} changes until its deadline, and`
              + ` between changes it is thrown away while still right. A deadline is`
              + ` a guess about when the inputs change. Here the cache can be told`
              + ` exactly when they do.` })
          + stepRun(1)
          + check({
            q: `Which piece of information is missing from the cache, stated as`
              + ` data: what would have to be stored, and about which keys?`,
            a: `A pair of keys with a direction: "${k('total')} is computed from`
              + ` ${k('price')}", and another for ${k('tax')}. Not the formula. The`
              + ` cache does not need to know HOW total is computed to know that it`
              + ` is no longer right.` })
          + p(`The cache answered ${n('118', S, R('s1.txt'))} for a total whose inputs`
            + ` add up to ${n('218', S, R('s1.txt'))}. It is not a bug in the cache of`
            + ` unit eight; it is a thing that cache cannot know. So the first thing to`
            + ` add is a way to tell it.`)
          + say(`A cache entry computed from other entries goes stale when they change,`
            + ` and the cache cannot see it: here total stayed`
            + ` ${n('118', S, R('s1.txt'))} after price moved. The cache has to be told`
            + ` which entry is computed from which.`,
          { from: 'measured', stage: S, run: R('s1.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 2
    {
      id: 'graph', kind: 'mechanism', covers: ['V9.03', 'F16', 'K09'],
      short: 'An edge, and a change that drops what hangs from it',
      question: 'Where does "total is computed from price" live, and what uses it?',
      parts: [
        p(`"${k('total')} is computed from ${k('price')}" is a pair of keys with a`
          + ` direction. Call the pair an ${t('edge')}, the computed one the`
          + ` ${t('child entry', 'child')} and the one it is computed from the`
          + ` ${t('parent entry', 'parent')}. All the edges together are a`
          + ` ${t('dependency graph')}. Everything computed from a key, directly or`
          + ` through others, is that key's ${t('dependents')}.`),
        figGraph,
        { part: 'step2', title: 'Step 2: the cache is told, and a put acts on it',
          html:
          p(`The graph is its own small class and knows nothing about the cache: no`
            + ` node, no lock, no values. It holds keys. It is drawn above: the same`
            + ` edge is stored in two maps, one for each direction a question can walk.`
            + ` At this step it can do two things: take an edge, and list the`
            + ` dependents of a key.`)
          + p(`The cost of the list, before reading it: nothing at all when no entry`
            + ` depends on the key, which is one lookup in ${k('children')}. Otherwise a`
            + ` walk that visits each dependent once and looks at each edge out of it`
            + ` once.`)
          + fileBench({ stage: S, file: GRAPH(2), notes: [
            { lines: '19-22', text: `One edge, two entries: ${k('parents')} answers`
              + ` "what is this computed from?", ${k('children')} answers "what is`
              + ` computed from this?". A ${k('LinkedHashSet')} so that the same edge`
              + ` declared twice is one edge, and the order of declaration is kept.` },
            { lines: '25-28', text: `Both maps are written in the same two lines. No`
              + ` other code may write one of them alone.` },
            { lines: '34-45', text: `The first line is the fast path every put takes`
              + ` when nothing depends on its key. The rest walks down the children; the`
              + ` set stops a dependent reached by two paths being listed twice.` },
            { lines: '48-54', text: `For the invariant sheet: a copy, so the sheet`
              + ` cannot change the graph by reading it.` },
          ] })
          + flow(`The cache gets one field for it. It is created with the cache and is`
            + ` empty until somebody declares an edge:`)
          + diffBench({
            broken: { stage: S, file: STEP(1), from: 61, to: 62, word: 'unit eight',
              label: 'unit eight\'s fields' },
            fixed: { stage: S, file: STEP(2), from: 62, to: 64, word: 'step 2',
              label: 'step 2' } })
          + predict({ id: 'p-s2a',
            q: `${k('addDependency(child, parent)')} is a public method on a cache that`
              + ` other threads are using. Which two things must it do before it`
              + ` touches the graph?`,
            keys: 'lock|live|exist|both|in the cache',
            a: `Take the cache's lock, and check that both keys are live entries. An`
              + ` edge to a key the cache does not hold describes nothing. The check`
              + ` uses ${k('find')}, so an expired entry counts as absent.` })
          + flow(`A new block at the end of the cache: the method that takes an edge,`
            + ` and the method that acts on a change.`)
          + diffBench({
            broken: { stage: S, file: STEP(1), from: 705, to: 707, word: 'unit eight',
              label: 'unit eight: flushQuietly ends, stats begins' },
            fixed: { stage: S, file: STEP(2), from: 708, to: 741, word: 'step 2',
              label: 'step 2: the dependencies block' } })
          + p(`${k('dependentsChanged')} drops each dependent through ${k('exit')},`
            + ` the one way out of unit five, with a new cause,`
            + ` ${k('RemovalCause.DEPENDENCY')}. So a listener hears it, the weight`
            + ` goes down, and the statistics count it, with no new code for any of`
            + ` the three. Where is it called? Only where a value CHANGES: the branch`
            + ` of ${k('write')} that updates a held key. A new key cannot have`
            + ` dependents yet.`)
          + diffBench({
            broken: { stage: S, file: STEP(1), from: 305, to: 316, word: 'unit eight',
              label: 'unit eight: write, a held key' },
            fixed: { stage: S, file: STEP(2), from: 307, to: 319, word: 'step 2',
              label: 'step 2: one more line' } })
          + predict({ id: 'p-s2b',
            q: `${k('total')} from ${k('price')} and ${k('tax')}; ${k('invoice')} from`
              + ` ${k('total')}. Put ${k('price')} = ${g(200)}. Which keys are left,`
              + ` and what does the listener hear, in order?`,
            keys: 'tax|price|REPLACED|DEPENDENCY',
            a: `${k('[tax, price]')}. The listener hears ${k('REPLACED price')}, then`
              + ` ${k('DEPENDENCY total')}, then ${k('DEPENDENCY invoice')}:`
              + ` ${k('invoice')} is not computed from ${k('price')} directly, but the`
              + ` walk reaches it through ${k('total')}.` })
          + stepRun(2, { to: 7 })
          + p(`The put did what was asked. But read the two lines after it. The two`
            + ` entries are gone and the graph still holds their edges: three lines of`
            + ` the sheet, all ${k('I15')}, "every edge joins two live entries". The`
            + ` graph was never told that an entry left. And the second half of the run`
            + ` is the same gap from the other side:`)
          + predict({ id: 'p-s2c',
            q: `A fresh cache with the same four entries and three edges.`
              + ` ${k('remove(tax)')}. Nothing was put. What does the cache now answer`
              + ` for ${k('total')}?`,
            keys: '118|still|same',
            a: `${g(118)}, a hit. ${k('remove')} goes through ${k('exit')}, and`
              + ` ${k('exit')} knows nothing about the graph. A total computed from a`
              + ` tax that no longer exists is still served.` })
          + stepRun(2, { from: 8 })
          + check({
            q: `Both gaps are about an entry LEAVING. How many places in the cache`
              + ` would have to learn about the graph to close them: remove, clear,`
              + ` expiry, eviction, invalidate, a failed store write?`,
            a: `One. Every one of those ends in ${k('exit')}. Unit five built the`
              + ` funnel so that a listener is told once; unit six used it to keep the`
              + ` weight right; it is about to be used a third time.` })
          + say(`The cache keeps a dependency graph: an edge says a child is computed`
            + ` from a parent. A put that changes a value drops everything computed`
            + ` from it, each through the one way out with the cause DEPENDENCY. Here`
            + ` it dropped ${n('2', S, R('s2.txt'))} dependents, and the sheet showed`
            + ` their edges outliving them.`,
          { from: 'measured', stage: S, run: R('s2.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 3
    {
      id: 'exit', kind: 'mechanism', covers: ['V9.03', 'F16'],
      short: 'An exit takes its edges and its dependents',
      nofig: 'four lines added to one method, shown as a diff beside their reason; the'
        + ' graph they walk is drawn in the section above',
      question: 'What must happen to the graph, and to the children, when an entry leaves?',
      parts: [
        { part: 'step3', title: 'Step 3: four lines in the one way out',
          html:
          p(`Two things are owed when an entry leaves, whatever the cause. The graph`
            + ` must forget the key and every edge that touches it. And whatever was`
            + ` computed from it is now computed from nothing, so it leaves too.`)
          + p(`The graph gets the method for the first: ${k('remove(key)')}. It takes`
            + ` the key out of both maps, on both sides of every edge, and hands back`
            + ` the keys that depended on it directly, which is exactly what the cache`
            + ` needs for the second. Its cost: one step per edge that touches the key.`)
          + diffBench({
            broken: { stage: S, file: GRAPH(2), from: 45, to: 48, word: 'step 2',
              label: 'step 2: after order comes edges' },
            fixed: { stage: S, file: GRAPH(3), from: 45, to: 69, word: 'step 3',
              label: 'step 3: remove, and its helper' } })
          + predict({ id: 'p-s3a',
            q: `${k('exit(node)')} now ends by asking the graph to remove the key, and`
              + ` gets the direct dependents back. What does it do with each one?`,
            keys: 'exit|same|recurs|itself',
            a: `Calls ${k('exit')} on it, with the cause ${k('DEPENDENCY')}. That call`
              + ` does the same for ITS dependents. The whole subtree leaves, each`
              + ` entry told once, by a method calling itself.` })
          + diffBench({
            broken: { stage: S, file: STEP(2), from: 419, to: 430, word: 'step 2',
              label: 'step 2: the one way out' },
            fixed: { stage: S, file: STEP(3), from: 419, to: 434, word: 'step 3',
              label: 'step 3: the dependents leave too' } })
          + p(`That is the whole ${t('cascade')}: a loop of four lines. It is short`
            + ` because there is one way out. Its cost is one exit per entry in the`
            + ` subtree, and its depth is the longest chain of dependencies below the`
            + ` entry, since each level is a call inside the one above.`)
          + predict({ id: 'p-s3c',
            q: `The put of ${k('price')} drops ${k('total')} through ${k('exit')},`
              + ` and ${k('dependentsChanged')} then comes to ${k('invoice')}, the`
              + ` next key on its list. Is ${k('invoice')} still in the map?`,
            keys: 'no|gone|already|null',
            a: `No. The exit of ${k('total')} took it. That is why the loop in`
              + ` ${k('dependentsChanged')} looks each key up and skips a`
              + ` ${k('null')}: it was written that way in step 2, and this is the`
              + ` step that needs it.` })
          + stepRun(3, { to: 8 })
          + p(`Both gaps are closed. The put leaves an empty graph and a clean sheet.`
            + ` The remove of ${k('tax')} takes ${k('total')} and ${k('invoice')} with`
            + ` it, each told with the cause ${k('DEPENDENCY')}.`)
          + p(`Now look for the code that the change broke. ${k('exit')} used to`
            + ` remove ONE entry. Two loops in the cache were written on that`
            + ` assumption: each makes a list of entries first and then calls`
            + ` ${k('exit')} on every one.`)
          + predict({ id: 'p-s3b',
            q: `${k('clear()')} copies the map's values into a list and exits each.`
              + ` The list holds ${k('total')} before ${k('invoice')}. What happens`
              + ` when the loop reaches ${k('invoice')}?`,
            keys: 'twice|already|again|second|gone',
            a: `${k('invoice')} already left, as a dependent of ${k('total')}. The`
              + ` loop calls ${k('exit')} on it a second time: the rule is asked to`
              + ` unlink a node that is not in its list.` })
          + stepRun(3, { from: 9 })
          + p(`Both threw. ${k('clear')} had told all four by the time it failed. The`
            + ` put of ${k('big')} needed five bytes, chose ${k('price')} and`
            + ` ${k('total')} as its two victims, evicted ${k('price')}, which took`
            + ` ${k('total')} with it, and then tried to evict ${k('total')}: the`
            + ` caller got an exception and ${k('big')} was never stored.`)
          + check({
            q: `Why did ${k('remove')} and expiry not break the same way?`,
            a: `They exit one entry they have just looked up. Only code that makes a`
              + ` LIST of entries and exits them later can hold an entry that an`
              + ` earlier exit in the same loop already took.` })
          + say(`When an entry leaves, the one way out removes its edges and then`
            + ` exits everything that was computed from it, so the cascade is four`
            + ` lines. It also means one exit can now take several entries, and two`
            + ` loops that exit a list they made earlier threw on an entry that had`
            + ` already left.`,
          { from: 'measured', stage: S, run: R('s3.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 4
    {
      id: 'guards', kind: 'mechanism', covers: ['F16', 'K09'],
      short: 'Two loops that look before they let go',
      nofig: 'two one-line diffs and one run; what the decision gets wrong is drawn as'
        + ' cells of a budget in the earlier unit this section builds on',
      question: 'What do the loops that exit a list have to ask first?',
      parts: [
        { part: 'step4', title: 'Step 4: is it still there?',
          html:
          p(`The repair is the same test in both loops: before letting an entry go,`
            + ` check that the map still holds THIS node for its key. If an earlier`
            + ` exit took it, skip it.`)
          + diffBench({
            broken: { stage: S, file: STEP(3), from: 303, to: 305, word: 'step 3',
              label: 'step 3: the victims of a put' },
            fixed: { stage: S, file: STEP(4), from: 303, to: 305, word: 'step 4',
              label: 'step 4' } })
          + diffBench({
            broken: { stage: S, file: STEP(3), from: 375, to: 386, word: 'step 3',
              label: 'step 3: clear' },
            fixed: { stage: S, file: STEP(4), from: 375, to: 386, word: 'step 4',
              label: 'step 4' } })
          + p(`${k('invalidateAll')}, which unit eight added, already asks this`
            + ` question, for a reason of its own. It needs no change.`)
          + predict({ id: 'p-s4c',
            q: `The test is ${k('map.get(node.key) == node')}, not`
              + ` ${k('map.containsKey(node.key)')}. When would the second be wrong?`,
            keys: 'new|another|different|again|same key',
            a: `When the key is in the map again with a DIFFERENT node. The list`
              + ` holds the node it saw. If that node left and something stored the`
              + ` key afresh, the key is present and the node in hand is still gone.`
              + ` Comparing the node itself asks the right question.` })
          + stepRun(4, { to: 6 })
          + p(`${k('clear')} tells four entries once each. The put that needed five`
            + ` bytes evicts ${k('price')}, ${k('total')} leaves with it, and the loop`
            + ` skips ${k('total')} when it comes to it.`)
          + p(`Nothing throws now. But the guard only makes the loop tolerate a`
            + ` surprise. Unit six set a rule for a write: decide everything first,`
            + ` reading only, then change things. The decision is`
            + ` ${k('selectVictims')}, and it still believes that a victim frees its`
            + ` own weight and nothing else.`)
          + predict({ id: 'p-s4a',
            q: `Ten bytes: ${k('price')} three, ${k('other')} four, ${k('total')} three`
              + ` and computed from ${k('price')}; coldest first is ${k('price')},`
              + ` ${k('other')}, ${k('total')}. Put ${k('big')}, five bytes. Which`
              + ` victims does ${k('selectVictims')} list, and what actually leaves?`,
            keys: 'price|other|three|all|everything',
            a: `It lists ${k('price')} and ${k('other')}: three bytes are not enough,`
              + ` seven are. Then ${k('price')} leaves and takes ${k('total')} with`
              + ` it, which already frees six. ${k('other')} is evicted anyway. Three`
              + ` entries and ten bytes gone, for a put that needed five.` })
          + predict({ id: 'p-s4b',
            q: `Coldest first is ${k('price')}, ${k('total')}, ${k('other')}. Put`
              + ` ${k('total')} again, now six bytes: it needs three more. The`
              + ` decision skips ${k('total')} itself. Who does it pick, and what`
              + ` happens to the entry being written?`,
            keys: 'price|parent|gone|itself|total leaves',
            a: `${k('price')}, the coldest. Its exit cascades to ${k('total')}: the`
              + ` put evicted the very entry it was updating, through its parent.` })
          + stepRun(4, { from: 7 })
          + p(`The first put freed ten bytes where five were needed. The second threw`
            + ` and left ${k('total')} unreadable: the listener was told it left as a`
            + ` dependent and then told it was replaced. Unit six had exactly this`
            + ` failure, an update that evicts its own entry, and closed it with the`
            + ` ${k('self')} parameter. The cascade has opened it again by another`
            + ` door.`)
          + check({
            q: `What does the decision need to know that it does not know?`,
            a: `What really leaves when a candidate is chosen: the candidate AND`
              + ` everything computed from it. With that list in hand it can count`
              + ` the right number of bytes, and it can see when the list contains`
              + ` the entry being written.` })
          + say(`A loop that exits a list checks first that each entry is still in the`
            + ` map. That stops the exception and not the mistake: the decision still`
            + ` counted one entry per victim, so a put that needed five bytes freed`
            + ` ${n('10', S, R('s4.txt'))}, and an update evicted its own parent and`
            + ` itself with it.`,
          { from: 'measured', stage: S, run: R('s4.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 5
    {
      id: 'family', kind: 'mechanism', covers: ['K09', 'F14'],
      short: 'A victim is counted with its family',
      nofig: 'a diff of one method and a new one of ten lines; the two phases of a'
        + ' write are drawn in the unit that introduced them',
      question: 'How does the decision count what a victim really takes with it?',
      parts: [
        { part: 'step5', title: 'Step 5: the decision asks the graph',
          html:
          p(`Give the decision the list it lacks. ${k('family(node)')} is the node,`
            + ` then every live entry computed from it: the graph's ${k('order')} for`
            + ` its key, turned back into nodes. It only reads.`)
          + diffBench({
            broken: { stage: S, file: STEP(4), from: 731, to: 736, word: 'step 4',
              label: 'step 4: addDependency ends' },
            fixed: { stage: S, file: STEP(5), from: 739, to: 755, word: 'step 5',
              label: 'step 5: family' } })
          + p(`${k('selectVictims')} then changes in three ways, all inside its loop.`
            + ` It asks for the candidate's family. If the family holds the entry`
            + ` being written, it passes the candidate over: evicting it would evict`
            + ` the write itself. Otherwise every member is a victim and every`
            + ` member's weight is counted. A set, ${k('chosen')}, keeps an entry that`
            + ` belongs to two families from being counted twice.`)
          + diffBench({
            broken: { stage: S, file: STEP(4), from: 339, to: 350, word: 'step 4',
              label: 'step 4: one victim, one weight' },
            fixed: { stage: S, file: STEP(5), from: 341, to: 358, word: 'step 5',
              label: 'step 5: a victim and its family' } })
          + p(`Its cost changed, so say it: for each candidate looked at, one`
            + ` ${k('order')} over what hangs from it. A put that fits still looks at`
            + ` nobody. A cache with no edges pays one map lookup per candidate, the`
            + ` fast path of ${k('order')}. Only a refusal walks every candidate and`
            + ` every family.`)
          + predict({ id: 'p-s5a',
            q: `Only ${k('price')} and ${k('total')} are held, three bytes each, in a`
              + ` budget of ten. ${k('total')} grows to eight bytes: it needs five`
              + ` more and four are free. What does the decision answer?`,
            keys: 'null|refuse|nothing|no',
            a: `${k('null')}: refused. ${k('price')} is passed over because its family`
              + ` holds ${k('total')}; ${k('total')} is the entry itself; nobody else`
              + ` is offered. The put changes nothing and the refusal counter goes up`
              + ` by one.` })
          + predict({ id: 'p-s5c',
            q: `Step 4's first bad put again: coldest first is ${k('price')},`
              + ` ${k('other')}, ${k('total')}; ${k('big')} needs five bytes and`
              + ` none are free. What does the decision list now?`,
            keys: 'price|total|two|six|6',
            a: `${k('price')} and ${k('total')}: the family of the first candidate`
              + ` frees six bytes, which is enough, so the walk stops there.`
              + ` ${k('other')} is never looked at.` })
          + stepRun(5, { to: 9 })
          + check({
            q: `The refusal above passed over ${k('price')} to protect ${k('total')}.`
              + ` Could the cache evict ${k('price')} anyway and store the new`
              + ` ${k('total')} afterwards?`,
            a: `It could store it, and it would be storing a value whose parent has`
              + ` just been thrown out to make room for it: a total with no price`
              + ` behind it, and with its edge gone. Refusing is the answer that`
              + ` leaves the cache meaning what it meant.` })
          + p(`Three puts, three right answers. Five bytes needed: ${k('price')} and`
            + ` its ${k('total')} are the two victims and ${k('other')} stays. The`
            + ` growing ${k('total')} keeps its parent and evicts ${k('other')}`
            + ` instead. And where the only way to make room is through the write's`
            + ` own parent, the put is refused with nobody told.`)
          + p(`The cache now does what the interviewer asked for. So try what the`
            + ` interviewer will try next: an edge that points the wrong way.`)
          + predict({ id: 'p-s5b',
            q: `${k('total')} from ${k('price')}; ${k('invoice')} from ${k('total')}.`
              + ` Now declare ${k('price')} from ${k('invoice')}, and put ${k('price')}`
              + ` = ${g(300)}. Walk ${k('dependentsChanged(price)')}. Which keys does`
              + ` it drop?`,
            keys: 'price|itself|all|three',
            a: `${k('total')}, ${k('invoice')}, and ${k('price')}. The walk down from`
              + ` ${k('price')} comes back round to it. The put drops the entry it`
              + ` just wrote.` })
          + stepRun(5, { from: 10 })
          + p(`The edge was accepted. The put returned normally, and the key it wrote`
            + ` is not in the cache. Three entries each computed from the next are a`
            + ` ${t('cycle in a graph', 'cycle')}: follow the edges and you arrive`
            + ` where you started. No value can be computed "after everything it`
            + ` depends on" in a ring, because each one is waiting for another.`)
          + say(`The victim loop counts a victim together with everything computed`
            + ` from it, before anything leaves, and never picks a victim whose family`
            + ` holds the entry being written. Decide-then-mutate holds again: one put`
            + ` was refused with nothing told. And an accepted cycle made a put drop`
            + ` its own key.`,
          { from: 'measured', stage: S, run: R('s5.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 6
    {
      id: 'cycle', kind: 'mechanism', covers: ['V9.01', 'F14', 'K09'],
      short: 'A cycle is refused when the edge is added',
      nofig: 'the walk is twelve lines shown beside their notes, on the graph drawn in'
        + ' the second section',
      question: 'When is a cycle found: when it is declared, or when it hurts?',
      parts: [
        { part: 'step6', title: 'Step 6: walk up before you store',
          html:
          p(`There are two moments to find a cycle. One is at use: let the edges in,`
            + ` and have every walk defend itself. The other is at the door: refuse`
            + ` the one edge that would close the ring, so that no ring ever exists`
            + ` and no later code has to think about one. The second is cheaper to`
            + ` reason about and tells the caller at the line where the mistake is.`)
          + predict({ id: 'p-s6a',
            q: `The edge "${k('child')} from ${k('parent')}" is about to be stored.`
              + ` What question, asked of the graph as it is NOW, tells you the edge`
              + ` would close a cycle?`,
            keys: 'parent|depend|already|reach|ancestor',
            a: `"Does ${k('parent')} already depend on ${k('child')}, directly or`
              + ` through others?" If it does, there is a path from ${k('child')} down`
              + ` to ${k('parent')}, and the new edge would lead back up. A key`
              + ` depending on itself is the same thing with a path of length`
              + ` nothing.` })
          + p(`That question walks UP: from ${k('parent')}, through what it is`
            + ` computed from, looking for ${k('child')}. It is the reason the graph`
            + ` keeps the ${k('parents')} map. The cost: at most every ancestor of`
            + ` ${k('parent')} once and every edge among them once. It is paid on`
            + ` ${k('addDependency')}, which is rare, and never on a put.`)
          + diffBench({
            broken: { stage: S, file: GRAPH(3), from: 24, to: 28, word: 'step 3',
              label: 'step 3: every edge is taken' },
            fixed: { stage: S, file: GRAPH(6), from: 24, to: 52, word: 'step 6',
              label: 'step 6: the test, then the edge' } })
          + p(`The test comes before the two lines that store. So a refusal leaves`
            + ` both maps exactly as they were: decide, then mutate, inside the graph`
            + ` too. The cache's ${k('addDependency')} does not change at all; the`
            + ` exception passes through its ${k('finally')}, which releases the lock.`
            + ` Only its comment gains a sentence.`)
          + predict({ id: 'p-s6b',
            q: `${k('invoice')} is computed from ${k('total')}, which is computed from`
              + ` ${k('price')}. Now declare ${k('invoice')} from ${k('price')} as`
              + ` well. Two paths lead from ${k('price')} to ${k('invoice')}. Is it`
              + ` refused?`,
            keys: 'no|accepted|not a cycle|allowed',
            a: `No. The walk up from ${k('price')} finds nothing, so no path leads`
              + ` back. Two ways DOWN to the same entry is a`
              + ` ${t('diamond dependency', 'diamond')}, not a ring. Keep it in mind:`
              + ` it is the shape that makes the order matter, two steps from now.` })
          + stepRun(6, { to: 7 })
          + p(`Three edges refused, the graph unchanged after them, the diamond`
            + ` accepted, and the put of ${k('price')} keeps ${k('price')}.`)
          + check({
            q: `The walk keeps a ${k('seen')} set. The graph has no cycles, so the`
              + ` walk would end without it. What is it for?`,
            a: `Diamonds. Without it an ancestor reachable by two paths is walked`
              + ` twice, and one reachable by many paths many times: the walk would be`
              + ` correct and could be very slow. With it each ancestor is visited`
              + ` once.` })
          + p(`That settles what may be in the graph. The second half of the same`
            + ` run goes back to the first decision of this unit, "a change DROPS its`
            + ` dependents", and puts a loader behind the cache, as unit seven did.`
            + ` The loader knows how to compute ${k('total')} and ${k('invoice')}`
            + ` from the entries they are made of.`)
          + predict({ id: 'p-s6c',
            q: `With a loader, a dropped entry is loaded again by the next`
              + ` ${k('get')}. After ${k('put price')}, both ${k('total')} and`
              + ` ${k('invoice')} are gone. A reader asks for ${k('invoice')}. How`
              + ` many loads does that reader wait for?`,
            keys: 'two|2|both',
            a: `Two. The loader of ${k('invoice')} asks the cache for ${k('total')},`
              + ` which is a miss, so ${k('total')} is loaded inside it. The reader`
              + ` pays for the whole chain.` })
          + stepRun(6, { from: 8 })
          + p(`Drop works with a loader, and it has two prices. The reader who comes`
            + ` next waits for the loads. And the reloaded entries come back with no`
            + ` edges: the edges left with the old entries, in step 3. Nobody declared`
            + ` them again, so the next change of ${k('price')} left ${k('total')} at`
            + ` ${n('218', S, R('s6.txt'))} where the inputs add up to`
            + ` ${n('318', S, R('s6.txt'))}. A caller who drops must declare its edges`
            + ` again each time it stores the computed value.`)
          + say(`A cycle is refused at the moment its last edge is added: before`
            + ` storing "child from parent" the graph walks up from the parent, and if`
            + ` it meets the child it throws with nothing stored. Here`
            + ` ${n('3', S, R('s6.txt'))} edges were refused and a diamond was`
            + ` accepted.`,
          { from: 'measured', stage: S, run: R('s6.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 7
    {
      id: 'recompute', kind: 'mechanism', covers: ['V9.03', 'F15'],
      short: 'Recompute instead of drop, after the lock',
      question: 'Who pays for loading the dependents again, and where does the loader run?',
      parts: [
        figAfter,
        { part: 'step7', title: 'Step 7: the writer loads them again',
          html:
          p(`The other answer to "a parent changed" is to compute the dependents`
            + ` again at once, so that they never leave: the reader gets a hit, and`
            + ` the edges stay because the entries stay. Which answer is right depends`
            + ` on the caller, so it is an option on ${k('CacheBuilder')}, off by`
            + ` default: ${k('recomputeDependents()')}. It needs a loader; with none,`
            + ` the cache drops as before.`)
          + diffBench({
            broken: { stage: S, file: STEP(6, 'CacheBuilder.java'), from: 131, to: 135,
              word: 'step 6', label: 'step 6: the last option of CacheBuilder' },
            fixed: { stage: S, file: STEP(7, 'CacheBuilder.java'), from: 132, to: 145,
              word: 'step 7', label: 'step 7: one more' } })
          + predict({ id: 'p-s7a',
            q: `${k('dependentsChanged')} runs inside ${k('write')}, under the lock.`
              + ` Recomputing means calling the loader, which is the caller's code.`
              + ` Unit five and unit seven both ruled on this. May it call the loader`
              + ` there?`,
            keys: 'no|after|outside|queue|not under',
            a: `No. The caller's code never runs under the lock. Under the lock the`
              + ` cache can only write down WHAT has to be loaded; the loading happens`
              + ` after the lock is released.` })
          + p(`So the cache gains a queue: ${k('stale')}, the keys waiting to be`
            + ` computed again, in the order the graph gave them. It is a`
            + ` ${k('LinkedHashSet')}: it keeps that order, and a key that is queued`
            + ` twice is in it once.`)
          + diffBench({
            broken: { stage: S, file: STEP(6), from: 65, to: 66, word: 'step 6',
              label: 'step 6: fields' },
            fixed: { stage: S, file: STEP(7), from: 67, to: 71, word: 'step 7',
              label: 'step 7: the option, the queue, who is draining it' } })
          + flow(`${k('dependentsChanged')} gains a branch: with the option on, queue`
            + ` and return; nobody leaves.`)
          + diffBench({
            broken: { stage: S, file: STEP(6), from: 753, to: 763, word: 'step 6',
              label: 'step 6: drop' },
            fixed: { stage: S, file: STEP(7), from: 760, to: 775, word: 'step 7',
              label: 'step 7: queue, or drop' } })
          + flow(`And the place that runs things after the lock, which unit five`
            + ` built for the listener, gets a third line:`)
          + diffBench({
            broken: { stage: S, file: STEP(6), from: 457, to: 461, word: 'step 6',
              label: 'step 6: after the lock' },
            fixed: { stage: S, file: STEP(7), from: 463, to: 468, word: 'step 7',
              label: 'step 7' } })
          + predict({ id: 'p-s7c',
            q: `Two threads each change a parent at almost the same moment. Both`
              + ` reach the code that runs after the lock. Should both start loading`
              + ` from the queue?`,
            keys: 'no|one|single|first',
            a: `One. Two drainers could load the same key twice, or load a child`
              + ` while the other is still loading its parent, which is the order`
              + ` problem again. The first thread marks itself as the drainer; the`
              + ` second sees that and returns, leaving its keys in the queue for`
              + ` the first.` })
          + p(`${k('recompute()')} drains the queue. Read it as three decisions.`)
          + diffBench({
            broken: { stage: S, file: STEP(6), from: 763, to: 765, word: 'step 6',
              label: 'step 6: dependentsChanged ends, stats begins' },
            fixed: { stage: S, file: STEP(7), from: 775, to: 817, word: 'step 7',
              label: 'step 7: recompute' } })
          + table(['the lines', 'the decision'], [
            [`${k('if (stale.isEmpty() || recomputer != null) return;')}`,
              `One drainer at a time. If the queue is empty, or another thread is`
              + ` already draining it, return at once: that thread will take`
              + ` whatever this one just queued.`],
            [`the ${k('try')} inside the ${k('while')}, ending in`
              + ` ${k('if (find(key) != null) load = joinLoad(key);')}`,
              `One key per hold of the lock: take the first, and if the entry is`
              + ` still there, register a load for it with ${k('joinLoad')}, unit`
              + ` seven's method. An entry that left while it waited is skipped;`
              + ` nothing brings it back.`],
            [`${k('finishLoad(key, load)')} and its ${k('catch')}`,
              `The load itself, with the lock free: ${k('finishLoad')} calls the`
              + ` loader and stores the answer through ${k('write')}. A loader that`
              + ` throws takes the entry out, so a value that could not be`
              + ` recomputed is not served.`],
          ])
          + p(`Recompute is a load. It reuses the two methods unit seven wrote, so it`
            + ` inherits what they guarantee: one load per key at a time, and a load`
            + ` overtaken by a newer write does not store what it found. And because`
            + ` ${k('finishLoad')} stores through ${k('write')}, the recomputed value`
            + ` is itself a change: ${k('write')} calls ${k('dependentsChanged')} for`
            + ` it, and whatever hangs from IT joins the queue. Keep that in mind for`
            + ` the run.`)
          + p(`The run uses the diamond of step 6: ${k('total')} = ${k('price')} +`
            + ` ${k('tax')}, and ${k('invoice')} = ${k('total')} + a tenth of`
            + ` ${k('price')}. The edge from ${k('invoice')} to ${k('price')} is`
            + ` declared first, so a walk down from ${k('price')} meets`
            + ` ${k('invoice')} before ${k('total')}. The graph's ${k('order')} is`
            + ` still that walk.`)
          + predict({ id: 'p-s7b',
            q: `Put ${k('price')} = ${g(200)}. The queue is ${k('[invoice, total]')}.`
              + ` ${k('invoice')} is loaded first, while ${k('total')} still holds`
              + ` ${g(118)}. What value is stored for ${k('invoice')}, and how many`
              + ` loads does the put make in all?`,
            keys: '138|three|3',
            a: `${g(138)}: the old total plus a tenth of the new price. Then`
              + ` ${k('total')} is loaded, ${g(218)}; storing it queues ${k('invoice')}`
              + ` again; the third load gives ${g(238)}. Three loads for two entries,`
              + ` and for a while the cache held a value that was never right.` })
          + stepRun(7)
          + p(`What was wanted is there: the reader waited for`
            + ` ${n('0', S, R('s7.txt'))} loads, and the edges are still held, so the`
            + ` second change recomputed again. What is wrong is the order.`
            + ` ${n('138', S, R('s7.txt'))} is not the old invoice and not the new`
            + ` one. It was computed from one new input and one stale one, stored,`
            + ` and could be read, until the queue came round again.`)
          + check({
            q: `The end state was right in spite of the wrong order. Why does it`
              + ` still count as a failure?`,
            a: `Twice over. A reader between the two loads sees a value no consistent`
              + ` set of inputs ever produced. And the extra loads are real work: the`
              + ` loader may be a database query. The repair in the code that is`
              + ` there, "storing queues the dependents again", makes the cache`
              + ` converge. It does not make it correct along the way.` })
          + say(`With recomputeDependents a change queues its dependents under the`
            + ` lock, and the writer loads each one after the lock is released, one`
            + ` drainer at a time. Readers never wait and the edges stay. Queued in`
            + ` the order of a plain walk, a diamond cost ${n('3', S, R('s7.txt'))}`
            + ` loads for two entries and the cache held a wrong value in between.`,
          { from: 'measured', stage: S, run: R('s7.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 8
    {
      id: 'kahn', kind: 'mechanism', covers: ['V9.02', 'F15', 'K09'],
      short: 'Each after everything it depends on',
      question: 'In what order must the dependents be listed, and how is it computed?',
      parts: [
        p(`The rule the queue needs: a key appears only after every key in the`
          + ` list that it is computed from. An order with that property is a`
          + ` ${t('topological order')}. It exists exactly when there is no cycle,`
          + ` which step 6 guarantees. The standard way to produce one is`
          + ` ${t('Kahn\'s algorithm')}, drawn here on the diamond of step 7:`),
        figKahn,
        { part: 'step8', title: 'Step 8: the order is computed, not walked',
          html:
          p(`In words, before the code:`)
          + steps([
            `Collect what is below the changed key. This is the walk the method`
              + ` already has.`,
            `For each of those keys, count its parents that are also in the`
              + ` collection. Parents outside it, the changed key included, already`
              + ` hold their right values and are not waited for.`,
            `Every key whose count is zero is ready. Put the ready keys in a queue.`,
            `Take a ready key, append it to the answer, and take one off the count`
              + ` of each of its children. A child whose count reaches zero is`
              + ` ready.`,
            `When the queue is empty the answer is complete.`,
          ])
          + p(`Its cost, before the code: the walk visits each key below once; the`
            + ` counting looks at each edge into those keys once; the loop takes each`
            + ` key once and looks at each edge out of it once. Linear in the keys`
            + ` below plus the edges among them, and still nothing at all when no`
            + ` entry depends on the key.`)
          + predict({ id: 'p-s8a',
            q: `Below ${k('price')}: ${k('invoice')} (from ${k('price')} and`
              + ` ${k('total')}) and ${k('total')} (from ${k('price')} and`
              + ` ${k('tax')}). Write the starting count of each. Which is ready`
              + ` first?`,
            keys: '0|1|total',
            a: `${k('total')} zero: neither ${k('price')} nor ${k('tax')} is below`
              + ` ${k('price')}. ${k('invoice')} one: ${k('total')} is. So`
              + ` ${k('total')} is ready, and placing it makes ${k('invoice')}`
              + ` ready.` })
          + predict({ id: 'p-s8b',
            q: `Add ${k('report')}, computed from ${k('invoice')} and from`
              + ` ${k('tax')}. Its starting count, when ${k('price')} changes?`,
            keys: '1|one',
            a: `One. ${k('invoice')} is below ${k('price')} and has to be placed`
              + ` first. ${k('tax')} is not below ${k('price')}: it did not change,`
              + ` so nobody waits for it.` })
          + predict({ id: 'p-s8c',
            q: `The ready keys are kept in a queue, first in, first out. Would a`
              + ` stack give a wrong order?`,
            keys: 'no|still|valid|any|either',
            a: `No. Any key at zero may be placed next; whichever is picked, every`
              + ` key still comes after its parents. A queue and a stack give`
              + ` different orders and both are topological. The queue is used`
              + ` because it keeps entries declared earlier ahead of ones declared`
              + ` later, which makes the order easy to predict.` })
          + diffBench({
            broken: { stage: S, file: GRAPH(6), from: 54, to: 69, word: 'step 6',
              label: 'step 6: the order of the walk' },
            fixed: { stage: S, file: 'models/DependencyGraph.java', from: 57, to: 93,
              word: 'the stage', label: 'the stage: Kahn\'s order' } })
          + p(`Only the graph changed. The cache of this step is the cache of step 7`
            + ` with a different import line: it asked for "the order" and never knew`
            + ` how the order was made. The same program as step 7, line for line:`)
          + stepRun(8)
          + p(`${n('2', S, R('s8.txt'))} loads for two entries, ${k('total')} before`
            + ` ${k('invoice')}. While ${k('total')} was being loaded the cache still`
            + ` held the OLD invoice, ${n('128', S, R('s8.txt'))}: stale, but a value`
            + ` that was once right, and the next thing stored for it is the right`
            + ` one.`)
          + p(`How much does the order matter on something larger than a diamond? A`
            + ` ladder: each entry is computed from ALL the entries before it, with`
            + ` the edges declared so that a walk meets the far end first. One put at`
            + ` the top, loads counted on step 7's cache and on this one:`)
          + run({ stage: S, file: R('orders.txt'), by: 'lab/u09/drivers/Orders.java' })
          + p(`With Kahn's order each entry is loaded once:`
            + ` ${n('10', S, R('orders.txt'))} loads for ten. In the order of the walk`
            + ` the same put made ${n('55', S, R('orders.txt'))}: every entry loaded`
            + ` once for each stale input it was read with. That is the worst case for`
            + ` a walk, on a graph built to be the worst case; on a plain chain the`
            + ` two orders are the same.`)
          + p(`Step 8's cache and ${k('CacheBuilder')} are the stage's files. A`
            + ` program compared them:`)
          + run({ stage: S, file: R('s8-is-the-stage.txt'), by: 'lab/u09/run-all.sh' })
          + check({
            q: `Kahn's algorithm is usually taught as the way to DETECT a cycle: if`
              + ` the answer is shorter than the collection, there is one. This code`
              + ` never compares the two lengths. Is that a hole?`,
            a: `Not in this stage, because ${k('add')} refuses the edge that would`
              + ` make the cycle, so the collection is always fully placed. But it`
              + ` shows what a cycle WOULD do here: every key on the ring waits for`
              + ` another, none becomes ready, and the answer comes back short without`
              + ` a word. The wrong version further down runs exactly that.` })
          + check({
            q: `What does this run NOT prove?`,
            a: `That readers never see a stale value. They do: between the put of`
              + ` ${k('price')} and the end of the queue, ${k('total')} and`
              + ` ${k('invoice')} hold their old values and are served as hits. The`
              + ` order guarantees that nothing WRONG is stored, not that nothing old`
              + ` is read. A caller who cannot serve old values uses drop.` })
          + say(`The dependents of a changed key are listed in topological order by`
            + ` Kahn's algorithm: count, for each, its parents inside the list; place`
            + ` the ones at zero; each placement takes one off its children. Each`
            + ` entry is then computed once, after its inputs: on a ladder of ten,`
            + ` ${n('10', S, R('orders.txt'))} loads where the order of a plain walk`
            + ` made ${n('55', S, R('orders.txt'))}.`,
          { from: 'measured', stage: S, run: R('orders.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 9
    {
      id: 'walk', kind: 'mechanism', covers: ['K09', 'V9.01', 'V9.03'],
      short: 'Fourteen operations, stepped',
      nofig: 'the stepper draws the nodes, frame by frame, from a recording of the'
        + ' finished cache, with the edges written above them',
      question: 'Given the edges, who leaves at each operation?',
      parts: [
        p(`The finished cache, five slots, least recently used, a change drops its`
          + ` dependents. The line above the boxes ends with the edges the graph`
          + ` holds after the operation. Answer before each step that asks.`),
        stepper({
          id: 'st-depend',
          caption: 'Five slots; fourteen operations on the finished cache.',
          tracks: [{ label: 'five slots, drop', stage: S, rec: R('trace-depend.json'),
            by: 'lab/u09/drivers/Trace.java' }],
          predicts: {
            5: { about: 'declare price from invoice', keys: 'refuse|cycle|no|throw',
              q: 'total is computed from price, invoice from total. Is this edge'
                + ' taken, and what does the graph hold afterwards?',
              a: 'Refused: price would depend on invoice, which already depends on'
                + ' price. The graph holds the same three edges as before.' },
            7: { about: 'put tax=20', keys: 'total|invoice|two|2',
              q: 'tax is held, and total is computed from it. Who leaves, with what'
                + ' cause, and which edges are left?',
              a: 'total and invoice, both with the cause DEPENDENCY. No edges are'
                + ' left: each entry that left took its edges with it.' },
            9: { about: 'declare total from price, total from tax',
              keys: 'yes|again|must|gone',
              q: 'total was just put again. Does it still know what it is computed'
                + ' from, or must the edges be declared again?',
              a: 'They must be declared again. The edges left with the old entry;'
                + ' the new one arrived with none.' },
            12: { about: 'put c=3', keys: 'price|total|two|2',
              q: 'Five entries, five slots. price is the coldest. One slot is'
                + ' needed. Who leaves?',
              a: 'price, evicted, and total with it, as a dependent. Two entries'
                + ' leave for one slot, and the decision knew it before either'
                + ' left.' },
            13: { about: 'remove tax', keys: 'only|just tax|nobody|none|tax',
              q: 'total was computed from tax. Does anything leave with tax now?',
              a: 'Only tax. total left in the frame before, and its edge to tax'
                + ' went with it.' },
          },
        }),
        run({ stage: S, file: R('trace.txt'), by: 'lab/u09/drivers/Trace.java' }),
        flow(`The same rules as one table: what happens to an entry when something`
          + ` happens to the one it is computed from.`),
        table(['what happens to the parent', 'what happens to the child',
          'where it was run'], [
          [`it is read`, `nothing`, `the frame for ${k('get price')} above`],
          [`its value is put again, and the cache drops`,
            `it leaves, with the cause ${k('DEPENDENCY')}, and so does everything`
            + ` computed from it; its edges go with it`,
            `step 3; the frame for ${k('put tax=20')}`],
          [`its value is put again, and the cache recomputes`,
            `it stays, is loaded again after its other inputs, and keeps its`
            + ` edges`, `step 8`],
          [`it leaves: removed, evicted, expired, cleared`,
            `it leaves with it. The four lines in ${k('exit')} have no test for`
            + ` the option, so this is the same with drop and with recompute`,
            `step 3; the frames for ${k('put c=3')} and ${k('remove tax')}`],
          [`it left earlier and is stored again`,
            `nothing: the child left when the parent did, and a child stored`
            + ` again arrives with no edges until they are declared again`,
            `step 6; the frame that declares ${k('total')}'s edges a second time`],
        ]),
        check({
          q: `In the frame for ${k('get price')} the edges did not change, and nobody`
            + ` left. Why does a READ of a parent not touch its dependents?`,
          a: `Because nothing they were computed from changed. Only a change of`
            + ` value or an exit travels down the edges. A read moves the entry in`
            + ` the eviction order and that is all, which is what made ${k('price')}`
            + ` the hottest entry there and ${k('tax')} the coldest.` }),
        say(`A change of a parent drops its dependents; an exit of a parent takes`
          + ` them with it; an entry that comes back comes back with no edges. In`
          + ` fourteen operations one edge was refused and three entries left with`
          + ` the cause DEPENDENCY.`,
        { from: 'measured', stage: S, run: R('trace.txt') }),
      ],
    },

    // ------------------------------------------------------------------ 10
    {
      id: 'result', kind: 'result', covers: ['K09', 'V9.01', 'V9.02', 'V9.03'],
      short: 'The stage\'s files',
      nofig: 'the section is the finished files themselves, each shown whole with its'
        + ' notes; the drawings of what they do are in the steps above',
      question: 'What do you hand over?',
      parts: [
        p(`Step 8 is the product. In the folders a reviewer expects it is one new`
          + ` class in ${k('models/')}, one new entry file, and added lines in`
          + ` ${k('RemovalCause')}, ${k('Audit')}, ${k('CacheBuilder')}, ${k('Cache')}`
          + ` and ${k('Main')}. Typed in this order: the graph, the cause, the audit,`
          + ` ${k('CacheBuilder')}, the cache, the entry files. Each line came out of a step`
          + ` above. No rule, no expiry class and no store class changes, and no`
          + ` method of the cache changed its signature.`),
        defend({
          lead: ` Seven things have been decided. Say each one aloud, with its`
            + ` reason, as you would to someone who asked "why?":`,
          items: [
            `Why the graph is a class of its own that holds keys, and not two more`
              + ` fields on ${k('Node')}.`,
            `Why each edge is stored in two maps.`,
            `Why the cascade lives in ${k('exit')} and nowhere else.`,
            `Why a cycle is refused when the edge is added, and not found when a`
              + ` value changes.`,
            `Why the victim loop counts a whole family, and passes over a family`
              + ` that holds the entry being written.`,
            `Why recompute happens after the lock, and why one thread drains the`
              + ` queue.`,
            `Why the order is topological, when the cache converges without it.`,
          ],
        }),
        fileBench({ stage: S, file: 'models/DependencyGraph.java', notes: [
          { lines: '18-21', text: `Step 2. One edge, two maps, one per direction of`
            + ` walk.` },
          { lines: '27-34', text: `Step 6 put the test in front; step 2 wrote the`
            + ` two lines that store. A refusal stores nothing.` },
          { lines: '40-51', text: `Step 6. Up the parents from one key, looking for`
            + ` another. ${k('seen')} keeps a diamond from being walked twice.` },
          { lines: '53-55', text: `No step above needed this, and nothing in this`
            + ` stage calls it. It is one lookup, "is anything computed from this`
            + ` key?", and it is here because the fixed design of the whole build has`
            + ` it on this class; the next stage's eviction rule asks it.` },
          { lines: '63-72', text: `Step 2: the fast path, then the walk down that`
            + ` collects what is below the key.` },
          { lines: '73-83', text: `Step 8: each key's count of parents inside the`
            + ` collection. The ones at zero start the queue.` },
          { lines: '84-92', text: `Step 8: place a ready key; each child's count`
            + ` goes down by one; a child at zero is ready.` },
          { lines: '99-108', text: `Step 3. Both sides of every edge that touches`
            + ` the key. The return value is what the cascade walks.` },
          { lines: '110-115', text: `Step 3. A key with no edges left is taken out`
            + ` of the map, so the fast path of ${k('order')} stays true.` },
          { lines: '118-124', text: `Step 2. A copy, for the sheet.` },
        ] }),
        flow(`The cause that every dropped or cascaded entry is told with.`),
        fileBench({ stage: S, file: 'models/RemovalCause.java', notes: [
          { lines: '12', text: `Step 2. One more value. The listener, the event and`
            + ` the statistics need no change: they were written against the enum.` },
        ] }),
        flow(`The audit, which the sheet reads, gains the edges.`),
        fileBench({ stage: S, file: 'models/Audit.java', notes: [
          { lines: '33-34', text: `Step 2. A copy of child to parents. Empty when`
            + ` nothing is declared, which is every earlier stage's case.` },
        ] }),
        flow(`${k('CacheBuilder')} takes the option.`),
        fileBench({ stage: S, file: 'services/CacheBuilder.java', notes: [
          { lines: '38', text: `Step 7. Off by default: drop.` },
          { lines: '142-145', text: `Step 7. No argument: it is a choice between two`
            + ` behaviours, not a thing handed in.` },
        ] }),
        flow(`Then the cache. Its marks are computed from the recorded diff against`
          + ` unit eight's stage.`),
        fileBench({ stage: S, file: 'services/Cache.java', notes: [
          { lines: '68-71', text: `Step 2: the graph. Step 7: the option, the queue,`
            + ` and the thread that is draining it.` },
          { lines: '312', text: `Step 4: a victim may have left already, as a`
            + ` dependent of an earlier victim.` },
          { lines: '326', text: `Step 2: a held key's value changed. This is the`
            + ` only place a change is announced.` },
          { lines: '351-360', text: `Step 5: the candidate's family is asked for,`
            + ` passed over if it holds the write's own entry, and counted member by`
            + ` member.` },
          { lines: '394', text: `Step 4: the same test in ${k('clear')}.` },
          { lines: '444-447', text: `Step 3, the cascade. After the entry is told:`
            + ` forget its edges, and exit what was computed from it.` },
          { lines: '467', text: `Step 7: the third thing that runs after the lock.` },
          { lines: '735-747', text: `Step 2. Both entries must be live; the graph`
            + ` refuses a cycle by throwing, and the ${k('finally')} releases the`
            + ` lock.` },
          { lines: '750-758', text: `Step 5. Reads only.` },
          { lines: '764-775', text: `Step 2 wrote the drop; step 7 put the queue in`
            + ` front of it.` },
          { lines: '784-815', text: `Step 7. One drainer; one key per hold of the`
            + ` lock; the load outside it.` },
          { lines: '844', text: `Step 2: the edges, for the sheet.` },
        ] }),
        flow(`The entry file of this concern: a refused cycle, an edge to a missing`
          + ` entry, a change that drops, an exit that takes its dependents, a`
          + ` recompute in order, and a cache with nothing declared.`),
        fileBench({ stage: S, file: 'DependMain.java', notes: [
          { lines: '13-23', text: `Four entries, three edges, and a listener to hear`
            + ` what leaves.` },
          { lines: '27-38', text: `The two refusals: a cycle, and an entry that is`
            + ` not in the cache.` },
          { lines: '41', text: `One put; two entries dropped.` },
          { lines: '48-50', text: `${k('total')} is put again and its edge declared`
            + ` again, because the old edges left with the old entry. Then the`
            + ` remove.` },
          { lines: '59-71', text: `The second cache recomputes. Its loader reads its`
            + ` inputs from the cache itself, which is why it holds a reference to`
            + ` it.` },
          { lines: '78-82', text: `${k('invoice')}'s edges are declared before`
            + ` ${k('total')}'s. The order printed is still ${k('total')} first.` },
          { lines: '88-90', text: `The neutral default: no edge, so a put drops`
            + ` nothing.` },
        ] }),
        flow(`Run, it prints two refusals, the two entries a change drops, the`
          + ` entry a removal takes along, and the order of the recompute:`),
        run({ stage: S, file: R('depend.txt'), by: 'DependMain.java' }),
        flow(`${k('Main')} gains a requirement and one line of ledger. Its demo is`
          + ` untouched.`),
        fileBench({ stage: S, file: 'Main.java', notes: [
          { lines: '27-28', text: `The requirement, numbered after the earlier`
            + ` ones.` },
          { lines: '45', text: `The ledger: one class, and the stage that added`
            + ` it.` },
        ] }),
        p(`${k('Main')} builds its cache with ${k('new Cache<>(2)')} and declares no`
          + ` edge, so it is the test of the neutral default: with an empty graph the`
          + ` stage prints what stage one printed.`),
        run({ stage: S, file: R('main.txt'), by: 'Main.java' }),
        p(`And the files this stage did not touch. Dependencies reached none of the`
          + ` eviction rules, none of the expiry classes, the loader, the store or`
          + ` the earlier entry files:`),
        pointedAt(S, UNCHANGED.map(file => ({ file, why: 'as unit eight left it' }))),
      ],
    },

    // ------------------------------------------------------------------ 11
    {
      id: 'against', kind: 'result', covers: ['K09', 'S6', 'F16'],
      short: 'Against exits, expiry, the loader, the budget, the lock',
      nofig: 'one run, each line of which is one earlier concern meeting the graph;'
        + ' the recompute it forces is drawn in the section that introduced it',
      question: 'What happens where dependencies meet what the cache already had?',
      parts: [
        p(`A concern that is stacked has to hold against everything under it. Five`
          + ` meetings, one program, on the finished stage:`),
        run({ stage: S, file: R('interactions.txt'),
          by: 'lab/u09/drivers/Interactions.java' }),
        table(['the meeting', 'what was forced', 'what the run shows'], [
          ['dependencies and exits',
            `a chain of six entries, each computed from the one before; the top one`
            + ` is removed`,
            `${n('6', S, R('interactions.txt'))} told, each once,`
            + ` ${n('5', S, R('interactions.txt'))} of them with the cause`
            + ` DEPENDENCY; no entry and no edge left; the cascade is the four lines`
            + ` in ${k('exit')}`],
          ['dependencies and expiry',
            `a parent with a deadline, a child with none; the clock passes the`
            + ` deadline and nothing touches the parent`,
            `the child still reads as ${n('500', S, R('interactions.txt'))}. Expiry`
            + ` is lazy: the parent leaves when something looks at it or a sweep`
            + ` runs, and only then does the child leave with it`],
          ['dependencies and the loader',
            `the writer is held inside the loader of ${k('total')} while a second`
            + ` writer puts ${k('tax')}`,
            `the second writer was answered, so the lock was free. ${k('total')} was`
            + ` made stale again while it was being computed and was loaded once`
            + ` more, by the first writer, to`
            + ` ${n('220', S, R('interactions.txt'))}`],
          ['dependencies and the budget',
            `a put that needs one slot where the coldest entry has two entries`
            + ` hanging from it; then an update whose only possible victim is its`
            + ` own parent`,
            `three leave, the family counted before any left; the update is refused`
            + ` with nobody told`],
          ['dependencies and the lock',
            `four threads, ${n('20000', S, R('interactions.txt'))} operations each:`
            + ` puts, removes, reads and random edges on sixteen keys`,
            `nothing thrown, and the sheet clean at the end: no cycle, no edge to a`
            + ` missing entry. The graph has no lock of its own; it is only ever`
            + ` touched under the cache's`],
        ]),
        check({
          q: `The second line is a limit. A child is served after its parent's`
            + ` deadline has passed. Is it a bug?`,
          a: `It is the price of lazy expiry, set in the expiry unit: an entry past`
            + ` its deadline leaves when it is next looked at or swept. A reader of`
            + ` the PARENT never sees it. A reader of the CHILD does not look at the`
            + ` parent. If that matters, the repair is one of two: give the child the`
            + ` same deadline when you store it, or run the sweeper, which this run`
            + ` shows clearing both. Say the limit before the interviewer finds it.` }),
        check({
          q: `In the loader line, ${k('total')} was stored once as`
            + ` ${n('218', S, R('interactions.txt'))}, computed with the old tax,`
            + ` before it became ${n('220', S, R('interactions.txt'))}. Is that the`
            + ` wrong-order failure of step 7 again?`,
          a: `No. That value was right for the inputs as they were when the loader`
            + ` read them; a second writer changed an input while the loader ran.`
            + ` The cache noticed, because the second put queued ${k('total')} again,`
            + ` and the same drainer computed it once more. The order protects one`
            + ` change; this is two changes, and the queue is what joins them.` }),
        { part: 'memory', title: 'What it costs in memory',
          html:
          p(`Per edge: two references, one in a set under the child and one in a set`
            + ` under the parent. Per key that has any edge: up to two map entries`
            + ` and two sets. Per entry with no edge: nothing; the graph does not`
            + ` know it exists, which is why ${k('order')} can answer in one lookup.`
            + ` The queue of step 7 holds one reference per key waiting to be`
            + ` computed, and is empty between changes. ${k('Node')} did not grow.`)
          + say(`Dependencies cost memory per edge, not per entry: each edge is held`
            + ` twice, once from each end, and an entry nobody declared anything`
            + ` about costs nothing. This is read off the two maps of the class, not`
            + ` measured in bytes.`,
          { from: 'kit practice' }) },
      ],
    },

    // ------------------------------------------------------------------ 12
    {
      id: 'sheet', kind: 'result', covers: ['F14', 'K09'],
      short: 'One edge back: the wrong version, and the sheet',
      nofig: 'a wrong version beside the fixed one and the run of both; the ring it'
        + ' lets in is the one the fifth section ran',
      question: 'What does the obvious test for a cycle let through?',
      parts: [
        { part: 'wrong', title: 'The test most people write first',
          html:
          p(`Asked to "refuse a cycle", the first test most people write is the one`
            + ` they can see: "is the opposite edge already there?". If ${k('total')}`
            + ` is computed from ${k('price')}, refuse ${k('price')} from`
            + ` ${k('total')}. It is one lookup and it reads well. Here it is on this`
            + ` stage's graph, with everything else as the stage has it:`)
          + diffBench({
            broken: { stage: S, file: 'lab/u09/wrong/DependencyGraph.java',
              from: 24, to: 35, word: 'one edge back',
              label: 'wrong: looks at the parent\'s own parents' },
            fixed: { stage: S, file: 'models/DependencyGraph.java', from: 23, to: 34,
              word: 'this stage', label: 'this stage: walks all the way up' } })
          + predict({ id: 'p-wrong',
            q: `${k('total')} from ${k('price')}, ${k('invoice')} from ${k('total')}.`
              + ` The wrong version is given ${k('price')} from ${k('invoice')} and`
              + ` accepts it. Then ${k('price')} is put. Its ${k('order')} is Kahn's`
              + ` algorithm. What does ${k('order(price)')} return?`,
            keys: 'empty|nothing|none|\\[\\]',
            a: `An empty list. All three keys are below ${k('price')}, each waits for`
              + ` one parent in the collection, and none is ever ready. So nothing is`
              + ` dropped, and ${k('total')} is served stale: the failure of step 1,`
              + ` back, with a graph in place that claims to prevent it.` })
          + run({ stage: S, file: R('wrong.txt'), by: 'lab/u09/drivers/WrongRun.java' })
          + p(`The wrong version refused the two-key ring and accepted the three-key`
            + ` one. After it, the put of ${k('price')} dropped nothing, and`
            + ` ${k('total')} reads as ${n('118', S, R('wrong.txt'))}. The sheet has`
            + ` ${n('3', S, R('wrong.txt'))} lines, one per key on the ring. This`
            + ` stage refused both edges and dropped both dependents.`)
          + check({
            q: `Step 5 also ran a cycle, and there the put dropped its own key. Here`
              + ` it drops nothing. Same ring, opposite symptom. Why?`,
            a: `The order. Step 5's ${k('order')} was a plain walk, which goes round`
              + ` the ring and lists every key on it, the written one included.`
              + ` Kahn's algorithm lists a key only when its count reaches zero, and`
              + ` on a ring no count does. Neither behaviour is acceptable; which one`
              + ` you get depends on code that was never meant to meet a cycle. That`
              + ` is the argument for refusing at the door.` }) },
        { part: 'sheet', title: 'The sheet and the oracle, grown',
          html:
          p(`The invariant sheet gains two lines. ${k('I14')}: no entry depends on`
            + ` itself, directly or through others. ${k('I15')}: every edge joins two`
            + ` live entries. Both are read from the audit's copy of the edges, after`
            + ` EVERY operation.`)
          + fileBench({ stage: S, file: 'lab/oracle/Invariants.java', notes: [
            { lines: '69-85', text: `For each child in the graph: it must be live;`
              + ` each of its parents must be live; and a walk up from it must not`
              + ` come back to it.` },
            { lines: '90-101', text: `The sheet has its own walk. It does not ask`
              + ` the graph whether the graph is right.` },
          ] })
          + p(`The oracle gains one operation and one switch. About one operation in`
            + ` twenty declares an edge between two random keys; a refusal, for a`
            + ` cycle or a missing entry, is expected and swallowed, and the sheet`
            + ` checks what is left. Half the seeds build their cache with`
            + ` ${k('recomputeDependents()')}, so both answers to a change are`
            + ` exercised with every earlier concern still switched on.`)
          + fileBench({ stage: S, file: 'lab/oracle/RandomOps.java', notes: [
            { lines: '131', text: `Even seeds recompute, odd seeds drop.` },
            { lines: '226-234', text: `The new operation. Whatever the graph`
              + ` answers, the sheet runs afterwards.` },
          ] })
          + p(`Six seeds made ${n('269044', S, R('oracle.txt'))} operations and`
            + ` ${n('72030', S, R('oracle.txt'))} checks of the sheet:`)
          + run({ stage: S, file: R('oracle.txt'), by: 'lab/oracle/RandomOps.java' })
          + check({
            q: `The oracle swallows every refused edge. How do you know it ever`
              + ` produced a cycle for the graph to refuse?`,
            a: `From this run alone, you do not: it does not count refusals, and a`
              + ` line that never fired is not evidence. What exercises the refusal`
              + ` with a known ring is step 6's run, the entry file, the wrong run`
              + ` above and the grader below. The oracle's part is the other`
              + ` direction: across every operation it made, no edge was left`
              + ` pointing at a missing entry.` })
          + say(`A test that looks one edge back accepts any ring longer than two.`
            + ` With Kahn's order behind it the ring is silent: nothing is ever`
            + ` ready, nothing is dropped, and total was served at`
            + ` ${n('118', S, R('wrong.txt'))}. The sheet's no-cycle line caught it on`
            + ` each of the three keys.`,
          { from: 'measured', stage: S, run: R('wrong.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 13
    {
      id: 'names', kind: 'result', covers: ['K09'],
      short: 'Patterns and principles',
      nofig: 'a table of names against code already drawn above',
      question: 'Which patterns and principles does this stage use?',
      parts: [
        p(`"Which patterns did you use, and why?" Each name below has code behind it`
          + ` in this stage, and each was built before it was named.`),
        table(['name', 'where in the code', 'the line to say', 'what it bought here',
          'where it would be wrong'], [
          [`Single responsibility`,
            `${k('DependencyGraph')} against ${k('Cache')}`,
            `"The graph knows which key is computed from which. The cache knows`
            + ` which keys are live and holds the lock. Neither does the other's`
            + ` job."`,
            `step 8 replaced the order inside the graph and the cache changed by`
            + ` one import line; the wrong version swaps the graph alone`,
            `if the graph had to see values or deadlines to answer. Then it would`
            + ` be reaching into the cache, and two fields on the node would be more`
            + ` honest`],
          [`Encapsulation`,
            `the two maps of ${k('DependencyGraph')}, private; ${k('edges()')}`
            + ` returns a copy`,
            `"Each edge is stored twice, and only two methods write: one adds both`
            + ` halves, one removes both. Nobody outside can leave the maps`
            + ` disagreeing."`,
            `the sheet's ${k('I15')} went from ${n('3', S, R('s2.txt'))} broken`
            + ` lines to none by adding one method to this class`,
            `never wrong; it would be overdone if the class also hid its`
            + ` ${k('order')} behind an interface with one implementation`],
          [`Fail fast`,
            `the first ${k('if')} of ${k('DependencyGraph.add')}`,
            `"A cycle is refused at the line that declares it, with nothing stored.`
            + ` No later code has to survive one."`,
            `${n('3', S, R('s6.txt'))} bad edges refused in step 6; the version that`
            + ` let one in served a stale total with no error at all`,
            `when edges arrive in bulk and in any order, as in a build file. There`
            + ` you take them all and check once at the end, which is the other use`
            + ` of Kahn's algorithm`],
          [`Topological sort (Kahn's algorithm)`,
            `${k('DependencyGraph.order')}`,
            `"I list the dependents so that each comes after everything it is`
            + ` computed from: count the unplaced parents, place whatever is at`
            + ` zero, repeat."`,
            `${n('10', S, R('orders.txt'))} loads on the ladder where the plain walk`
            + ` made ${n('55', S, R('orders.txt'))}`,
            `for drop alone. Dropping in any order gives the same result, and a`
            + ` plain walk would do. The order is paid for by recompute`],
          [`One exit point (the funnel)`,
            `the last four lines of ${k('Cache.exit')}`,
            `"Every way an entry leaves goes through one method, so 'a leaving`
            + ` entry takes its dependents' is written once."`,
            `removal, expiry, eviction, clear and a failed store write all cascade,`
            + ` and none of those methods names the graph`,
            `if some exits must NOT cascade. Then the cause would have to be tested`
            + ` inside the funnel, and the funnel starts to branch`],
          [`Command-query separation, and decide then mutate`,
            `${k('order')}, ${k('family')}, ${k('selectVictims')} read;`
            + ` ${k('exit')} and ${k('write')} change`,
            `"What a victim takes with it is asked of the graph before anything`
            + ` leaves. The decision reads; only then does the loop act."`,
            `the put that needed five bytes freed`
            + ` ${n('10', S, R('s4.txt'))} when the decision could not ask, and six`
            + ` when it could`,
            `where the question is as costly as the act and refusal is rare.`
            + ` Here a refusal is the only case that walks every family`],
          [`Builder, with a neutral default`,
            `${k('CacheBuilder.recomputeDependents()')}; the empty graph`,
            `"With no edges and no option the cache is the cache of the stage`
            + ` before. The entry files of eight earlier concerns print what they`
            + ` printed."`,
            `${k('Main')} printed stage one's ${n('10', S, R('main.txt'))} lines,`
            + ` byte for byte`,
            `as an argument for adding options freely. Each one doubles the states`
            + ` the oracle has to cover; this one is why half its seeds recompute`],
          [`Reuse over a second mechanism`,
            `${k('recompute')} calls ${k('joinLoad')} and ${k('finishLoad')}`,
            `"Recompute is a load, so it uses the loader's path: outside the lock,`
            + ` one load per key, a newer write wins."`,
            `no new code for any of those three guarantees; the held-loader run`
            + ` shows the lock free while the loader waited`,
            `if recompute needed a different failure rule from a load. Today a`
            + ` failed recompute removes the entry, by one extra line, and that is`
            + ` the limit of what bolting on can do`],
        ]),
        p(`Three names an interviewer may offer that this code does NOT have.`
          + ` Observer between entries: a child is not notified by its parent; the`
          + ` cache walks the graph, and the entries know nothing of each other. The`
          + ` listener that hears ${k('DEPENDENCY')} is the Observer of unit five,`
          + ` unchanged. Strategy for "drop or recompute": it is a boolean on`
          + ` ${k('CacheBuilder')} and one ${k('if')}; with two answers that is the smaller`
          + ` design, and a third answer is the moment to extract an interface.`
          + ` Composite: a family is not a tree of caches; it is a list the graph`
          + ` computes when asked.`),
      ],
    },

    // ------------------------------------------------------------------ 14
    {
      id: 'rebuild', kind: 'practice', covers: ['K09', 'V9.01', 'V9.02', 'V9.03'],
      short: 'Rebuild it, then order a set of changes',
      nofig: 'two drills: the reader produces the code, so nothing is drawn for them',
      question: 'Can you put the graph into your own cache, and order several changes at once?',
      parts: [
        ladder([
          { name: 'Read', text: ' the eight steps above, each with its run.' },
          { name: 'Fill in', text: ' the lines of the graph that carry the two walks'
            + ' and the counting.' },
          { name: 'Cold', text: ' the dependencies from unit eight\'s stage; then'
            + ' the order for a set of changed keys in ten minutes.' },
        ]),
        p(`First the lines that carry the unit. Eight are blank: the test in`
          + ` ${k('add')}, the two lines of the walk up, the line of the walk down,`
          + ` and four lines of Kahn's algorithm.`),
        completion({ stage: S, file: 'models/DependencyGraph.java', from: 27, to: 93,
          blank: [28, 46, 47, 70, 79, 82, 87, 89],
          hint: 'The walk up looks for the child among the parent\'s ancestors. In'
            + ' the order: count parents inside the collection; zero means ready;'
            + ' placing a key takes one off each child.' }),
        p(`Then the rebuild. A follow-up reaches this stage; a round does not open`
          + ` here. So you start from unit eight's stage, not from an empty folder:`
          + ` copy ${k('prep/code/stages/stage-08-store')} (its ${k('models/')},`
          + ` ${k('services/')}, ${k('strategies/')}, ${k('repository/')} and`
          + ` ${k('Main.java')}) into ${k('prep/drills/u09')} and grow it. The path`
          + ` is the one you read:`),
        steps([
          `${k('models/DependencyGraph')}: the two maps, ${k('add')} with no test,`
            + ` ${k('order')} as a plain walk, ${k('edges')}. Say why two maps.`,
          `${k('RemovalCause.DEPENDENCY')}. In the cache: the field,`
            + ` ${k('addDependency')} under the lock with both entries live,`
            + ` ${k('dependentsChanged')}, and its one call in ${k('write')}.`,
          `${k('remove')} on the graph; the four lines in ${k('exit')}. Say aloud`
            + ` which callers of ${k('exit')} this just changed.`,
          `The "still there?" test in ${k('clear')} and in the victim loop.`,
          `${k('family')}, and the three changes inside ${k('selectVictims')}.`,
          `The test in ${k('add')} and the walk up. Say when it runs and what it`
            + ` costs.`,
          `${k('recomputeDependents')} on ${k('CacheBuilder')}; the queue; the branch in`
            + ` ${k('dependentsChanged')}; ${k('recompute')} and its line after the`
            + ` lock. Say why the loader cannot run where the change is seen.`,
          `Kahn's algorithm in ${k('order')}. Say the rule in one sentence first.`,
          `Run ${k('Main')}: it must print what it printed.`,
        ]),
        cold({
          minutes: 25, stage: S, grader: 'lab/u09/drill/grade.sh',
          prompt: `Starting from a copy of unit eight's stage in`
            + ` ${k('prep/drills/u09')}: let entries depend on entries. A cycle is`
            + ` refused; a change drops or recomputes what depends on it; an exit`
            + ` takes its dependents with it. No notes, no page.`,
          print: [
            'You have the cache of unit eight: one lock, expiry, a listener, a byte'
              + ' budget, a loader, a store behind.',
            'cache.addDependency(child, parent) says child is computed from parent.'
              + ' Both must be in the cache, or it throws IllegalStateException.',
            'An edge that would close a cycle throws IllegalStateException and'
              + ' changes nothing. Two paths down to one entry is not a cycle.',
            'A put that changes a held value drops every entry computed from it,'
              + ' directly or not; each is told once, with the cause DEPENDENCY.',
            'An entry that leaves for any reason takes what was computed from it'
              + ' along, the same way, and its edges are forgotten.',
            'An eviction counts what the victim takes with it before anything'
              + ' leaves, and a put never evicts what its own entry is computed'
              + ' from.',
            'CacheBuilder.recomputeDependents(), with a loader: a change loads the'
              + ' dependents again instead of dropping them, each once, each after'
              + ' everything it is computed from, and never under the lock.',
            'With no edge declared nothing changes: new Cache(n) behaves as before.',
          ],
        }),
        p(`Run the grader from this stage's folder,`
          + ` ${k('prep/code/stages/stage-09-depend')}. It reads your folder through`
          + ` ${k('CacheBuilder')}, ${k('put')}, ${k('peek')}, ${k('keys')},`
          + ` ${k('remove')}, ${k('clear')}, ${k('addDependency')} and what the`
          + ` listener and the loader see. It never looks at your graph. This is`
          + ` what it prints for the finished files of this stage:`),
        run({ stage: S, file: R('grade-reference.txt'),
          by: 'lab/u09/drill/grade.sh' }),
        p(`It cannot see WHERE your loader runs: a recompute done under the lock`
          + ` passes it, as long as the loader's own reads do not block, and on one`
          + ` thread they do not. The held-loader run in the section on meetings is`
          + ` the test for that; run it against your cache if you want the proof.`),
        { part: 'absorb', title: 'Ten minutes: several keys changed at once',
          html:
          p(`The round's version of this unit is one sentence, late, with the clock`
            + ` running: "now three prices change in one batch; in what order do you`
            + ` recompute?". Calling ${k('order')} once per changed key and joining`
            + ` the lists is wrong twice: an entry below two of them is listed`
            + ` twice, and the joined list is not in order. Do it on your rebuilt`
            + ` stage, or on a copy of this stage's files. For a dependency graph`
            + ` built beside a cache instead of inside it, with only the drop, see`
            + ` ${c3('u34', 'lease', 'a dependency graph kept beside a remote cache, where only the drop was built')}.`)
          + say(`Dependencies kept inside the cache are asked in two rounds of the`
            + ` newer question-bank rows, one at Microsoft and one at Kotak. The`
            + ` commoner form is a cache and a dependency-order problem asked in`
            + ` the same interview loop, which appears at four companies.`,
          { from: 'sourced', source: 'research/DELTA.md' })
          + cold({
            minutes: 10, stage: S, grader: 'lab/u09/drill/absorb.sh',
            prompt: `Add ${k('order(Collection<K> keys)')} to`
              + ` ${k('models/DependencyGraph')} in ${k('prep/drills/u09')}: the`
              + ` recompute order for a SET of changed keys. Say aloud, before you`
              + ` type, which lines of ${k('order(K key)')} you will reuse and which`
              + ` one line differs.`,
            print: [
              'graph.order(keys) lists every entry below ANY of the changed keys,'
                + ' each once.',
              'Each listed entry comes after every entry in the list that it is'
                + ' computed from.',
              'A changed key that is itself computed from another changed key IS'
                + ' in the list: its input changed, so it must be computed again.',
              'A changed key nothing else changed above is not in the list: it'
                + ' already holds its new value.',
              'An empty collection, or keys nothing depends on, gives an empty'
                + ' list.',
              'For one key it returns what order(key) returns. It changes nothing'
                + ' in the graph.',
            ],
          })
          + p(`Before you start, the grader says this about the stage as it stands,`
            + ` with no such method in it. The last line is the lab's own: it records`
            + ` that the grader did refuse.`)
          + run({ stage: S, file: R('absorb-before.txt'),
            by: 'lab/u09/drill/absorb.sh' })
          + p(`And this about a reference answer, which is in the stage's lab and`
            + ` not on this page:`)
          + run({ stage: S, file: R('absorb-reference.txt'),
            by: 'lab/u09/drill/absorb.sh' })
          + check({
            q: `AFTER your attempt: how many lines of Kahn's algorithm did you`
              + ` change?`,
            a: `None should have changed. Only the START of the collecting walk`
              + ` differs: the stack begins with all the changed keys instead of`
              + ` one. Everything below any of them is collected once, because the`
              + ` collection is a set; the counting and the loop then work on the`
              + ` collection without knowing how many keys started it. A changed key`
              + ` below another changed key is collected like any other entry, which`
              + ` is the third rule. The one-key method becomes its fast path and a`
              + ` call to the new one.` }) },
      ],
    },
  ],

  card: {
    one: 'The cache keeps a graph of which entry is computed from which. An edge that'
      + ' would close a cycle is refused when it is added. A change drops the'
      + ' dependents, or recomputes them after the lock, each after what it depends'
      + ' on; an exit takes its dependents with it.',
    say: '"Each edge is stored in two maps, one per direction. Adding an edge walks up'
      + ' from the parent and refuses if it meets the child. A change asks the graph'
      + ' for the dependents in topological order, by Kahn\'s algorithm, and either'
      + ' drops them through the one exit or queues them and loads them again once'
      + ' the lock is released."',
    carries: 'The one way out, decide then mutate, and the caller\'s code never under'
      + ' the lock. The cascade is four lines because of the first; the family count'
      + ' is the second; recompute after the lock is the third.',
    reverses: 'Until now one exit removed one entry. Now one exit can take a whole'
      + ' subtree, so any code that exits a list it made earlier must check each'
      + ' entry is still there.',
  },
};
