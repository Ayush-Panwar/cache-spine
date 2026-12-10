'use strict';
// Unit 3 — entries that expire, GROWN on stage two's cache: a deadline per entry, a
// clock handed in when a run needs time to move, the read that finds a dead entry, the
// remove hook and what it costs each rule, a heap of deadlines and its stale pair, a
// sweep by hand, expire after access, then expiry against the rules. Finished files last.
const {
  c3, t, k, n, g, p, table, fileBench, flow, pointedAt, diffBench, run, stepper,
  predict, check, say, defend, decisions, figure, completion, cold, ladder,
} = require('../dsl');

const S = 'stage-03-expiry';
const S2 = 'stage-02-rules';
const R = f => `lab/u03/runs/${f}`;
const STEP = (s, f) => `lab/u03/steps/${s}/${f}`;
const RUNALL = 'lab/u03/run-all.sh';
const COMPILED = 'lab/entries/compile.txt';

// ---------------------------------------------------------------- drawings

const MONO = 'font-family="IBM Plex Mono, monospace" font-size="14"';
const SANS = 'font-family="IBM Plex Sans, sans-serif" font-size="13"';
const box = (x, y, label, w = 64, dashed = false, h = 40) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="none" `
  + `stroke="currentColor"${dashed ? ' stroke-dasharray="4 4"' : ''}/>`
  + `<text x="${x + w / 2}" y="${y + 25}" text-anchor="middle" ${MONO}>${label}</text>`;
const words = (x, y, text) => `<text x="${x}" y="${y}" ${SANS}>${text}</text>`;
const code = (x, y, text) => `<text x="${x}" y="${y}" ${MONO}>${text}</text>`;
const marker = id => `<defs><marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5" `
  + `markerWidth="7" markerHeight="7" orient="auto-start-reverse">`
  + `<path d="M0,0 L10,5 L0,10 z" fill="currentColor"/></marker></defs>`;
const arrow = (x1, y1, x2, y2, id, dashed) =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="currentColor" `
  + `${dashed ? 'stroke-dasharray="4 4" ' : ''}marker-end="url(#${id})"/>`;

const figTwoExits = figure({
  caption: 'Until now a key left for one reason: the cache was full and the rule chose '
    + 'it. The rule forgot the key in the same call. An expired key leaves for a reason '
    + 'the rule knows nothing about. If the cache only drops it from the map, the rule '
    + 'goes on holding it.',
  svg: `<svg viewBox="0 0 760 250" role="img" aria-label="Two rows. In the top row,
 eviction: the cache asks the rule for a key, the rule forgets the key and returns it,
 and the cache removes it from the map. Both forget. In the bottom row, expiry: the
 cache finds an entry past its deadline and removes it from the map. No arrow reaches
 the rule, which still holds the key.">
${marker('u3a')}<g fill="currentColor">
${words(20, 24, 'eviction: the rule chose the key')}
${box(20, 40, 'map: B', 150)}${box(560, 40, 'rule: B', 150)}
${arrow(172, 52, 556, 52, 'u3a')}${words(250, 46, 'full: give me one to let go')}
${arrow(556, 72, 172, 72, 'u3a', true)}${words(250, 92, 'A, and I have forgotten it')}
${words(20, 136, 'expiry: nobody chose the key')}
${box(20, 152, 'map: B', 150)}${box(560, 152, 'rule: A, B', 150)}
${words(250, 170, 'A is past its deadline: the map drops it')}
${words(250, 192, 'no call crosses to the rule')}
${words(560, 216, 'still holds A')}
</g></svg>`,
});

const figRing = figure({
  caption: 'Left: slots in an array. A key that leaves from the middle leaves an empty '
    + 'slot, and the rule remembered only one empty slot at a time. Right: each slot '
    + 'points at its two neighbours. A slot that leaves is unlinked, the same two '
    + 'assignments as in the LRU list, and no empty slot exists to be forgotten.',
  svg: `<svg viewBox="0 0 760 220" role="img" aria-label="On the left, an array of four
 slots: empty, B, D, E. The hand points at the empty slot. On the right, a ring of
 three linked slots B, D and E, each with an arrow to the next, and the hand pointing
 at B.">
${marker('u3b')}<g fill="currentColor">
${words(20, 24, 'a ring kept in an array, after A and C expired')}
${box(20, 50, '', 64, true)}${box(90, 50, 'B')}${box(160, 50, 'D')}${box(230, 50, 'E')}
${arrow(52, 140, 52, 96, 'u3b')}${words(20, 160, 'the hand: nothing here to evict')}
${words(420, 24, 'a ring of linked slots')}
${box(420, 50, 'B')}${box(530, 50, 'D')}${box(640, 50, 'E')}
${arrow(486, 70, 526, 70, 'u3b')}${arrow(596, 70, 636, 70, 'u3b')}
${arrow(672, 96, 452, 120, 'u3b', true)}${words(520, 136, 'E points back at B')}
${arrow(452, 180, 452, 124, 'u3b')}${words(420, 200, 'the hand always finds a key')}
</g></svg>`,
});

const figHeap = figure({
  caption: 'The heap holds pairs: a deadline and a key. The earliest deadline is on top, '
    + 'so the cache looks only at pairs that are due. A pair is never edited. When an '
    + 'entry gets a new deadline, a new pair goes in and the old one stays until it '
    + 'reaches the top. There it is compared with the entry and thrown away.',
  svg: `<svg viewBox="0 0 760 230" role="img" aria-label="On the left the map: entry A
 with deadline 103. On the right the heap, earliest first: the pair 5 and A, marked
 stale, and the pair 103 and A, marked current. An arrow from the entry points at the
 current pair. The clock reads 6, so only the stale pair is due.">
${marker('u3c')}<g fill="currentColor">
${words(20, 24, 'the map')}${box(20, 40, 'A = 2, deadline 103', 220)}
${words(420, 24, 'the heap, earliest first')}
${box(420, 40, '5 : A', 120, true)}${words(552, 64, 'stale: A no longer expires at 5')}
${box(420, 100, '103 : A', 120)}${words(552, 124, 'current: it matches the entry')}
${arrow(242, 70, 416, 116, 'u3c')}
${words(20, 180, 'the clock reads 6: only the top pair is due')}
${words(20, 204, 'the sweep takes it off, sees 5 is not 103, and removes nothing')}
</g></svg>`,
});

// ---------------------------------------------------------------- 1. a deadline

const secDeadline = {
  id: 'deadline', kind: 'ground', covers: ['K03', 'V3.01'],
  question: 'How does an entry stop being served after a while?',
  short: 'A deadline, and a clock you can move',
  nofig: 'one field, one comparison, and a run of five ticks: the run is the picture',
  parts: [
    p(`The cache of the last page keeps an entry until the rule lets it go. The next`
      + ` request is the common one: "this value is only good for a while". The caller`
      + ` gives a ${t('time to live')}, which many write as ${t('TTL')}: how long the entry may be`
      + ` served. The cache turns it into a ${t('deadline')}: the first moment at which`
      + ` the entry is no longer served. An entry past its deadline has`
      + ` ${t('expired', 'expired')}.`),
    p(`Start with the least that could work. The entry gets one field.`),
    fileBench({ stage: S, file: STEP('s1', 'models/Entry.java'), notes: [
      { lines: '5', text: `The deadline of an entry that never expires: the largest`
        + ` number a ${k('long')} holds. No clock ever reaches it.` },
      { lines: '9', text: `The new field. Every entry starts with no deadline.` },
    ] }),
    flow(`The cache fills the field on a put and compares it on a get. It asks the`
      + ` machine for the time.`),
    fileBench({ stage: S, file: STEP('s1', 'services/Cache.java'), notes: [
      { lines: '35', text: `The check, added where the value is returned. Past the`
        + ` deadline, the caller gets null: a miss.` },
      { lines: '39-42', text: `The old put. It stores an entry that never expires, so`
        + ` code written for the earlier stages behaves as before.` },
      { lines: '48-49', text: `A negative time is refused before anything changes.`
        + ` Zero means never. Otherwise the deadline is now plus the time to live.` },
      { lines: '53', text: `A new value brings a new deadline.` },
      { lines: '61', text: `So does a new key.` },
    ] }),
    p(`Put one entry and read it straight back.`),
    run({ stage: S, file: R('s1.txt'), by: STEP('s1', 'Run.java') }),
    p(`The first half works. The second half cannot be shown. The program would have`
      + ` to sleep for a minute, and then what it prints would depend on how busy the`
      + ` machine was. A test like that is slow, and now and then it fails for no`
      + ` reason. The trouble is one call: ${k('System.currentTimeMillis()')}. The cache`
      + ` reaches out for the time by itself, so nobody else can set it.`),
    p(`Turn that around. The cache is handed something it can ask for the time. In the`
      + ` real program that is the machine's clock. In a test it is a number the test`
      + ` owns. Java has a ready interface for "something that gives a long":`
      + ` ${k('LongSupplier')}, with one method, ${k('getAsLong()')}.`),
    fileBench({ stage: S, file: STEP('s2', 'services/Cache.java'), notes: [
      { lines: '18', text: `The clock is a field, set once.` },
      { lines: '24-27', text: `Made the old way, the cache gets a clock that always`
        + ` says zero. Time stands still and nothing expires.` },
      { lines: '29-36', text: `The new constructor takes the clock from the caller.` },
      { lines: '43', text: `Was ${k('System.currentTimeMillis()')}.` },
      { lines: '57', text: `So was this.` },
    ] }),
    p(`One field, one more constructor, and two calls that now go to the field. The`
      + ` unit of time is whatever the clock counts. This page calls one unit a`
      + ` ${t('tick')}.`),
    predict({ id: 'u03-p-tick',
      q: `A is put at tick ${g('0')} with a time to live of ${g('5')}. The clock is`
        + ` moved by hand, one tick at a time. At which tick does ${k('get(A)')} first`
        + ` return null?`,
      keys: '5|five',
      a: `At tick ${g('5')}. The deadline is ${g('0')} + ${g('5')}, and the check is`
        + ` "now is at or past the deadline". The entry is served for five ticks, and`
        + ` the fifth one is tick ${g('4')}.` }),
    run({ stage: S, file: R('s2-ticks.txt'), by: STEP('s2', 'Ticks.java') }),
    p(`The run takes no real time and prints the same lines on every machine. That is`
      + ` what the clock bought. It has a name: the cache no longer creates or finds`
      + ` the thing it depends on, it is given it. That is ${t('dependency injection')},`
      + ` and the clock is the textbook case of it. The principle behind it is the one`
      + ` from the last page, dependency inversion: the cache depends on a small`
      + ` interface, and the machine's clock is one detail behind it. Where it would be`
      + ` wrong: injecting things a test never needs to replace. A cache does not need`
      + ` to be handed its ${k('HashMap')}.`),
    decisions({
      title: 'What this code decides about time',
      rows: [
        ['Is an entry served AT its deadline?', 'No: expired means now is at or past it',
          `the first null in the run above`],
        ['What does a time to live of zero mean?', 'The entry never expires',
          `${k('ExpiryMain')}, in the files at the end`],
        ['A negative time to live', 'Refused, before anything changes',
          `${k('ExpiryMain')}, the last ${k('R8')} check`],
        ['A cache made the old way', 'Has a clock that stands still and no time to'
          + ' live: nothing expires', `the two earlier entry files print what they`
          + ` printed`],
      ],
      where: `These are the choices this code makes. How they are asked for in the room`
        + ` is part of the round, which has its own page later in this preparation.`,
    }),
    p(c3('u19', 'expiry', 'What "expired" means, argued at more length.'),
      c3('u19', 'ttlfirst', 'A time to live as the only reason an entry leaves.')),
    say(`Each entry carries a deadline, set from a time to live on every write. A read`
      + ` compares it with the clock, and at or past the deadline it is a miss. The`
      + ` clock is handed to the cache, so a test moves time by hand and never sleeps.`,
      { from: 'measured', stage: S, run: R('s2-ticks.txt') }),
  ],
};

// ---------------------------------------------------------------- 2. the dead entry is read

const secLazy = {
  id: 'lazy', kind: 'mechanism', covers: ['K03', 'F01', 'V3.03'],
  question: 'What should a read do when it finds an entry that has expired?',
  short: 'The read that finds a dead entry',
  parts: [
    p(`Step 2 returns null for an expired entry and does nothing else. Look at where`
      + ` the check sits: after the rule was told of the read. Push on that with a full`
      + ` cache.`),
    predict({ id: 'u03-p-dead',
      q: `Capacity ${g('2')}, LRU. A was put with a time to live of ${g('5')}, then B,`
        + ` which never expires. At tick ${g('6')}, ${k('get(A)')} returns null. Then C`
        + ` is put. Which key is evicted?`,
      keys: 'B',
      a: `B, the live one. The read of dead A was told to the rule, which moved A to`
        + ` the safe end. That left B as the least recently used.` }),
    run({ stage: S, file: R('s2-dead.txt'), by: STEP('s2', 'Dead.java') }),
    p(`Two things went wrong in one call. The dead entry was <i>promoted</i>: under`
      + ` LRU it moved to the safe end, and under LFU its count went up. And it was`
      + ` kept, so the cache gave up a live entry to make room while holding a dead`
      + ` one. The last line of each block is the cost: B is gone.`),
    p(`Both have the same cure. Ask about the deadline first. If the entry has`
      + ` expired, it is a miss, the rule hears nothing, and the entry leaves. Checking`
      + ` at the moment of the read, and not before, is called ${t('lazy expiry')}:`
      + ` the cache does no work for an expired entry until somebody asks for it.`),
    diffBench({
      broken: { stage: S, file: STEP('s2', 'services/Cache.java'), from: 38, to: 45,
        label: 'step 2: the rule is told, then the check' },
      fixed: { stage: S, file: STEP('s3', 'services/Cache.java'), from: 38, to: 48,
        label: 'step 3: the check first, and the entry leaves the map' },
    }),
    predict({ id: 'u03-p-i1',
      q: `Step 3 removes the expired key from the map. The first line of the invariant`
        + ` sheet says the map and the rule hold the same keys. Does it still hold`
        + ` after ${k('get(A)')}?`,
      keys: 'no|broken|rule',
      a: `No. The map dropped A. Nobody told the rule, so the rule still holds A.` }),
    predict({ id: 'u03-p-i2',
      q: `After that read, three new keys are put: C, D and E. The capacity is`
        + ` ${g('2')}. How many entries does the map hold at the end?`,
      keys: '3|three',
      a: `Three. Sooner or later the rule names A as the key to evict. The map has no`
        + ` A, so nothing leaves, and the new key is stored anyway.` }),
    run({ stage: S, file: R('s3.txt'), by: STEP('s3', 'Run.java') }),
    p(`${k('I1')} is broken from the read on. Three puts later the damage is real. For`
      + ` E the rule hands back A as the key to evict. The map has no A to remove, so`
      + ` nothing leaves, and the map holds ${n('3', S, R('s3.txt'))} entries in a`
      + ` capacity of two. That is the second line of the sheet, ${k('I2')}.`),
    figTwoExits,
    p(`This is the first time a key leaves that the rule did not choose. The seam has`
      + ` no way to say so. The last page left it out on purpose, because nothing`
      + ` needed it. Now something does.`),
    check({
      q: `Step 2 kept the expired entry and returned null. Step 3 removes it. Why not`
        + ` keep it, with the check moved first, and let a later step clean up?`,
      a: `Because a kept entry still takes one of the cache's places. The rule would`
        + ` go on ranking it against live entries, and when it was not the coldest a`
        + ` live entry would be evicted in its place. The read has already found the`
        + ` entry and knows it is dead. Removing it there costs nothing more.` }),
    say(`On a read I check the deadline before I tell the eviction rule anything. An`
      + ` expired entry is a miss and is removed on the spot. If the rule heard of the`
      + ` read first, a dead entry would be promoted and a live one evicted in its`
      + ` place. I ran that.`,
      { from: 'measured', stage: S, run: R('s2-dead.txt') }),
  ],
};

// ---------------------------------------------------------------- 3. the remove hook

const secRemove = {
  id: 'remove', kind: 'mechanism', covers: ['K03'],
  question: 'How does the rule learn that a key left without being chosen?',
  short: 'The hook for a removal',
  nofig: 'one method on the interface and one in the cache: the two short diffs are'
    + ' the picture',
  parts: [
    predict({ id: 'u03-p-hook',
      q: `The cache must tell the rule that an expired key has left. What does the rule`
        + ` need to be handed, and what should it hand back?`,
      keys: 'key|nothing|void',
      a: `The key, and nothing back. The cache already knows which key it is. The rule`
        + ` only has to forget it.` }),
    p(`The seam gets one more method. The cache calls it when a held key leaves for a`
      + ` reason the rule did not choose.`),
    fileBench({ stage: S, file: 'strategies/EvictionPolicy.java', run: COMPILED, notes: [
      { lines: '24-25', text: `The new hook. ${k('evict()')} is "pick one and forget`
        + ` it". This is "forget this one". The rule returns nothing: the cache`
        + ` already knows the key.` },
    ] }),
    flow(`In the cache, the two lines that must always go together get a method of`
      + ` their own.`),
    diffBench({
      broken: { stage: S, file: STEP('s3', 'services/Cache.java'), from: 77, to: 80,
        label: 'step 3' },
      fixed: { stage: S, file: STEP('s4', 'services/Cache.java'), from: 77, to: 86,
        label: 'step 4: drop' },
    }),
    p(`The read calls ${k('drop(key)')} where it called ${k('map.remove(key)')}. Every`
      + ` later feature that removes an entry the rule did not choose will call it too,`
      + ` so the pair cannot be half done. Now the first rule. LRU already has all it`
      + ` needs: its map finds the node, and ${k('unlink')} takes a node out from`
      + ` anywhere.`),
    predict({ id: 'u03-p-lru',
      q: `LRU holds a map from key to node, and the nodes in a doubly linked list. How`
        + ` does the work of forgetting one given key grow with the number of keys?`,
      keys: 'not|constant|O\\(1\\)|same|no',
      a: `It does not grow. One lookup in the map, then two links rewritten, at any`
        + ` size.` }),
    diffBench({
      broken: { stage: S2, file: 'strategies/LruPolicy.java', from: 48, to: 56,
        label: 'stage two: evict, then keys' },
      fixed: { stage: S, file: 'strategies/LruPolicy.java', from: 48, to: 62,
        label: 'now: remove between them' },
    }),
    predict({ id: 'u03-p-step4',
      q: `The script of the last section, on step 4. B and A are held, A expires and`
        + ` is read. Which keys does the rule hold after that read?`,
      keys: 'B',
      a: `Only B. The read dropped A from the map and told the rule in the same`
        + ` method.` }),
    p(`The same script as before, on step 4.`),
    run({ stage: S, file: R('s4-lru.txt'), by: STEP('s3', 'Run.java') }),
    p(`The sheet holds on every line, and the map ends at two of two. For LRU the hook`
      + ` cost ${n('6', S, R('s4-cost.txt'))} lines and the removal is ${k('O(1)')}.`
      + ` The other three rules were built on the last page for a world where only`
      + ` they chose who left. Each one has to pay something different.`),
    check({
      q: `${k('evict()')} already removes a key from the rule. Why not have the cache`
        + ` call it for an expired entry?`,
      a: `Because ${k('evict()')} chooses. It would forget the key the RULE thinks`
        + ` should leave, not the one that expired. The cache needs to name the key.` }),
    say(`Expiry is the first exit the eviction rule did not choose, so the seam gets a`
      + ` remove hook. In the cache one private method takes a key out of the map and`
      + ` tells the rule, and every exit of that kind goes through it.`,
      { from: 'measured', stage: S, run: R('s4-lru.txt') }),
  ],
};

// ---------------------------------------------------------------- 4. what it costs each rule

const secCost = {
  id: 'cost', kind: 'mechanism', covers: ['K03', 'S6'],
  question: 'What does one new hook cost in every rule?',
  short: 'The honest cost, rule by rule',
  parts: [
    p(`A method added to an interface must be written in every class that implements`
      + ` it, or nothing compiles. Take each rule in turn. Write the first thing that`
      + ` comes to mind, run it, and then see what it has to become.`),
    p(`<b>FIFO.</b> The rule is an ${k('ArrayDeque')}: keys in at the back, out at the`
      + ` front. It has a ${k('remove(Object)')}, so the first try is one line.`),
    fileBench({ stage: S, file: STEP('s4', 'strategies/FifoPolicy.java'), notes: [
      { lines: '30-34', text: `One line, and it works. The question is how the queue`
        + ` finds the key.` },
    ] }),
    predict({ id: 'u03-p-fifo',
      q: `The queue holds ${g('1000')} keys. The newest one expires and is removed.`
        + ` How many keys does the queue compare it with?`,
      keys: '1000|all|every|thousand',
      a: `All of them. An array-backed queue has no index by key. It walks from the`
        + ` front until it finds a match.` }),
    run({ stage: S, file: R('s4-fifo-queue.txt'), by: STEP('s4', 'Fifo.java') }),
    p(`The work grows with the cache: ${n('100000', S, R('s4-fifo-queue.txt'))}`
      + ` comparisons for one removal at that size. Every expiry would pay it. What FIFO`
      + ` needs is arrival order AND removal by key. The last page met a class that`
      + ` does both, inside LFU's buckets: ${k('LinkedHashSet')}.`),
    fileBench({ stage: S, file: 'strategies/FifoPolicy.java', run: COMPILED, notes: [
      { lines: '10-11', text: `The queue is now a set that remembers arrival order.` },
      { lines: '26-31', text: `The oldest key is the first one the set hands out.` },
      { lines: '33-37', text: `The hook: a hash lookup, no walk.` },
    ] }),
    p(`The same measurement, on this class.`),
    run({ stage: S, file: R('s4-fifo-set.txt'), by: STEP('s4', 'Fifo.java') }),
    p(`No key is compared at any size: the set finds the key by its hash. The price is`
      + ` memory, read off the classes and not measured here: a linked hash set keeps a`
      + ` node per key where the array kept one reference.`),
    p(`<b>LFU.</b> The first try takes the key out of its bucket and forgets its count.`
      + ` Then recall the comment the last page left in ${k('evict()')}: ${k('lowest')}`
      + ` is only repaired by the insert that follows an eviction. A removal has no`
      + ` insert after it.`),
    predict({ id: 'u03-p-lfu',
      q: `LFU holds A with three uses and B with one. B is removed. ${k('lowest')} still`
        + ` names B's count. What does the next ${k('evict()')} find in that bucket?`,
      keys: 'nothing|null|empty|no',
      a: `Nothing. The bucket was deleted when B left it. The first try asks a missing`
        + ` bucket for its first key.` }),
    run({ stage: S, file: R('s4-lfu-naive.txt'), by: STEP('s4', 'Lfu.java') }),
    p(`This run drives the rule by hand, with no cache. The cache of this stage never`
      + ` calls ${k('remove')} and then ${k('evict()')} with no insert between: a`
      + ` removal makes room, so the next put does not evict. But a rule that is only`
      + ` right for one caller's habits is a trap for the next stage. The repair is one`
      + ` check at the top of ${k('evict()')}.`),
    diffBench({
      broken: { stage: S, file: STEP('s4', 'strategies/LfuPolicy.java'), from: 37, to: 55,
        label: 'the first try' },
      fixed: { stage: S, file: 'strategies/LfuPolicy.java', from: 37, to: 60,
        label: 'the finished rule' },
    }),
    run({ stage: S, file: R('s4-lfu.txt'), by: STEP('s4', 'Lfu.java') }),
    p(`The removal stays ${k('O(1)')}. The search for the next lowest bucket runs only`
      + ` when a removal has emptied the lowest one, and it looks at the counts in use,`
      + ` not at the keys. ${k('evict()')} now calls ${k('remove')} for its own victim,`
      + ` so there is one place that forgets a key.`),
    p(`<b>CLOCK.</b> The rule keeps its keys in an array of slots. Its ${k('evict()')}`
      + ` empties one slot and remembers it in ${k('free')}, for the insert that`
      + ` follows. The first try does the same for a removal.`),
    fileBench({ stage: S, file: STEP('s4', 'strategies/ClockPolicy.java'), notes: [
      { lines: '59-65', text: `The slot is emptied and remembered. But ${k('free')} is`
        + ` one number. A second removal overwrites it.` },
    ] }),
    predict({ id: 'u03-p-clock',
      q: `CLOCK, capacity ${g('3')}, holding A, B, C. A and C expire and are removed.`
        + ` Then D, E and F are put. How many slots did the rule forget, and what does`
        + ` the hand find there?`,
      keys: 'one|1|empty|null|nothing',
      a: `One: the slot of A. C's slot overwrote it in ${k('free')}. When the cache is`
        + ` full again the hand stops at that empty slot and hands back no key.` }),
    run({ stage: S, file: R('s4-clock-naive.txt'), by: STEP('s4', 'Clock.java') }),
    p(`This one is reached through the cache, in five calls. The hand returns an empty`
      + ` slot as the victim, nothing leaves the map, and F is stored anyway:`
      + ` ${n('4', S, R('s4-clock-naive.txt'))} entries in a capacity of three. An array`
      + ` cannot lose a middle slot cheaply. A ring of linked slots can.`),
    figRing,
    fileBench({ stage: S, file: 'strategies/ClockPolicy.java', run: COMPILED, notes: [
      { lines: '16-26', text: `A slot holds its key, its bit and its two neighbours.` },
      { lines: '28-29', text: `The map finds a slot by key. The hand is a slot, not an`
        + ` index.` },
      { lines: '31-46', text: `A new key is linked just behind the hand. That is the`
        + ` place the old code gave it: the slot the last eviction emptied.` },
      { lines: '58-67', text: `The hand walks as before, and then removes its victim`
        + ` the same way the hook does.` },
      { lines: '69-80', text: `The hook. The last key leaving empties the ring.`
        + ` Otherwise two links are rewritten, and the hand steps on if it stood here.` },
      { lines: '82-94', text: `For the checks: one turn from the hand.` },
    ] }),
    p(`The same five calls, through the cache.`),
    run({ stage: S, file: R('s4-clock.txt'), by: STEP('s4', 'Clock.java') }),
    p(`Three of three, and the sheet holds. Here is the whole bill.`),
    run({ stage: S, file: R('s4-cost.txt'), by: RUNALL }),
    table(['rule', 'the first try', 'what the run showed', 'what it became',
      'a removal costs'], [
      ['lru', 'unlink the node', 'nothing wrong', 'the same', k('O(1)')],
      ['fifo', `${k('ArrayDeque.remove')}`, 'a walk over every key',
        'a set that keeps arrival order', k('O(1)')],
      ['lfu', 'leave the bucket', `${k('evict()')} threw on a missing bucket`,
        'one check before evicting', k('O(1)')],
      ['clock', 'empty the slot', 'the cache went over its capacity',
        'a ring of linked slots', k('O(1)')],
    ]),
    p(`${k('RulesMain')}, the entry file of the last page, prints the same lines on`
      + ` these four rules as it did on the old ones. That is checked at the end of`
      + ` this page.`),
    p(`Two names belong here. The last page said the open/closed claim has a limit: a`
      + ` new kind of rule is a new file, but a new kind of EVENT opens the interface`
      + ` and every rule. This section is that limit, measured: five files changed for`
      + ` one hook. And the CLOCK run shows what the`
      + ` ${t('Liskov substitution principle')} is about. The cache is written against`
      + ` ${k('EvictionPolicy')} and must work with any class that implements it. The`
      + ` first-try CLOCK compiled, and broke the cache by returning a victim that was`
      + ` not there. A class that has the methods of an interface but does not keep`
      + ` its promises is not a substitute. Where naming it would be wrong: when there`
      + ` is one implementation and nothing is being substituted.`),
    check({
      q: `LFU forgets the count of a removed key. What would keeping it mean?`,
      a: `A key that expired with a hundred uses would come back with a hundred and`
        + ` one. It would be protected by popularity it earned as a different value.`
        + ` And counts for keys the cache no longer holds would pile up without`
        + ` limit.` }),
    say(`Adding the remove hook touched every rule. LRU already had it. FIFO's array`
      + ` queue would search, so it became a linked hash set. LFU's lowest count could`
      + ` name a bucket that is gone, so evict checks it. CLOCK's array would leave holes, so its ring`
      + ` became linked slots. All four remove in constant time now.`,
      { from: 'measured', stage: S, run: R('s4-cost.txt') }),
  ],
};

// ---------------------------------------------------------------- 5. the heap

const secHeap = {
  id: 'heap', kind: 'mechanism', covers: ['K03', 'V3.03', 'V3.05', 'F02', 'S6'],
  question: 'Who removes an expired entry that nobody reads?',
  short: 'A heap of deadlines, and a sweep',
  parts: [
    p(`Lazy expiry removes an entry when it is read. An entry nobody reads again is`
      + ` never removed.`),
    predict({ id: 'u03-p-noread',
      q: `Capacity ${g('3')}, LRU. C is put and never expires. Then A and B, each with a`
        + ` time to live of ${g('5')}. At tick ${g('6')} nobody has read anything. D is`
        + ` put. Which key leaves?`,
      keys: 'C',
      a: `C, the only live one. It is the least recently used, and the cache does not`
        + ` know A and B are dead: it only finds out when it reads them.` }),
    run({ stage: S, file: R('s5-before.txt'), by: STEP('s5', 'Before.java') }),
    p(`So a write has to clear the expired entries before it evicts anyone. How does`
      + ` it find them?`),
    table(['way to find the expired', 'work per write', 'verdict'], [
      ['loop over the whole map', 'every entry, live or not', 'too slow: a put would'
        + ' be O(n)'],
      ['keep the deadlines sorted, earliest first', 'only the entries that are due',
        'built below'],
      ['a timer wheel: buckets of entries by deadline, turned by the clock',
        'constant per entry', 'what the large libraries do; ' + c3('u38', 'beyond',
          'told here')],
    ]),
    p(`The middle row needs a structure that always gives its smallest item and takes`
      + ` a new one cheaply. That is a ${t('heap')}. Java's is ${k('PriorityQueue')}:`
      + ` ${k('peek')} looks at the smallest, ${k('poll')} takes it, ${k('add')} puts`
      + ` one in, each in ${k('O(log n)')} or better. The items are pairs: a deadline,`
      + ` and the key it belongs to.`),
    fileBench({ stage: S, file: 'models/ExpiryHeap.java', run: COMPILED, notes: [
      { lines: '13-22', text: `A pair cannot be changed once made. That matters below.` },
      { lines: '24-25', text: `Ordered by deadline, earliest on top.` },
      { lines: '27-30', text: `Called when an entry gets a deadline.` },
      { lines: '32-37', text: `The only way out. If the earliest pair is not due yet,`
        + ` no later one is, and the answer is null without a search.` },
      { lines: '43-48', text: `For the checks.` },
    ] }),
    flow(`The cache gets a method that takes due pairs off the heap and drops their`
      + ` entries. A put calls it before it looks at anything else. Here is the first`
      + ` version of that method, and it has a bug.`),
    fileBench({ stage: S, file: 'lab/u03/wrong/services/Cache.java', notes: [
      { lines: '83', text: `The put clears what is due, then goes on as before.` },
      { lines: '105-119', text: `Take a due pair, drop its entry, count it, until no`
        + ` pair is due. The check inside skips a key the cache no longer holds.` },
      { lines: '147-152', text: `Whenever an entry gets a deadline, a pair goes in.` },
    ] }),
    p(`A pair says what was true when it was added. If the entry has changed since, the`
      + ` pair is out of date. The word for such a pair is ${t('stale')}.`),
    predict({ id: 'u03-p-stale',
      q: `A is put at tick ${g('0')} with a time to live of ${g('5')}. At tick ${g('3')}`
        + ` it is put again with ${g('100')}. Which pairs are in the heap now?`,
      keys: '5.*103|two|2|both',
      a: `Two: ${k('5:A')} from the first put and ${k('103:A')} from the second.`
        + ` Nothing took the first one out. A heap can only give up its top.` }),
    run({ stage: S, file: R('s5-stale-wrong.txt'), by: STEP('s5', 'Stale.java') }),
    p(`The last put, of B, clears what is due. The pair ${k('5:A')} is due. The sweep`
      + ` believes it and drops A, which had ${n('103', S, R('s5-stale-wrong.txt'))} as`
      + ` its deadline. A fresh value is gone long before its time, because of a pair`
      + ` that was stale.`),
    figHeap,
    p(`Taking the old pair out of the middle of a heap at the second put would cost a`
      + ` search. It is cheaper to leave it and not believe it. When a pair comes off`
      + ` the top, compare its deadline with the entry's. If they differ, the pair is`
      + ` stale: throw it away and go on.`),
    diffBench({
      broken: { stage: S, file: 'lab/u03/wrong/services/Cache.java', from: 105, to: 119,
        label: 'every pair is believed' },
      fixed: { stage: S, file: 'services/Cache.java', from: 105, to: 119,
        label: 'the finished sweep' },
    }),
    run({ stage: S, file: R('s5-stale.txt'), by: STEP('s5', 'Stale.java') }),
    p(`A keeps its value. This trick has a name, ${t('lazy deletion')}: an item is not`
      + ` removed from the structure when it stops being true, it is recognised and`
      + ` skipped when it surfaces. It is a technique, not one of the classic design`
      + ` patterns. Where it would be wrong: when stale items can pile up faster than`
      + ` they surface. The next section measures exactly that.`),
    p(`Now the first script again, on the finished cache.`),
    run({ stage: S, file: R('s5-after.txt'), by: STEP('s5', 'After.java') }),
    p(`A and B left and C stayed. The second block is the reason for the heap: with`
      + ` ${n('1000', S, R('s5-after.txt'))} entries held and three due, the sweep took`
      + ` ${n('3', S, R('s5-after.txt'))} pairs. A loop over the map would have looked`
      + ` at all of them.`),
    p(`A put clears everything that is due. If ten thousand entries expire in the same`
      + ` tick, one unlucky put pays for all of them. A caller who cares can clear in`
      + ` small pieces, at a time of their choosing. That is why the method is public`
      + ` and takes a limit: ${k('sweep(maxWork)')}. One unit of work is one pair taken`
      + ` off the heap.`),
    predict({ id: 'u03-p-sweep',
      q: `Four keys are put at tick ${g('0')} and again at tick ${g('2')}, each time with`
        + ` a time to live of ${g('5')}. At tick ${g('8')} all four have expired.`
        + ` ${k('sweep(3)')} is called. How many entries leave?`,
      keys: '0|none|zero|no',
      a: `None. The three earliest pairs are from the first puts. All three are`
        + ` stale. The work was spent, and nothing left.` }),
    run({ stage: S, file: R('s5-sweep.txt'), by: STEP('s5', 'Sweep.java') }),
    p(`So ${k('maxWork')} bounds the WORK of a call, not the number of entries it`
      + ` removes. That is the honest thing to bound: it is what the caller's time`
      + ` depends on.`,
      c3('u21', 'removal', 'The heap and the sweep, built slowly, with a thread that'
        + ' calls the sweep.')),
    p(`What it costs in memory, read off the code: two ${k('long')} fields on every`
      + ` entry, and one pair in the heap for every write that carries a deadline. A`
      + ` stale pair stays until its own deadline passes and a write or a sweep takes`
      + ` it off.`),
    check({
      q: `${k('size()')} still returns the size of the map. What does it count that a`
        + ` caller might not expect?`,
      a: `Expired entries that nothing has cleared yet. Making it exact would mean a`
        + ` sweep inside ${k('size()')}. This cache keeps ${k('size()')} constant-time`
        + ` and says so in its comment. A caller who needs the exact number calls`
        + ` ${k('sweep')} first.` }),
    say(`Expired entries nobody reads are found through a min-heap of deadline and key`
      + ` pairs. Every write first takes the due pairs off and drops their entries, so`
      + ` the dead leave before anyone live is evicted. A key written again leaves a`
      + ` stale pair behind, so I compare the pair's deadline with the entry's before`
      + ` I trust it. A public sweep with a work limit lets the caller clear in small`
      + ` pieces.`,
      { from: 'measured', stage: S, run: R('s5-stale.txt') }),
  ],
};

// ---------------------------------------------------------------- 6. expire after access

const secAccess = {
  id: 'access', kind: 'mechanism', covers: ['K03', 'V3.02', 'S6'],
  question: 'What if an entry should live as long as somebody keeps using it?',
  short: 'Expire after access',
  nofig: 'the stepper in this section is the picture: one script, two ways to count',
  parts: [
    p(`A time to live counted from the write suits a value that goes out of date. A`
      + ` login session is different: it should end after a while of <i>no use</i>.`),
    run({ stage: S, file: R('s6-before.txt'), by: STEP('s6', 'Before.java') }),
    p(`The session was read, and four ticks later it is gone. What is wanted is that`
      + ` each read starts the five ticks again. That is ${t('expire after access')}.`
      + ` The cache now has two answers to`
      + ` one question, "what is the deadline after this event?", and the last page`
      + ` showed what to do with that: put the question behind an interface.`),
    fileBench({ stage: S, file: 'strategies/ExpiryPolicy.java', run: COMPILED, notes: [
      { lines: '10-11', text: `Asked on every put.` },
      { lines: '13-14', text: `Asked on every read that hits.` },
    ] }),
    flow(`The behaviour the cache had so far is the first class: a read leaves the`
      + ` deadline alone.`),
    fileBench({ stage: S, file: 'strategies/AfterWrite.java', run: COMPILED, notes: [
      { lines: '8-11', text: `What step 1 computed inside ${k('put')}, moved here.` },
      { lines: '13-16', text: `A read hands back the deadline it was given.` },
    ] }),
    flow(`The second class differs in one method.`),
    fileBench({ stage: S, file: 'strategies/AfterAccess.java', run: COMPILED, notes: [
      { lines: '13-16', text: `A read counts the time to live again from now. That`
        + ` needs the entry's own time to live, so the entry now stores it.` },
    ] }),
    predict({ id: 'u03-p-access',
      q: `Time to live ${g('5')}, counted from the last use. The session is put at tick`
        + ` ${g('0')} and read at ticks ${g('4')}, ${g('8')} and ${g('12')}. Is it`
        + ` still there at tick ${g('20')}?`,
      keys: 'no|gone|null|17',
      a: `No. The last read moved the deadline to`
        + ` ${n('17', S, R('s6-after.txt'))}. Nothing used it after that.` }),
    run({ stage: S, file: R('s6-after.txt'), by: STEP('s6', 'After.java'), from: 1, to: 10 }),
    p(`This is the Strategy pattern a second time, on a second axis: the cache holds`
      + ` one ${k('ExpiryPolicy')} and does not know which. It is fair to say where it`
      + ` is thin. The two classes differ in one line, and a boolean would have done`
      + ` the job today. The interface earns its place when a third answer arrives,`
      + ` such as a deadline that depends on the value. ` + c3('u20', 'tti',
        'That fuller policy, with a separate answer for a create, an update and a read.')),
    p(`It is not free. Under this policy every read that hits moves a deadline, and`
      + ` every moved deadline puts a pair in the heap. The old pair becomes stale.`),
    run({ stage: S, file: R('s6-after.txt'), by: STEP('s6', 'After.java'), from: 12, to: 13 }),
    p(`One entry, a thousand reads, and ${n('1001', S, R('s6-after.txt'))} pairs in the`
      + ` heap until something sweeps. A read is also no longer ${k('O(1)')}: it pays`
      + ` ${k('O(log n)')} for the pair. Counted from the write, the same reads add no`
      + ` pair at all. That is the trade to say out loud when asked for this policy.`
      + ` The usual cure is to let the read change only the entry, and to put the pair`
      + ` back with its new deadline when the old one surfaces. This stage does not`
      + ` build that.`),
    p(`Step through one script under both policies. Pick one with the buttons.`),
    stepper({
      id: 'u03-expiry',
      caption: 'One script, a time to live of 5, counted two ways.',
      tracks: [
        { label: 'from the last write', stage: S, rec: R('trace-write.json'),
          by: 'lab/u03/drivers/Trace.java' },
        { label: 'from the last use', stage: S, rec: R('trace-access.json'),
          by: 'lab/u03/drivers/Trace.java' },
      ],
      predicts: {
        5: { about: 'tick to 5', q: 'The clock moves to 5. Does anything leave the '
          + 'cache at this step?', keys: 'no|nothing',
          a: 'Nothing. A tick runs no code in the cache. Counted from the write, A is '
            + 'expired now and still held.' },
        6: { about: 'get(A)', q: 'A is read at tick 5. What comes back under the '
          + 'policy you picked?', keys: 'null|miss|1',
          a: 'Counted from the write: null, and A leaves. Counted from the last use: '
            + '1, because the read at tick 3 had moved the deadline to 8.' },
        7: { about: 'put(C, 3)', q: 'This put first clears what is due. Which pairs '
          + 'leave the heap, and which entries leave the cache?', keys: '5:A|5:B|stale|none',
          a: 'The pairs 5:A and 5:B leave the heap. Both are stale, so no entry '
            + 'leaves because of them.' },
        12: { about: 'sweep(1)', q: 'One unit of work. Which entry leaves?', keys: 'C',
          a: 'C, whose pair is the earliest. Counted from the last use, A has also '
            + 'expired, and needs the second call.' },
      },
    }),
    check({
      q: `Under expire after access, a hit moves the deadline. Should a ${k('get')}`
        + ` that misses, or one that finds the entry expired, move anything?`,
      a: `No. A miss has no entry to move. An expired entry is past saving: the read`
        + ` that finds it removes it. If a late read could revive an entry, "expired"`
        + ` would mean nothing, and ${k('I4')} on the sheet would be broken.` }),
    say(`For expire after access I put the deadline rule behind a small interface with two`
      + ` classes: one where only a write sets the deadline, one where every use does.`
      + ` The second makes each read push a pair onto the heap, so reads cost log n`
      + ` and stale pairs build up until a sweep. I measured a thousand reads leaving a`
      + ` thousand and one pairs.`,
      { from: 'measured', stage: S, run: R('s6-after.txt') }),
  ],
};

// ---------------------------------------------------------------- 7. against the rules

const secAgainst = {
  id: 'against', kind: 'mechanism', covers: ['K03', 'F01'],
  question: 'Does expiry hold under every rule, and across a change of rule?',
  short: 'Expiry against the rules',
  nofig: 'four short runs, one per question: each run is its own before and after',
  parts: [
    p(`Two concerns now live in one cache: who leaves when it is full, and who leaves`
      + ` when time is up. Each was tested alone. The bugs are where they meet. Four`
      + ` questions, each answered by a run on the finished cache.`),
    p(`<b>One: is an expired entry ever promoted or counted?</b>`),
    predict({ id: 'u03-p-promoted',
      q: `Capacity ${g('3')}, any rule. A is put with a time to live of ${g('5')}, then B`
        + ` and C. At tick ${g('6')}, A is read. Which keys does the rule hold after`
        + ` the read?`,
      keys: 'C.*B|B.*C',
      a: `C and B. The read found A expired, dropped it, and told the rule it had`
        + ` left.` }),
    run({ stage: S, file: R('s7.txt'), by: STEP('s7', 'Run.java'), from: 1, to: 5 }),
    p(`Under every rule the read returns null and the rule no longer holds A. No rule`
      + ` heard a read. Compare this with the run near the top of the page, where the`
      + ` rule was told first.`),
    p(`<b>Two: does a dead entry leave before a live one is evicted?</b>`),
    predict({ id: 'u03-p-room',
      q: `Capacity ${g('3')}. L never expires; the two others, ${k('D1')} and ${k('D2')},`
        + ` expired at tick ${g('5')}. At tick ${g('6')}, N is put. L is the key every`
        + ` rule would evict next. What does the cache hold afterwards?`,
      keys: 'L.*N|L, N|L and N',
      a: `L and N. The put cleared the two expired entries first. After that the cache`
        + ` was not full, so the rule was never asked.` }),
    run({ stage: S, file: R('s7.txt'), by: STEP('s7', 'Run.java'), from: 7, to: 11 }),
    p(`<b>Three: what happens to an LFU count when its key expires?</b>`),
    predict({ id: 'u03-p-count',
      q: `LFU, capacity ${g('2')}. A has five uses and expires. A is put again, then B,`
        + ` and B is read once. C arrives. Which key leaves?`,
      keys: 'A',
      a: `A. Its five uses went with the old entry. The new A has one use and B has`
        + ` two.` }),
    run({ stage: S, file: R('s7.txt'), by: STEP('s7', 'Run.java'), from: 13, to: 16 }),
    p(`<b>Four: what does a new rule inherit when expired entries are held?</b> On the`
      + ` last page a switch handed every held key to the new rule. An expired entry`
      + ` nobody has cleared is still held.`),
    run({ stage: S, file: R('s7.txt'), by: STEP('s7', 'Run.java'), from: 18, to: 20 }),
    p(`The switch sweeps first. The new rule is told of C and D and never hears of A`
      + ` or B. That cost one line in ${k('setPolicy')}, and it sits after the refusal`
      + ` of a used rule, so a refused switch still changes nothing.`),
    check({
      q: `The switch could have handed the expired keys to the new rule and let them`
        + ` leave later. What would the new rule have been told that is not true?`,
      a: `That each of them had just been stored. Under LFU they would get a count,`
        + ` under LRU a place in the order, and each would be ranked against live`
        + ` entries until something cleared it. Sweeping first costs nothing extra: a`
        + ` switch is already one pass over the keys.` }),
    decisions({
      title: 'What this cache decides where expiry meets the rule',
      rows: [
        ['A read of an expired entry', 'A miss. The rule is not told of a read; it is'
          + ' told the key left', `question one above, all four rules`],
        ['A full cache with dead entries', 'The dead leave first; the rule is asked'
          + ' only if the cache is still full', `question two`],
        ['The count, bit or place of an expired key', 'Forgotten with the key',
          `question three`],
        ['A change of rule', 'Sweeps first, so the new rule gets live keys only',
          `question four`],
        [`${k('size()')}`, 'Counts what is held, expired or not, until a write or a'
          + ' sweep', `${k('ExpiryMain')}, in the files below`],
      ],
      where: `These are the choices this code makes. Each is one an interviewer can`
        + ` ask you to justify; the round itself is rehearsed on its own page.`,
    }),
    say(`An expired entry is never told to the eviction rule as a read: under LRU it is`
      + ` not promoted and under LFU it is not counted. Every write clears the expired`
      + ` before it asks the rule for a victim, so a live entry is never evicted while`
      + ` a dead one holds its place. I ran each of these under all four rules.`,
      { from: 'measured', stage: S, run: R('s7.txt') }),
  ],
};

// ---------------------------------------------------------------- 8. the finished files

const secFiles = {
  id: 'files', kind: 'ground', covers: ['K03', 'V3.01', 'V3.02', 'V3.03'],
  question: 'What do the finished files look like, in the order you type them?',
  short: 'The finished files',
  nofig: 'the files themselves, with every changed line marked from the recorded diff',
  parts: [
    p(`Thirteen files changed or arrived: five new and eight changed. The seam, the`
      + ` heap, the expiry policy with its two classes, FIFO and CLOCK are whole in`
      + ` their sections above and are not repeated. The rest follow, leaf first.`),
    fileBench({ stage: S, file: 'models/Entry.java', run: COMPILED, notes: [
      { lines: '5', text: `No deadline at all.` },
      { lines: '9-10', text: `The entry's own time to live, kept so a read can count`
        + ` it again, and the deadline it leads to.` },
    ] }),
    flow(`The rule that was already ready for a removal.`),
    fileBench({ stage: S, file: 'strategies/LruPolicy.java', run: COMPILED, notes: [
      { lines: '56-60', text: `The whole cost of the hook to LRU.` },
    ] }),
    flow(`LFU, whole. Its eviction now goes through the same method as a removal.`),
    fileBench({ stage: S, file: 'strategies/LfuPolicy.java', run: COMPILED, notes: [
      { lines: '37-47', text: `The check for a lowest bucket that is gone, then the`
        + ` victim, forgotten by ${k('remove')}.` },
      { lines: '49-60', text: `The hook. The count leaves with the key.` },
    ] }),
    flow(`Now the cache. The marked lines are what this stage cost it. Say the cost of`
      + ` each public method before you type it.`),
    fileBench({ stage: S, file: 'services/Cache.java', run: COMPILED, notes: [
      { lines: '25-28', text: `Four fields: the clock, the time to live for a put that`
        + ` names none, the policy that moves deadlines, and the heap.` },
      { lines: '35-38', text: `The neutral default. A cache made the old way has a`
        + ` clock that stands still and no time to live.` },
      { lines: '40-50', text: `Everything is checked before anything is kept.` },
      { lines: '56-68', text: `The deadline first. An expired entry goes through`
        + ` ${k('drop')} and the rule hears no read. A hit asks the expiry policy for`
        + ` the deadline it should have now.` },
      { lines: '79-98', text: `Refuse, then sweep, then the put of the last page.`
        + ` The last two lines give the entry its time to live and its deadline,`
        + ` whether it is new or replaced.` },
      { lines: '105-119', text: `${k('O(maxWork log n)')}. A stale pair costs one unit`
        + ` of work and removes nothing.` },
      { lines: '121-124', text: `Still ${k('O(1)')}, and the comment says what it may`
        + ` count.` },
      { lines: '131-139', text: `One new line: the sweep, after the refusal.` },
      { lines: '141-145', text: `The two lines that must go together.` },
      { lines: '147-152', text: `A deadline that did not change adds no pair. A`
        + ` deadline of never adds none either.` },
      { lines: '168-195', text: `Three more keys for the checks: the clock's reading,`
        + ` the deadlines held, and the pairs in the heap.` },
    ] }),
    flow(`The entry file gains three requirements and six ledger lines. Its demo is`
      + ` not touched.`),
    fileBench({ stage: S, file: 'Main.java', run: COMPILED, notes: [
      { lines: '20-28', text: `The three new requirements, each marked with its stage.` },
      { lines: '30-31', text: `"Entries that expire" has left the out-of-scope line.` },
      { lines: '36-40', text: `The ledger says which stage added what, also inside a`
        + ` line that was already there.` },
      { lines: '47-49', text: `The second seam and its two classes.` },
    ] }),
    p(`Run both earlier entry files on this stage and compare them with the recordings`
      + ` kept from the last one.`),
    run({ stage: S, file: R('main-same.txt'), by: RUNALL }),
    p(`${n('0', S, R('main-same.txt'))} lines differ, in either. Neither file hands the`
      + ` cache a clock or a time to live, so for them nothing ever expires. And`
      + ` ${k('RulesMain')} ran on a FIFO that is now a set and a CLOCK that is now a`
      + ` linked ring, and printed the same evictions.`),
    flow(`Expiry gets its own entry file. It checks the three new requirements and`
      + ` nothing else.`),
    fileBench({ stage: S, file: 'ExpiryMain.java', run: COMPILED, notes: [
      { lines: '17-18', text: `Time is a number this file owns. The cache is handed a`
        + ` clock that reads it.` },
      { lines: '35-39', text: `Every cache here starts with the clock at zero.` },
      { lines: '51-69', text: `${k('R8')}: a time to live for the cache, one for a`
        + ` single put, zero for never, a negative one refused.` },
      { lines: '72-90', text: `${k('R9')}: the same reads under both policies.` },
      { lines: '93-105', text: `${k('R10')}: no use counted for a dead entry, and the`
        + ` dead leave before the live.` },
      { lines: '107-116', text: `${k('R10')}: what ${k('size()')} counts, and the`
        + ` sweep in two calls.` },
      { lines: '118-125', text: `${k('R10')}: the stale pair removes nothing.` },
      { lines: '127-136', text: `${k('R10')}: the LFU count starts again.` },
    ] }),
    p(`This is what it prints. Each indented line is one requirement, checked.`),
    run({ stage: S, file: R('expiry-main.txt'), by: 'ExpiryMain.java' }),
    pointedAt(S, [
      { file: 'RulesMain.java', why: 'the entry file of the last stage: not touched, '
        + 'and it prints the same' },
      { file: 'strategies/Policies.java', why: 'a rule by its name: not touched' },
    ]),
    defend({
      lead: ' Every choice on this page, in your own words. For each one, say what'
        + ' breaks without it.',
      items: [
        'The clock is handed to the cache.',
        'An entry is expired AT its deadline, not one tick after.',
        'The deadline is checked before the rule is told of a read.',
        'The rule has a remove hook, and evict() is not reused for it.',
        'FIFO became a linked hash set and CLOCK a linked ring.',
        'A pair in the heap is compared with its entry before it is believed.',
        'A put sweeps before it evicts; sweep counts work, not entries.',
        'size() may count an expired entry.',
        'A change of rule sweeps first.',
      ],
    }),
  ],
};

// ---------------------------------------------------------------- 9. the sheet and the oracle

const secOracle = {
  id: 'oracle', kind: 'ground', covers: ['K03', 'F02'],
  question: 'How do you test a cache when time is one of its inputs?',
  short: 'The sheet and the oracle, grown',
  nofig: 'a sheet of four lines and a program that checks them: the runs are the picture',
  parts: [
    p(`The sheet gains two lines. ${k('I3')}: every held entry that has a deadline has`
      + ` a pair in the heap with that key and that deadline. If it did not, no sweep`
      + ` would ever find the entry. ${k('I4')}: no expired entry is ever returned.`),
    fileBench({ stage: S, file: 'lab/oracle/Invariants.java', notes: [
      { lines: '15-17', text: `The two new lines.` },
      { lines: '40-53', text: `${k('I3')}, read from what ${k('audit()')} hands over.`
        + ` A cache with no deadlines has nothing to check.` },
      { lines: '56-71', text: `${k('I4')} is about one call, so it is asked around`
        + ` each get: what was the deadline just before, and what came back?` },
    ] }),
    p(`The oracle gains two operations. "Tick the clock" moves time forward and checks`
      + ` that nothing in the cache changed because of that alone. "Sweep" is called`
      + ` with a small limit or with none. Its slow model has no heap: it looks at`
      + ` every key every time, which is easy to believe. For a bounded sweep the model`
      + ` cannot know which expired keys the heap reaches first, so it checks what it`
      + ` can: every key that left had expired, and the count returned is true.`),
    run({ stage: S, file: 'lab/entries/oracle.txt', by: 'lab/oracle/RandomOps.java',
      from: 14, to: 21 }),
    p(`Seven new edges, then the seeds. Each seed now mixes gets, puts, puts with their`
      + ` own time to live, ticks and sweeps, under every rule and across changes of`
      + ` rule; odd seeds count the time from the last use.`
      + ` ${n('20', S, 'lab/entries/oracle.txt')} edges,`
      + ` ${n('40', S, 'lab/entries/oracle.txt')} seeds and`
      + ` ${n('160579', S, 'lab/entries/oracle.txt')} operations, the sheet and the`
      + ` model checked after each one.`),
    p(`To see it at work, the same oracle is run on the version whose sweep believes`
      + ` every pair. Its verdict is a failure, and it is meant to be.`),
    run({ stage: S, file: R('oracle-on-wrong.txt'), by: 'lab/oracle/RandomOps.java',
      from: 14, to: 18 }),
    pointedAt(S, [
      { file: 'lab/oracle/RandomOps.java', why: 'the oracle: the edges, the seeds and '
        + 'the slow model with its clock' },
      { file: 'lab/u03/run-all.sh', why: 'runs every program on this page and names '
        + 'the file each one writes' },
      { file: 'lab/u03/steps/s4/services/Cache.java', why: 'the cache of step 4, whole: '
        + 'lazy expiry and the hook, before the heap' },
      { file: 'lab/u03/steps/s4/strategies/LfuPolicy.java', why: 'the first-try remove '
        + 'in LFU, whole' },
      { file: 'lab/u03/drivers/Trace.java', why: 'records the frames of the stepper' },
      { file: 'lab/u03/before/', why: 'stage two\'s product and its recordings: where '
        + 'the rebuild below starts' },
      { file: 'lab/u03/drill/grade.sh', why: 'the grader of the rebuild' },
      { file: 'lab/u03/drill/absorb.sh', why: 'the grader of the ten-minute rep' },
      { file: 'lab/u03/drill/AverageCheck.java', why: 'what the second grader runs' },
    ]),
  ],
};

// ---------------------------------------------------------------- 10. the reps

const secRep = {
  id: 'rep', kind: 'practice', covers: ['K03'],
  question: 'Can you add expiry to the cache again, and then absorb a new request?',
  short: 'Two reps, on the clock',
  nofig: 'two timed reps: the page should be closed while you do them',
  parts: [
    ladder([
      { name: 'Done above', text: ' You read expiry grown in seven steps.' },
      { name: 'First', text: ' The same build, from stage two\'s files.' },
      { name: 'Then', text: ' A request this page did not build, in ten minutes.' },
    ]),
    p(`Fill in the sweep first. It is the method on this page that is easiest to get`
      + ` wrong.`),
    completion({ stage: S, file: 'services/Cache.java', from: 105, to: 119,
      blank: [109, 110, 112, 115],
      hint: 'Type each line as it is in the file.' }),
    p(`For the first rep, copy the folder ${k('lab/u03/before')} somewhere. It is the`
      + ` cache of stage two. Close this page.`),
    cold({
      stage: S,
      minutes: 30,
      grader: 'lab/u03/drill/grade.sh',
      prompt: `Add expiry to stage two's cache: a time to live per cache and per put,`
        + ` an injected clock, lazy expiry on a read, the remove hook in all four`
        + ` rules, a heap swept on every write, expire after access, and`
        + ` sweep(maxWork). Run the grader from the stage folder and give it the path`
        + ` of yours.`,
      print: [
        'Start from a copy of lab/u03/before (stage two: models, services, strategies).',
        'models/Entry: a time to live and a deadline. No deadline is Long.MAX_VALUE.',
        'strategies/EvictionPolicy: add remove(key). Write it in LRU, FIFO, LFU and '
          + 'CLOCK, each in constant time.',
        'strategies/ExpiryPolicy: afterWrite(now, ttl) and afterRead(now, ttl, '
          + 'deadline). Two classes: AfterWrite, AfterAccess.',
        'services/Cache: Cache(capacity, rule, LongSupplier clock, long ttl, '
          + 'ExpiryPolicy). The two older constructors still work and nothing expires '
          + 'under them.',
        'get: an expired entry is a miss, leaves, and the rule hears no read.',
        'put(key, value) uses the cache\'s time to live; put(key, value, ttl) names '
          + 'its own; 0 is never; negative is refused.',
        'A put clears every expired entry before it evicts. A key put again must not '
          + 'be removed by its old deadline.',
        'sweep(maxWork) takes at most maxWork pairs off the heap and returns how many '
          + 'entries left. setPolicy sweeps first.',
        'audit() gains "now", "deadlines" (a sorted map, key to deadline) and "heap" '
          + '(a list of "deadline:key" strings). The header of the grader says more.',
        'Grade: bash lab/u03/drill/grade.sh <your folder>',
      ],
    }),
    p(`A pass looks like this.`),
    run({ stage: S, file: R('grader-on-reference.txt'), by: 'lab/u03/drill/grade.sh',
      from: 14, to: 21 }),
    p(`The second rep starts from the finished stage. Copy ${k('models/')},`
      + ` ${k('services/')} and ${k('strategies/')} somewhere and add to the copy.`),
    cold({
      stage: S,
      minutes: 10,
      grader: 'lab/u03/drill/absorb.sh',
      prompt: `"The values are numbers. Give me getAverage(): the average of what is in`
        + ` the cache." Decide what "in the cache" means for an entry that has expired`
        + ` and has not been cleared, then build it.`,
      print: [
        'Start from a copy of this stage\'s models/, services/ and strategies/.',
        'Add to services/Cache: public double getAverage().',
        'It is the mean of the values of the LIVE entries. With none, it is 0.',
        'An entry past its deadline is not live, whether or not anything cleared it.',
        'The values are numbers: ((Number) value).doubleValue() reads one.',
        'Say its cost out loud before you type it.',
        'Grade: bash lab/u03/drill/absorb.sh <your folder>',
      ],
    }),
    run({ stage: S, file: R('absorb-on-reference.txt'), by: 'lab/u03/drill/absorb.sh' }),
    p(`One answer is in ${k('lab/u03/drill/answer/')}. It loops over the map and skips`
      + ` the expired: ${k('O(n)')}, and it changes nothing. Open it after your own`
      + ` attempt. If ten minutes was easy, do it again in ${k('O(1)')}: keep a running`
      + ` sum and a count, and think about what an expired entry nobody has cleared`
      + ` does to them. Nothing grades that one but you.`),
    p(`The next thing asked of this cache is the usual one: make it safe to use from`
      + ` more than one thread. The sweep will get a thread of its own there, and it`
      + ` will meet a writer on the same key.`),
  ],
};

// ---------------------------------------------------------------- 11. what it is called

const secNames = {
  id: 'names', kind: 'ground', covers: ['K03'],
  question: 'Which patterns and principles are in this stage, when they ask?',
  short: 'Patterns and principles here',
  nofig: 'a table of six names: each points at code already shown above',
  parts: [
    p(`Give the name, point at the file, and say what it bought in this stage. Name`
      + ` only what the code has.`),
    table(['name', 'where in the code', 'the line to say', 'where it would be wrong'], [
      ['dependency injection (and dependency inversion)',
        `the ${k('LongSupplier clock')} in the constructor of ${k('Cache')}`,
        'The cache is handed its clock. In a test the clock is a number I move, so '
        + 'expiry is tested without sleeping and every run prints the same.',
        'Injecting what no test or caller ever needs to replace.'],
      ['Strategy, a second time', `${k('strategies/ExpiryPolicy')} with`
        + ` ${k('AfterWrite')} and ${k('AfterAccess')}`,
        'Which events move a deadline is a strategy. The cache asks it after a write '
        + 'and after a read, and does not know which one it holds.',
        'Two variants that differ in one line and no third in sight: a flag is '
        + 'simpler. This one is close to that line.'],
      ['Liskov substitution', `every rule behind ${k('EvictionPolicy')}; the first-try`
        + ` CLOCK in ${k('lab/u03/steps/s4')}`,
        'Any rule must be usable wherever the interface is expected. A CLOCK that '
        + 'compiled but returned an empty slot as its victim broke the cache.',
        'When there is one implementation: nothing is being substituted.'],
      ['open/closed, at its limit', `${k('remove')} on the seam: five files changed`,
        'A new rule is still a new file. A new kind of event is not: it edits the '
        + 'interface and every rule. I add a hook only when a stage needs it.',
        'Claiming the cache is closed to every change.'],
      ['lazy deletion (a technique, not a classic pattern)',
        `the stale check in ${k('Cache.sweep')}`,
        'A heap cannot give up a middle item cheaply, so an outdated pair stays and '
        + 'is recognised when it reaches the top.',
        'When stale items build up faster than they surface, as with a deadline moved '
        + 'on every read.'],
      ['single responsibility', `${k('models/ExpiryHeap')} orders deadlines;`
        + ` ${k('ExpiryPolicy')} computes them; ${k('Cache.drop')} is the one place an`
        + ` unchosen exit happens`,
        'When an entry is due, what its deadline is, and how it leaves are three '
        + 'reasons to change, in three places.',
        'Splitting below the reasons to change: a class for one comparison.'],
    ]),
    p(`One that is NOT here yet: a thread or a timer that sweeps by itself. Nothing`
      + ` in this stage runs unless a caller calls it. Leaving out what no requirement`
      + ` asks for has a name too, ${t('YAGNI')}: you are not going to need it, until a`
      + ` requirement says you do.`),
  ],
};

module.exports = {
  lede: 'You give each entry a deadline and hand the cache a clock you can move. Then '
    + 'you follow the first key that leaves without the rule choosing it: through a new '
    + 'hook on the seam, and through what that hook costs each of the four rules. A '
    + 'heap finds the expired entries nobody reads, and you see why its pairs cannot '
    + 'always be believed.',
  repMinutes: 40,
  sections: [secDeadline, secLazy, secRemove, secCost, secHeap, secAccess, secAgainst,
    secFiles, secOracle, secRep, secNames],
  card: {
    one: 'An entry has a deadline; a read checks it first; a write sweeps the heap.',
    say: 'Each entry has a deadline from an injected clock. A read checks it before '
      + 'the eviction rule hears anything; an expired entry is a miss and leaves '
      + 'through a remove hook on the rule. A min-heap of deadline and key pairs lets '
      + 'every write clear the expired first, and a pair left over from an earlier '
      + 'write is recognised by comparing it with the entry.',
    carries: 'The seam, with one more hook. The clock, the heap and the sweep: the '
      + 'next stage gives the sweep its own thread.',
    reverses: 'A read can now remove an entry, and under expire after access it costs '
      + 'log n. size() may count an entry that has expired.',
  },
};
