'use strict';
// Unit 2 — the rule for who leaves, GROWN out of the working cache: a flag that does
// not scale, the list moved out behind an interface, FIFO as one file, a hook split
// when a rule needs it, LFU, CLOCK, a rule by name, a rule changed on a live cache.
// The finished files come last.
const {
  c3, t, k, n, g, p, ul, table, fileBench, flow, pointedAt, diffBench, run, stepper,
  predict, check, say, defend, decisions, figure, completion, cold, ladder,
} = require('../dsl');

const S = 'stage-02-rules';
const S1 = 'stage-01-core';
const R = f => `lab/u02/runs/${f}`;
const STEP = (s, f) => `lab/u02/steps/${s}/${f}`;
const RUNALL = 'lab/u02/run-all.sh';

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

const figSeam = figure({
  caption: 'The cache keeps the map and the values. The rule keeps the keys in its own '
    + 'order. The cache tells the rule what happened, and asks it for one key when it '
    + 'is full. Nothing else crosses the line between them.',
  svg: `<svg viewBox="0 0 760 250" role="img" aria-label="On the left a box for the
 cache, holding the map from key to entry. On the right a box for the rule, holding
 keys in an order. Three arrows go from the cache to the rule: a key was stored, a key
 was used, give me a key to let go. One arrow comes back: the key that leaves.">
${marker('u2a')}<g fill="currentColor">
${box(20, 40, '', 230, false, 170)}
${words(34, 62, 'services/Cache')}
${code(34, 100, 'map: key to entry')}
${code(34, 126, 'capacity')}
${code(34, 152, 'get, put, size')}
${words(34, 192, 'knows the values')}
${box(510, 40, '', 230, false, 170)}
${words(524, 62, 'a rule (strategies/)')}
${code(524, 100, 'keys, in its order')}
${code(524, 126, 'no values')}
${words(524, 192, 'knows who leaves next')}
${arrow(252, 80, 506, 80, 'u2a')}${words(300, 72, 'a new key was stored')}
${arrow(252, 122, 506, 122, 'u2a')}${words(300, 114, 'a held key was used')}
${arrow(252, 164, 506, 164, 'u2a')}${words(300, 156, 'full: give me one to let go')}
${arrow(506, 200, 252, 200, 'u2a', true)}${words(300, 192, 'the key that leaves')}
</g></svg>`,
});

const figLfu = figure({
  caption: 'One count per key, and one bucket per count. Inside a bucket the keys '
    + 'stand in the order they arrived there, so the first one was used longest ago. '
    + 'The key that leaves is the first key of the lowest bucket.',
  svg: `<svg viewBox="0 0 760 230" role="img" aria-label="Three rows. The row for
 count 1 holds keys B then C. The row for count 2 holds key D. The row for count 4
 holds key A. A marker named lowest points at the row for count 1, and the first key
 in that row, B, is marked as the one that leaves next.">
${marker('u2b')}<g fill="currentColor">
${words(30, 24, 'count')}${words(130, 24, 'the keys that have it, least recently used first')}
${code(40, 75, '1')}${box(130, 50, 'B')}${box(210, 50, 'C')}
${code(40, 135, '2')}${box(130, 110, 'D')}
${code(40, 195, '4')}${box(130, 170, 'A')}
${arrow(420, 70, 290, 70, 'u2b')}${words(430, 74, 'lowest = 1: evict() looks only here')}
${words(130, 104, 'leaves next')}
${words(430, 134, 'a use moves a key down one row, to the back of it')}
${words(430, 194, 'A was used four times: it is the last to go')}
</g></svg>`,
});

const figClock = figure({
  caption: 'The keys do not move. Each slot has one bit. A read sets the bit of its '
    + 'slot. The hand walks only when a key must leave: it clears each set bit it '
    + 'meets and takes the first key whose bit is already clear.',
  svg: `<svg viewBox="0 0 760 230" role="img" aria-label="A row of three slots that
 wraps around: A with bit 1, B with bit 1, C with bit 0. A hand points at slot A. Its
 path is drawn: it clears the bit of A, clears the bit of B, and stops at C, which
 leaves.">
${marker('u2c')}<g fill="currentColor">
${words(30, 24, 'the ring, after put A, B, C; get(B); get(A)')}
${box(120, 50, 'A', 90)}${box(250, 50, 'B', 90)}${box(380, 50, 'C', 90)}
${code(150, 116, 'bit 1')}${code(280, 116, 'bit 1')}${code(410, 116, 'bit 0')}
${arrow(165, 180, 165, 128, 'u2c')}${words(120, 200, 'the hand starts here')}
${arrow(190, 150, 290, 150, 'u2c', true)}${arrow(320, 150, 420, 150, 'u2c', true)}
${words(196, 170, 'clear, pass')}${words(326, 170, 'clear, pass')}
${words(440, 170, 'bit 0: C leaves')}
${arrow(520, 70, 620, 70, 'u2c', true)}${words(630, 74, 'wraps to A')}
</g></svg>`,
});

// ---------------------------------------------------------------- 1. the need

const secNeed = {
  id: 'need', kind: 'ground', covers: ['K02', 'V1.00'],
  question: 'The cache works. Can it take a second rule?',
  short: 'A second rule, by a flag',
  nofig: 'one file with six marked places: the file and its count are the picture',
  parts: [
    p(`The last page ended with one class, ${k('services/Cache')}. It holds the map and`
      + ` the list, and it evicts the least recently used key. Now a second rule is asked`
      + ` for: ${t('FIFO')}, first in first out. The key that was stored first leaves`
      + ` first, and a read saves nobody.`),
    p(`Try the quickest way that could work. FIFO is the same list with one difference:`
      + ` a use does not move the key. So add a flag, and skip the move when it is set.`),
    fileBench({ stage: S, file: STEP('s1', 'services/Cache.java'), notes: [
      { lines: '13', text: `The flag. It is a field of the cache.` },
      { lines: '18-24', text: `The constructor takes it. Every caller now has to pass`
        + ` it.` },
      { lines: '33', text: `A read asks the flag before it moves the key.` },
      { lines: '44', text: `So does a put of a held key.` },
    ] }),
    p(`Run both settings on one script: put A, B and C, read A, put D.`),
    run({ stage: S, file: R('s1.txt'), by: STEP('s1', 'Run.java') }),
    p(`It works. Both rules give the right key. Now count what it took.`),
    run({ stage: S, file: R('s1-cost.txt'), by: RUNALL }),
    p(`The file changed in ${n('6', S, R('s1-cost.txt'))} places, and all of them are`
      + ` inside the class that was working. This rule was the easy one. It needed no`
      + ` data of its own.`),
    predict({ id: 'u02-p-need',
      q: `The next rule asked for counts how often each key is used, and evicts the key`
        + ` with the lowest count. Done the same way, which parts of ${k('Cache')} would`
        + ` you have to edit?`,
      keys: 'all|every|get|put|field|evict',
      a: `All of it. A count has to be stored somewhere, so new fields. ${k('get')} and`
        + ` ${k('put')} have to raise it. The eviction has to find the lowest count, not`
        + ` the cold end of a list. Every method gets a branch for every rule.` }),
    p(`So the trouble is not this flag. It is that each rule lands in the same methods,`
      + ` and those methods are the ones already tested. What the cache needs is a place`
      + ` where a rule plugs in without the cache being opened. Such a place is a`
      + ` ${t('seam')}.`),
  ],
};

// ---------------------------------------------------------------- 2. the extraction

const secSeam = {
  id: 'seam', kind: 'mechanism', covers: ['V1.00', 'K02'],
  question: 'What does the cache need to ask of any rule?',
  short: 'The list moves out',
  parts: [
    p(`Read ${k('Cache')} from stage one and mark every line that is about the order of`
      + ` use. There are four moments. A new key is stored: it is linked at the hot end.`
      + ` A held key is used: it is touched. The cache is full: the coldest is found and`
      + ` unlinked. And the checks ask for the keys in order. Everything else in the`
      + ` class is about the map.`),
    p(`Those four moments become four methods. A list of methods with no code in them`
      + ` is an ${t('interface')}: it says what can be asked, and each class that`
      + ` ${k('implements')} it says how. This one is the seam. A class that answers it`
      + ` is a ${t('policy')}, the rule for who leaves. Each method that lets a rule`
      + ` hear about something is a ${t('hook')}.`),
    figSeam,
    p(`The interface is typed by the key only. A rule never sees a value.`),
    fileBench({ stage: S, file: STEP('s2', 'strategies/EvictionPolicy.java'), notes: [
      { lines: '13', text: `Moment one. The cache calls it after it stores a new key.` },
      { lines: '16', text: `Moment two. One call for a read and for a new value,`
        + ` because the list treated them alike.` },
      { lines: '19', text: `Moment three. The rule picks the key, forgets it, and hands`
        + ` it back so the cache can remove it from the map.` },
      { lines: '22', text: `Moment four, for the checks. The key that would leave next`
        + ` is last, as it was in stage one.` },
    ] }),
    flow(`Next, the first class that answers it. This is not new code. It is the list`
      + ` that was inside ${k('Cache')}, moved.`),
    fileBench({ stage: S, file: STEP('s2', 'strategies/LruPolicy.java'), notes: [
      { lines: '12-20', text: `The node holds a key and two links. It no longer holds a`
        + ` value: values stay in the cache.` },
      { lines: '22-24', text: `The rule is handed a key, not a node. So it needs its own`
        + ` map from key to node. This map is new, and it is the price of the move.` },
      { lines: '31-41', text: `Moments one and two. Each finds or makes the node, then`
        + ` calls the same private method the cache used to call.` },
      { lines: '43-49', text: `Moment three: the coldest node leaves the list and the`
        + ` rule's map, and its key goes back to the cache.` },
      { lines: '51-58', text: `The walk that ${k('audit()')} used to do.` },
      { lines: '60-79', text: `The four private methods of stage one. Compare them`
        + ` below.` },
    ] }),
    p(`Here is what left ${k('Cache')}, beside what arrived in the rule.`),
    diffBench({
      broken: { stage: S1, file: 'services/Cache.java', from: 59, to: 78,
        label: 'stage one: inside the cache' },
      fixed: { stage: S, file: STEP('s2', 'strategies/LruPolicy.java'), from: 60, to: 79,
        label: 'step 2: inside the rule' },
    }),
    p(`Only the four first lines differ, and only in the type they name:`
      + ` ${k('Entry<K, V>')} became ${k('Node<K>')}. The bodies are the same lines.`),
    flow(`Then the cache, with the list gone. Each of the four moments is now one call.`),
    fileBench({ stage: S, file: STEP('s2', 'services/Cache.java'), notes: [
      { lines: '16', text: `The rule, where the two sentinels used to be.` },
      { lines: '19-21', text: `The old constructor stays, and picks LRU. Code written`
        + ` for stage one still compiles and behaves the same.` },
      { lines: '23-29', text: `A second constructor takes any rule. This is the seam`
        + ` seen from outside.` },
      { lines: '36', text: `Was ${k('touch(e)')}.` },
      { lines: '47', text: `Was ${k('touch(e)')}.` },
      { lines: '50-52', text: `Was three lines: find the coldest, unlink it, remove it`
        + ` from the map. The rule does the first two and returns the key.` },
      { lines: '53-54', text: `Was ${k('linkHot(e)')}.` },
      { lines: '62-68', text: `The keys come from the rule. The values are looked up in`
        + ` the map, in the same order.` },
    ] }),
    flow(`Last, the entry. Its two links went with the list.`),
    fileBench({ stage: S, file: STEP('s2', 'models/Entry.java'), notes: [
      { lines: '5-6', text: `A key and a value. The place in the order belongs to the`
        + ` rule now.` },
    ] }),
    predict({ id: 'u02-p-seam1',
      q: `Stage one's ${k('Main.java')} and stage one's oracle are compiled against`
        + ` these four files, without editing either. How many of their output lines`
        + ` change?`,
      keys: '0|none|zero|no',
      a: `None. The same list code runs, in the same order, from a different file.` }),
    run({ stage: S, file: R('s2-same.txt'), by: RUNALL }),
    p(`${n('0', S, R('s2-same.txt'))} lines differ, in the demo and in the oracle. That`
      + ` is what a move means: the behaviour is the same and only the address changed.`
      + ` It was not free, though.`),
    run({ stage: S, file: R('s2-moved.txt'), by: RUNALL }),
    table(['', 'before', 'after'], [
      ['files', g('2'), g('4')],
      ['lines', n('109', S, R('s2-moved.txt')), n('191', S, R('s2-moved.txt'))],
      ['map lookups in a hit', 'one', 'two: the cache finds the entry, the rule finds'
        + ' the node'],
    ]),
    p(`More lines, two more files, and a second lookup on every use. The lookup count`
      + ` is read off the code, not timed. What that buys is in the next section.`),
    predict({ id: 'u02-p-seam2',
      q: `Why does ${k('evict()')} return the key? The rule could just drop it.`,
      keys: 'map|remove|cache',
      a: `The cache has to remove the same key from its map. If the rule dropped it`
        + ` silently, the map would keep an entry the rule no longer knows.` }),
    check({
      q: `The rule could have been handed the entry, links and all, as in stage one.`
        + ` Then there would be no second map. Why hand it only the key?`,
      a: `Because the next rules do not want two links. One wants a count, one wants a`
        + ` bit. If the entry carried each rule's fields, every new rule would edit`
        + ` ${k('Entry')}, and the flag problem would be back in another file. With keys`
        + ` only, a rule owns all of its own data. The second lookup is the price.` }),
    predict({ id: 'u02-p-seam3',
      q: `A put replaces the value of a held key. Which of the four methods does the`
        + ` cache call, and does the map change size?`,
      keys: 'onUse|use|no',
      a: `${k('onUse')}, and nothing else. The key was already in both, so the map`
        + ` and the rule keep the same keys.` }),
    p(c3('u05', 'seam', 'The same seam, met a second way, with more on what crosses it.')),
    // T9-NAMES: named after the extraction that earned them.
    p(`What you just built has a name. A family of rules that can stand in for one`
      + ` another, each in its own class behind one interface, and an owner that holds`
      + ` one of them and calls it without knowing which: that is the`
      + ` ${t('Strategy pattern')}. The interface is ${k('EvictionPolicy')}, the first`
      + ` strategy is ${k('LruPolicy')}, and the owner is ${k('Cache')}. What it bought`
      + ` is the run above: the old demo and the old tests, not edited, against the new`
      + ` shape. Where it would be wrong: with one rule and no second in sight, which`
      + ` is why stage one did not have it; and when the variants differ only by a`
      + ` number, where a parameter does the job and a class per value is noise.`),
    p(`The move also turned a dependency around. In stage one ${k('Cache')} knew every`
      + ` detail of the list. Now its field is typed as the interface, and the list is`
      + ` a detail inside ${k('LruPolicy')}, which also depends on that interface. The`
      + ` code that makes the decisions depends on an abstraction, and so does the`
      + ` detail. That is ${t('dependency inversion')}. Its limit here, said plainly:`
      + ` the one-argument constructor still names ${k('LruPolicy')}, as the default.`
      + ` That is the single concrete rule ${k('Cache')} knows.`),
    say(`I moved the list out of the cache behind an interface with four methods:`
      + ` stored, used, evict, and the keys in order. The cache keeps the map and the`
      + ` values. I ran the old demo and the old tests against it and no line changed.`
      + ` It costs a second lookup per use, and it means a new rule is a new file.`,
      { from: 'measured', stage: S, run: R('s2-same.txt') }),
  ],
};

// ---------------------------------------------------------------- 3. FIFO, one file

const secFifo = {
  id: 'fifo', kind: 'mechanism', covers: ['V1.03', 'K02'],
  question: 'What does a second rule cost now?',
  short: 'FIFO, as one file',
  nofig: 'a queue with keys going in at one end and out at the other: the file is nine'
    + ' lines of behaviour and the run shows both ends',
  parts: [
    p(`The same rule as the flag gave, written against the seam. FIFO needs a`
      + ` ${t('queue')}: keys go in at the back and leave from the front.`
      + ` ${k('ArrayDeque')} is Java's array-backed queue.`),
    fileBench({ stage: S, file: STEP('s3', 'strategies/FifoPolicy.java'), notes: [
      { lines: '10', text: `The whole state of the rule.` },
      { lines: '12-15', text: `A new key joins at the back.` },
      { lines: '17-19', text: `A use is heard and ignored. That empty body is the rule.` },
      { lines: '21-24', text: `The front key leaves.` },
      { lines: '26-31', text: `The queue is oldest first. The checks want the key that`
        + ` leaves next to be last, so it is reversed.` },
    ] }),
    predict({ id: 'u02-p-fifo',
      q: `To run this rule, which files from the step before have to be edited?`,
      keys: 'none|no|0|zero',
      a: `None. The cache takes the rule through its second constructor.` }),
    predict({ id: 'u02-p-fifo2',
      q: `Capacity ${g('3')}, FIFO. Put A, B, C, read A, put D. Which key leaves?`,
      keys: 'A',
      a: `A. It was stored first. The read reached ${k('onUse')}, which does nothing.` }),
    run({ stage: S, file: R('s3.txt'), by: STEP('s3', 'Run.java') }),
    predict({ id: 'u02-p-fifo3',
      q: `The cache holds four keys, stored in the order A, B, C, D. What does`
        + ` ${k('keys()')} return?`,
      keys: 'D, C, B, A|D C B A|DCBA|reverse',
      a: `D, C, B, A. The key that leaves next, A, is last.` }),
    p(`The same two answers as the flag gave. The runner compiles the four files of the`
      + ` step before exactly as they stand, plus this one. ${k('Cache.java')} was not`
      + ` opened.`),
    p(`Count what this rule touched. Files added: one. Files of the step before that`
      + ` were edited: none. The flag version of the same rule, at the top of this`
      + ` page, changed ${k('Cache.java')} in ${n(6, S, R('s1-cost.txt'))} places. A`
      + ` class you can extend with new behaviour without editing it is open for`
      + ` extension and closed for modification: the ${t('open/closed principle')}.`
      + ` Where it would be wrong to claim it: it holds only along the axis the seam`
      + ` was cut for. A new kind of rule is a new file. A new kind of EVENT, such as`
      + ` a key removed by hand, will open ${k('Cache')} and the interface again.`),
    check({
      q: `FIFO never removes a key from the middle of its queue. Which call, not in`
        + ` this cache yet, would force it to?`,
      a: `Removing a key by hand, or an entry that expires. Then a key leaves that the`
        + ` rule did not choose, from anywhere in the queue, and ${k('ArrayDeque')}`
        + ` would have to search for it. The cache has no such call yet, so the rule`
        + ` has no method for it yet.` }),
    say(`With the seam in place a new rule is one new file, and the cache is not`
      + ` touched. FIFO is a queue that ignores every use.`,
      { from: 'measured', stage: S, run: R('s3.txt') }),
  ],
};

// ---------------------------------------------------------------- 4. the hook that splits

const secSplit = {
  id: 'split', kind: 'mechanism', covers: ['V1.00', 'K02'],
  question: 'When is one hook for "used" not enough?',
  short: 'A read and a write, told apart',
  nofig: 'three calls and what the rule hears for each: the two runs, read one above the'
    + ' other, are the picture',
  parts: [
    p(`The seam has one method for a use, because the list never cared whether the use`
      + ` was a read or a new value. Here is a rule that does care: the key`
      + ` <i>written</i> longest ago leaves, and a read does not count. Two scripts`
      + ` pin it down. Neither rule so far gets both right.`),
    predict({ id: 'u02-p-split1',
      q: `Capacity ${g('3')}. Put A, B, C, then put A again with a new value, then put D.`
        + ` Which key leaves under LRU, and which under FIFO?`,
      keys: 'B|A',
      a: `B under LRU: the second put of A was a use. A under FIFO: it was stored first`
        + ` and nothing else matters to it.` }),
    run({ stage: S, file: R('s4-before.txt'), by: STEP('s4', 'Before.java') }),
    p(`The last three lines are the reason. A read of A and a write of A reach the rule`
      + ` as the same call. No class written against this seam can tell them apart, so`
      + ` no class can be the rule that was asked for. The seam itself has to change:`
      + ` one method becomes two.`),
    diffBench({
      broken: { stage: S, file: STEP('s2', 'strategies/EvictionPolicy.java'),
        from: 10, to: 23, label: 'step 2: one hook for a use' },
      fixed: { stage: S, file: 'strategies/EvictionPolicy.java', from: 10, to: 26,
        label: 'now: a read and a write' },
    }),
    p(`Changing a hook is not free: every class that implements the`
      + ` interface has to follow, and so does the caller.`),
    predict({ id: 'u02-p-split2',
      q: `One method of the interface becomes two. Which files have to change?`,
      keys: 'all|every|cache|lru|fifo|rule',
      a: `The interface, every rule that implements it, and the cache that calls`
        + ` it. A class that leaves out a method of its interface does not compile.` }),
    run({ stage: S, file: R('s4-cost.txt'), by: RUNALL }),
    p(`Two rules and the cache, a few lines each. With ten rules it would be ten files.`
      + ` That is why a hook is added when a rule needs it, and not before: each one is`
      + ` a line in every rule from then on. Now the rule that was asked for is short.`),
    fileBench({ stage: S, file: STEP('s4', 'LrmPolicy.java'), notes: [
      { lines: '6-10', text: `LRU that does not hear a read. ${k('extends')} takes`
        + ` everything from ${k('LruPolicy')}, and ${k('@Override')} replaces one`
        + ` method. A write still moves the key, because ${k('onWrite')} is untouched.` },
    ] }),
    p(`The same two scripts, and the same list of what the rule is told.`),
    predict({ id: 'u02-p-split3',
      q: `Under this rule: put A, B, C, read A, put D. Which key leaves?`,
      keys: 'A',
      a: `A. It was written first, and the read did not reach the list.` }),
    run({ stage: S, file: R('s4-after.txt'), by: STEP('s4', 'After.java') }),
    p(`A then B, as wanted. LRU and FIFO answer as before. This rule stays in the lab:`
      + ` it was the reason for the change, not a rule the stage ships.`,
      c3('u06', 'family', 'It has a name and a family of small rules like it.')),
    check({
      q: `Should the seam also tell a rule when a key is removed by hand?`,
      a: `Not yet. Nothing in this cache removes a key except the rule's own`
        + ` ${k('evict()')}. The first exit a rule did not choose arrives with entries`
        + ` that expire, and the hook arrives with it.` }),
    say(`A rule can only react to what the seam tells it. With one hook for any use, a`
      + ` rule that orders by last write could not be written, so I split it into read`
      + ` and write. That touched every rule, which is why I add a hook only when a`
      + ` rule needs it.`,
      { from: 'measured', stage: S, run: R('s4-before.txt') }),
  ],
};

// ---------------------------------------------------------------- 5. LFU

const secLfu = {
  id: 'lfu', kind: 'mechanism', covers: ['V1.02', 'K02'],
  question: 'What does least-recently-used get wrong?',
  short: 'LFU: count the uses',
  parts: [
    p(`LRU only knows when a key was last used. It does not know how often.`),
    predict({ id: 'u02-p-lfu1',
      q: `Capacity ${g('3')}, LRU. Put A and read it three times. Then put B, C and D,`
        + ` which nobody reads. Which key leaves when D arrives?`,
      keys: 'A',
      a: `A, the only key anyone has read. Two newer keys arrived after its last read,`
        + ` so it is the coldest.` }),
    run({ stage: S, file: R('s5.txt'), by: STEP('s5', 'Run.java'), from: 1, to: 3 }),
    p(`A burst of new keys pushes out the one key in real use. The rule that fixes this`
      + ` is ${t('LFU')}, least frequently used: count every use, and evict the key with`
      + ` the lowest count. When several keys share the lowest count, the one used`
      + ` longest ago leaves. That second choice is a ${t('tie-break')}.`),
    p(`It must still be ${k('O(1)')}, so no search for the lowest count. Keep a bucket per`
      + ` count, and remember which count is the lowest.`),
    figLfu,
    p(`A bucket has to do three things fast: add at the back, take from the front, and`
      + ` remove a given key from anywhere. ${t('LinkedHashSet')} does all three. It is a`
      + ` hash set that also remembers the order keys were added.`),
    fileBench({ stage: S, file: 'strategies/LfuPolicy.java', run: 'lab/entries/compile.txt',
      notes: [
        { lines: '15-18', text: `The count of each key, the bucket of each count, and`
          + ` the lowest count in use.` },
        { lines: '20-25', text: `A new key has been used once. So after any insert the`
          + ` lowest count is one.` },
        { lines: '27-35', text: `A read and a write both count as a use.` },
        { lines: '37-47', text: `The first key of the lowest bucket leaves. The comment`
          + ` is honest about a gap: ${k('lowest')} is only repaired by the insert that`
          + ` follows.` },
        { lines: '49-59', text: `For the checks: buckets from the lowest count up, then`
          + ` reversed, so the next to leave is last.` },
        { lines: '61-72', text: `One more use. The key leaves its bucket and joins the`
          + ` back of the next one. If it was the last key of the lowest bucket, the`
          + ` lowest count rises by one.` },
        { lines: '74-76', text: `Finds the bucket, or makes it the first time.` },
      ] }),
    predict({ id: 'u02-p-lfu2',
      q: `LFU, capacity ${g('3')}. Put A, B, C. Read A twice, then B, then C. Put D.`
        + ` Which key leaves?`,
      keys: 'B',
      a: `B. A has the highest count. B and C share the lowest, and B was used before`
        + ` C, so B is first in that bucket.` }),
    predict({ id: 'u02-p-lfu3',
      q: `LFU, capacity ${g('3')}. Put A, B, C and read each once. Put D, then put E.`
        + ` Which key leaves for E?`,
      keys: 'D',
      a: `D, the key that only just arrived. Every older key has a higher count, so the`
        + ` newest key is always the next to go.` }),
    run({ stage: S, file: R('s5.txt'), by: STEP('s5', 'Run.java') }),
    table(['', 'LRU', 'LFU'], [
      ['a burst of keys nobody reads', 'pushes out the key in real use',
        'the burst evicts itself'],
      ['a key that was popular last week', 'ages out on its own',
        'keeps its count and stays, unless counts are aged'],
      ['a key that just arrived', 'is the safest key in the cache',
        'is the next to leave'],
    ]),
    p(`The first row and the last are in the run above. The middle row is not run here.`,
      c3('u08', 'counting', 'The buckets, built slowly.'),
      c3('u08', 'minfreq', 'Why the lowest count can be kept without a search.')),
    check({
      q: `In ${k('bump')}, why is it safe to set ${k('lowest')} to the count plus one,`
        + ` without looking for the next bucket that has keys?`,
      a: `Because the key that just emptied the lowest bucket moves to exactly that`
        + ` count plus one. So that bucket is not empty, and nothing lower exists.` }),
    say(`LFU keeps a count per key and a bucket of keys per count, with the lowest count`
      + ` remembered, so a use and an eviction are both ${k('O(1)')}. Ties leave by least`
      + ` recent use. It protects a popular key from a burst, and its weak spot is that`
      + ` a new key is the first to go.`,
      { from: 'measured', stage: S, run: R('s5.txt') }),
  ],
};

// ---------------------------------------------------------------- 6. CLOCK

const secClock = {
  id: 'clock', kind: 'mechanism', covers: ['V1.04', 'K02'],
  question: 'Can a read cost less than moving a node?',
  short: 'CLOCK: a read only sets a bit',
  parts: [
    p(`Under LRU every read rewrites the list:`
      + ` ${n('6', S1, 'lab/u01/runs/s4.txt')} links, measured on the last page. That is`
      + ` cheap for one thread. It matters later, when several threads read at once and`
      + ` every one of those writes needs the lock. So here is a rule whose read writes`
      + ` one bit and moves nothing. It is called ${t('CLOCK')}.`),
    figClock,
    p(`The keys sit in slots, in a ring. A use sets the bit of the slot. When a key`
      + ` must leave, a hand walks the ring from where it last stopped. A set bit means`
      + ` "used since I last passed": the hand clears it and moves on. The first clear`
      + ` bit it meets is the key that leaves. The new key takes that slot.`),
    fileBench({ stage: S, file: 'strategies/ClockPolicy.java', run: 'lab/entries/compile.txt',
      notes: [
        { lines: '15-19', text: `The ring and its bits, a map from key to slot, the`
          + ` hand, and the one slot an eviction has just emptied.` },
        { lines: '21-33', text: `Before the first eviction a new key gets a new slot at`
          + ` the end. After that it takes the slot that was just emptied. Its bit`
          + ` starts clear.` },
        { lines: '35-43', text: `The whole cost of a use: find the slot, set the bit.` },
        { lines: '45-57', text: `The hand. The loop ends, because it clears every bit`
          + ` it passes: after one full turn the first slot is clear.` },
        { lines: '59-71', text: `For the checks: the order the hand would take the keys`
          + ` in. Clear bits first, from the hand on, then the set ones. Reversed.` },
      ] }),
    predict({ id: 'u02-p-clock0',
      q: `In this file, how many fields does a read write, and does any key move?`,
      keys: 'one|1|no|bit',
      a: `One: the bit of the key's slot. No key moves. Under LRU the same read`
        + ` wrote six links.` }),
    predict({ id: 'u02-p-clock1',
      q: `Capacity ${g('3')}. Put A, B, C. Read B, then read A. Put D, then put E. Under`
        + ` LRU, C leaves and then B. What leaves under CLOCK?`,
      keys: 'C.*A|A',
      a: `C, then A. For D the hand clears the bits of A and B and takes C. For E the`
        + ` hand is back at A, whose bit is now clear. CLOCK remembers that A and B`
        + ` were used. It has forgotten which of them was used last.` }),
    run({ stage: S, file: R('s6.txt'), by: STEP('s6', 'Run.java') }),
    p(`So CLOCK is LRU with less memory of the order: one bit per key where LRU has a`
      + ` full position. Mostly they agree. This script was picked to show one place`
      + ` where they do not.`,
      c3('u13', 'clock', 'The hand, walked slowly.'),
      c3('u09', 'harness', 'How to measure one rule against another on a workload.')),
    predict({ id: 'u02-p-clock2',
      q: `Every key in a full CLOCK cache has just been read. A new key arrives.`
        + ` Which key leaves?`,
      keys: 'hand|first|oldest',
      a: `The key under the hand. The hand clears every bit in one full turn, comes`
        + ` back to where it started, and finds that bit clear.` }),
    check({
      q: `How long can one eviction take under CLOCK, and when?`,
      a: `One full turn of the ring, when every bit is set. So an eviction is O(n) at`
        + ` worst. Each bit cleared was set by an earlier use, so over many operations`
        + ` the work per operation stays constant.` }),
    say(`CLOCK keeps the keys in a ring with one bit each. A use only sets the bit. An`
      + ` eviction moves a hand that clears set bits and takes the first clear one. It`
      + ` approximates LRU, and its read does not rewrite a shared list.`,
      { from: 'measured', stage: S, run: R('s6.txt') }),
  ],
};

// ---------------------------------------------------------------- 7. by name

const secName = {
  id: 'name', kind: 'ground', covers: ['V1.05', 'K02'],
  question: 'How does a caller pick a rule without knowing its class?',
  short: 'A rule by its name',
  nofig: 'the stepper below is the picture: one script, and a button for each rule',
  parts: [
    p(`A rule often arrives as a word: from a settings file, or from the person asking`
      + ` for "an LFU cache". One small class turns the word into a rule. It is also the`
      + ` one place that lists every rule the stage has.`),
    fileBench({ stage: S, file: 'strategies/Policies.java', run: 'lab/entries/compile.txt',
      notes: [
        { lines: '11-13', text: `The names, for anything that wants to try them all.` },
        { lines: '16-25', text: `Each call makes a fresh rule that holds no keys. A`
          + ` name nobody knows is refused, and the message lists the names that`
          + ` exist.` },
      ] }),
    p(`This class has a name too. One place that knows which class a word means, and`
      + ` hands back the interface, is a ${t('factory')}; this small form, a static`
      + ` method, is often called a simple factory or a static factory method. It is`
      + ` not the larger Abstract Factory pattern, and it is worth saying which one you`
      + ` mean. What it bought: a caller needs a name and the interface, never a rule's`
      + ` class. Where it would be wrong: when the caller already holds the class, a`
      + ` plain ${k('new')} is clearer; and when rules must be added without`
      + ` recompiling this file, a registry that rules add themselves to replaces the`
      + ` ${k('switch')}.`),
    p(`It also makes the open/closed count honest. ${k('Cache')} is closed to a new`
      + ` rule. ${k('Policies')} is not: it is the one file a new rule edits.`),
    p(`So the full cost of one more rule is now known: one new file, and one line in`
      + ` each of these two methods. Step the four rules through one script. Pick a rule`
      + ` with the buttons. The boxes are in the order the rule would let the keys go.`),
    stepper({
      id: 'u02-rules',
      caption: 'One script under four rules.',
      tracks: ['lru', 'fifo', 'lfu', 'clock'].map(r => ({
        label: r, stage: S, rec: R(`trace-${r}.json`), by: 'lab/u02/drivers/Trace.java',
      })),
      predicts: {
        6: { about: 'put(D, 4)', q: 'The cache is full. Which key leaves under the rule '
          + 'you picked?', keys: 'C|A',
          a: 'C under lru, lfu and clock: nobody used it. A under fifo: it came first.' },
        7: { about: 'put(E, 5)', q: 'Full again. Which key leaves now?', keys: 'B|D|A',
          a: 'B under lru and under fifo. D under lfu, the newest key. A under clock.' },
      },
    }),
    table(['rule', 'what it keeps', 'a use costs', 'who leaves'], [
      ['lru', 'a list ordered by last use', 'six link writes', 'the key used longest ago'],
      ['fifo', 'a queue', 'nothing', 'the key stored longest ago'],
      ['lfu', 'a count per key, a bucket per count', 'one move between buckets',
        'the lowest count; ties by last use'],
      ['clock', 'a ring and a bit per key', 'one bit', 'the first clear bit the hand meets'],
    ]),
  ],
};

// ---------------------------------------------------------------- 8. the switch

const secSwitch = {
  id: 'switch', kind: 'mechanism', covers: ['V1.05', 'K02'],
  question: 'Can the rule be changed while the cache holds entries?',
  short: 'A rule changed on a live cache',
  nofig: 'the stepper in this section is the picture: the order before and after each'
    + ' change of rule',
  parts: [
    p(`The request: "the cache is running with LFU, switch it to LRU, and lose`
      + ` nothing". The rule is a field of the cache. The first thing anyone tries is to`
      + ` assign a new rule to the field.`),
    predict({ id: 'u02-p-switch1',
      q: `A cache holds A, B and C under one rule. The field is pointed at a fresh rule.`
        + ` How many keys does the map hold now, and how many does the new rule hold?`,
      keys: '3.*0|three.*none|0|none|zero',
      a: `The map still holds three. The fresh rule holds none: nobody told it about`
        + ` them.` }),
    run({ stage: S, file: R('s7-wrong.txt'), by: STEP('s7', 'Run.java') }),
    p(`That is the first line of the sheet, ${k('I1')}, broken: the map and the rule`
      + ` must hold the same keys. And the damage is not only on paper. The next put`
      + ` into the full cache asks the empty rule for a key to evict, and it has none to`
      + ` give.`),
    p(`So a switch has to hand the held keys to the new rule. In what order? The old`
      + ` rule already knows the order it would have let them go: that is what`
      + ` ${k('keys()')} returns. Tell the new rule about each key as if it had just been`
      + ` stored, starting with the one that would have left first.`),
    diffBench({
      broken: { stage: S, file: 'lab/u02/wrong/services/Cache.java', from: 65, to: 68,
        label: 'the field is swapped, nothing more' },
      fixed: { stage: S, file: 'services/Cache.java', from: 66, to: 73,
        label: 'the finished cache' },
    }),
    p(`Four lines, and no new method on the seam. ${k('onInsert')} and ${k('keys()')}`
      + ` were already there. Step through it. The cache starts under LFU.`),
    stepper({
      id: 'u02-switch',
      caption: 'One cache, its rule changed twice.',
      tracks: [{ label: 'lfu, then lru, then lfu', stage: S, rec: R('trace-switch.json'),
        by: 'lab/u02/drivers/Trace.java' }],
      predicts: {
        6: { about: 'setPolicy(lru)', q: 'The rule becomes LRU. What order does it '
          + 'start from, first to last?', keys: 'A, C, B|A C B|ACB|same',
          a: 'A, C, B: the order LFU held. B is still the next to leave.' },
        8: { about: 'put(D, 4)', q: 'B was just read. The cache is full. Which key '
          + 'leaves?', keys: 'C', a: 'C. Under LRU the read moved B to the safe end, '
          + 'and C became the coldest.' },
        11: { about: 'put(E, 5)', q: 'The rule is LFU again, and B was read once '
          + 'since. Which key leaves?', keys: 'A',
          a: 'A. In the first LFU it had the highest count. The switch did not carry '
            + 'counts, so A is a count-1 key again, and the oldest of them.' },
      },
    }),
    decisions({
      title: 'What a switch carries over, and what it does not',
      rows: [
        ['Do the entries stay?', 'Yes, every one',
          `the map row of the stepper never changes at a switch`],
        ['Does the new rule know the old order?', 'Yes: who would have left first '
          + 'still leaves first', `step 7 of the stepper`],
        ['Does it know counts, or bits?', `No. Every key arrives as a new key: a count`
          + ` of one, a clear bit`, `step 12 of the stepper: A leaves`],
        ['A rule that already holds keys', 'Refused, before anything changes',
          `the last check of ${k('RulesMain')}, in the files below`],
        ['What does a switch cost?', 'One pass over the held keys: O(n), and rare',
          `the loop in ${k('setPolicy')}`],
      ],
      where: `These are the choices this code makes. How such a request is taken in the`
        + ` room, as a change of requirement, is part of the round itself: `
        + c3('u10', 'open', 'the round, performed from its opening') + `.`,
    }),
    check({
      q: `Why is a rule that already holds keys refused, and why is the check the`
        + ` first line of ${k('setPolicy')}?`,
      a: `Its keys would not be in the map, so ${k('I1')} would be broken from the`
        + ` first moment. The check comes before the loop so that a refused switch`
        + ` changes nothing: the new rule has not been told a single key yet.` }),
    say(`To change the rule on a live cache I ask the old rule for its keys in leaving`
      + ` order and insert them into the new rule in that order. Every entry stays and`
      + ` the order carries over. Counts and bits do not: they are the old rule's own`
      + ` data. It is one pass over the keys.`,
      { from: 'measured', stage: S, run: R('rules-main.txt') }),
  ],
};

// ---------------------------------------------------------------- 9. the other rules

const secOthers = {
  id: 'others', kind: 'ground', covers: ['V1.06'],
  question: 'What about every other rule there is?',
  short: 'The rest of the rules',
  nofig: 'a table of names and links: each row is one file this stage does not need',
  parts: [
    p(`Each rule below would be one more file in ${k('strategies/')} and one more line`
      + ` in ${k('Policies')}. None changes the cache. They are built and measured`
      + ` elsewhere, one link each.`),
    table(['rule', 'the idea in a line', 'built at'], [
      ['MRU, LIFO, random', 'the newest leaves; or any key leaves',
        c3('u06', 'family', 'the small rules')],
      ['segmented LRU', 'a key must be used twice to reach the protected part',
        c3('u11', 'slru', 'two segments')],
      [k('2Q'), 'a short queue for new keys, and a memory of keys that just left',
        c3('u12', 'twoq', 'two queues')],
      ['LRU-K', 'order by the K-th most recent use, not the last',
        c3('u12', 'lruk', 'the K-th use')],
      ['SIEVE', 'CLOCK whose hand does not move the survivors',
        c3('u13', 'sieve', 'a hit that sets a bit')],
      [k('S3-FIFO'), 'three queues, and a list of keys that just left',
        c3('u14', 's3fifo', 'three queues')],
      ['sampled LRU', 'no order at all: look at a few random keys, evict the oldest',
        c3('u17', 'sample', 'sampling')],
      ['a small approximate counter, and a hybrid', 'LFU counts in a few bits',
        c3('u18', 'counter', 'the counter') + ' ' + c3('u18', 'hybrid', 'the hybrid')],
      ['ARC, LIRS, CLOCK-Pro', 'rules that shift between "used lately" and "used often"',
        c3('u41', '', 'the rules the libraries use')],
      ['which rule is best?', 'it depends on the workload, and it can be measured',
        c3('u09', 'harness', 'the harness') + ' ' + c3('u09', 'ceiling', 'the ceiling')],
    ]),
    p(`One of them, MRU, is your ten-minute rep at the end of this page.`,
      c3('u06', 'lookup', 'A rule looked up by name, at more length.')),
  ],
};

// ---------------------------------------------------------------- 10. the finished files

const secFiles = {
  id: 'files', kind: 'ground', covers: ['K02', 'V1.00', 'V1.05'],
  question: 'What do the finished files look like, in the order you type them?',
  short: 'The finished files',
  nofig: 'the files themselves, with every changed line marked from the recorded diff',
  parts: [
    p(`Ten files. Seven are new and three changed. ${k('LfuPolicy')}, ${k('ClockPolicy')}`
      + ` and ${k('Policies')} are whole in their sections above and are not repeated.`
      + ` The rest follow, leaf first.`),
    fileBench({ stage: S, file: 'models/Entry.java', run: 'lab/entries/compile.txt',
      notes: [
        { lines: '3-6', text: `The two links are gone: they moved into the rule.` },
      ] }),
    flow(`The seam, in its final form: a read and a write are told apart.`),
    fileBench({ stage: S, file: 'strategies/EvictionPolicy.java',
      run: 'lab/entries/compile.txt', notes: [
        { lines: '15-19', text: `The one hook of step 2, split in two.` },
      ] }),
    flow(`The rule that used to be inside the cache.`),
    fileBench({ stage: S, file: 'strategies/LruPolicy.java', run: 'lab/entries/compile.txt',
      notes: [
        { lines: '38-46', text: `Both hooks touch. For LRU a read and a write are the`
          + ` same use.` },
        { lines: '65-84', text: `Stage one's four methods, moved.` },
      ] }),
    flow(`Then the queue, with both of its hooks left empty.`),
    fileBench({ stage: S, file: 'strategies/FifoPolicy.java', run: 'lab/entries/compile.txt',
      notes: [
        { lines: '17-23', text: `Both hooks are empty.` },
      ] }),
    flow(`Now the class that changed most. The marked lines are the whole cost of this`
      + ` stage to the cache. Say the cost of each public method before you type it.`),
    fileBench({ stage: S, file: 'services/Cache.java', run: 'lab/entries/compile.txt',
      notes: [
        { lines: '16', text: `No longer ${k('final')}: the rule can be changed.` },
        { lines: '19-21', text: `The default. A cache made the stage-one way is an LRU`
          + ` cache.` },
        { lines: '23-29', text: `Any rule, as long as it holds no keys yet.` },
        { lines: '32-38', text: `${k('O(1)')}. A hit is told to the rule as a read.` },
        { lines: '41-55', text: `${k('O(1)')}. A replaced value is told as a write. A new key`
          + ` into a full cache first asks the rule for a key and removes that key from`
          + ` the map.` },
        { lines: '61-73', text: `${k('O(n)')}, rare. The check first, then the hand-over, then`
          + ` the swap.` },
        { lines: '75-82', text: `Used by the constructor and by ${k('setPolicy')}.` },
        { lines: '85-99', text: `Still an untyped map, with one more key: the name of`
          + ` the rule's class. The keys come from the rule.` },
      ] }),
    flow(`The entry file gains two requirements and seven ledger lines. Its demo is not`
      + ` touched.`),
    fileBench({ stage: S, file: 'Main.java', run: 'lab/entries/compile.txt', notes: [
      { lines: '15-19', text: `The two new requirements, each marked with the stage`
        + ` that added it.` },
      { lines: '21-22', text: `"Other rules for who leaves" has left the out-of-scope`
        + ` line.` },
      { lines: '24-34', text: `One line per class. A later line says which stage`
        + ` added it.` },
    ] }),
    p(`Run it, and compare what it prints with the recording kept from stage one.`),
    run({ stage: S, file: R('main-same.txt'), by: RUNALL }),
    p(`${n('0', S, R('main-same.txt'))} lines differ from what stage one printed. The`
      + ` core demo does not know the list has moved.`),
    flow(`The rules get their own entry file. It checks the two new requirements and`
      + ` nothing else.`),
    fileBench({ stage: S, file: 'RulesMain.java', run: 'lab/entries/compile.txt', notes: [
      { lines: '33-39', text: `It finds who left by comparing the map's keys before and`
        + ` after. A ${k('get')} would disturb the rule it is watching.` },
      { lines: '41-55', text: `The script of the first stepper, for any rule name.` },
      { lines: '60-71', text: `${k('R6')}: each rule by name, the unknown name, the default.` },
      { lines: '74-95', text: `${k('R7')}: the script of the second stepper, a little longer.` },
      { lines: '97-100', text: `${k('R7')}: a used rule is refused and the size is unchanged.` },
    ] }),
    p(`This is what it prints. Each indented line is one requirement, checked.`),
    run({ stage: S, file: R('rules-main.txt'), by: 'RulesMain.java' }),
    defend({
      lead: ' Every choice on this page, in your own words. For each one, say what'
        + ' breaks without it.',
      items: [
        'The rule is handed keys, not entries.',
        'evict() returns the key it chose.',
        'A cache made with no rule is an LRU cache.',
        'A read and a write are two hooks, and there is no hook for a removal yet.',
        'LFU breaks a tie by least recent use.',
        'A switch re-inserts the keys in the old rule\'s leaving order.',
        'A rule that already holds keys is refused.',
      ],
    }),
  ],
};

// ---------------------------------------------------------------- 11. the sheet and the oracle

const secOracle = {
  id: 'oracle', kind: 'ground', covers: ['K02', 'V1.05'],
  question: 'How do you test four rules and a switch?',
  short: 'The sheet and the oracle, grown',
  nofig: 'a sheet of two lines and a program that checks them: the runs are the picture',
  parts: [
    p(`The sheet has the same two lines. The first one now reads: the map and the`
      + ` <i>rule</i> hold the same keys, each key once. It has to hold under every`
      + ` rule, and in the moment straight after the rule is changed.`),
    fileBench({ stage: S, file: 'lab/oracle/Invariants.java', notes: [
      { lines: '12-13', text: `${k('I1')}, reworded for this stage.` },
      { lines: '26-32', text: `A key twice in the rule, or a key in one of the two and`
        + ` not the other.` },
    ] }),
    p(`The oracle grew in three ways. It takes the rules to test as a parameter. Its`
      + ` slow model is still a plain list of keys, searched on every use, with a few`
      + ` lines per rule: a count for LFU, a set of bits for CLOCK. And changing the`
      + ` rule is now one of its random operations, checked like any other.`),
    run({ stage: S, file: 'lab/entries/oracle.txt', by: 'lab/oracle/RandomOps.java',
      from: 1, to: 13 }),
    p(`Those are the named edges. The first seven are stage one's, on a cache made the`
      + ` stage-one way. After them come eight seeds for each rule, and eight more that`
      + ` switch rule about once in a hundred operations:`
      + ` ${n('40', S, 'lab/entries/oracle.txt')} seeds and`
      + ` ${n('160293', S, 'lab/entries/oracle.txt')} operations, the sheet and the`
      + ` model checked after each one.`),
    p(`To see the sheet at work, the same oracle is run on the version whose switch`
      + ` only swaps the field. Its verdict is a failure, and it is meant to be.`),
    run({ stage: S, file: R('oracle-on-wrong.txt'), by: 'lab/oracle/RandomOps.java',
      from: 8, to: 13 }),
    pointedAt(S, [
      { file: 'lab/oracle/RandomOps.java', why: 'the oracle: the edges, the seeds and '
        + 'the slow model with its lines per rule' },
      { file: 'lab/u02/run-all.sh', why: 'runs every program on this page and names '
        + 'the file each one writes' },
      { file: 'lab/u02/steps/*/Run.java', why: 'the small program that runs each step' },
      { file: 'lab/u02/drivers/Trace.java', why: 'records the frames of both steppers' },
      { file: 'lab/u02/before/', why: 'stage one\'s product and its two recordings: '
        + 'where the rebuild below starts' },
      { file: 'lab/u02/drill/grade.sh', why: 'the grader of the rebuild' },
      { file: 'lab/u02/drill/absorb.sh', why: 'the grader of the ten-minute rep' },
    ]),
    p(c3('u05', 'invariant', 'The first line of the sheet, argued at more length.')),
  ],
};

// ---------------------------------------------------------------- 12. the reps

const secRep = {
  id: 'rep', kind: 'practice', covers: ['K02'],
  question: 'Can you pull the rule out again, and add one nobody showed you?',
  short: 'Two reps, on the clock',
  nofig: 'two timed reps: the page should be closed while you do them',
  parts: [
    ladder([
      { name: 'Done above', text: ' You read the move, three rules and the switch.' },
      { name: 'First', text: ' The move again, from stage one\'s files, with one rule'
        + ' added.' },
      { name: 'Then', text: ' A rule this page did not build, in ten minutes.' },
    ]),
    p(`Fill in the hand first. It is the one loop on this page that is easy to get`
      + ` wrong.`),
    completion({ stage: S, file: 'strategies/ClockPolicy.java', from: 45, to: 57,
      blank: [47, 48, 49, 54, 55],
      hint: 'Type each line as it is in the file.' }),
    p(`For the first rep, copy the folder ${k('lab/u02/before')} somewhere. It is the`
      + ` cache of stage one. Close this page.`),
    cold({
      stage: S,
      minutes: 20,
      grader: 'lab/u02/drill/grade.sh',
      prompt: `Extract the rule from stage one's cache, add FIFO as a second rule, and`
        + ` make the rule changeable on a live cache. Run the grader from the stage`
        + ` folder and give it the path of yours.`,
      print: [
        'Start from a copy of lab/u02/before (stage one: models/Entry, services/Cache).',
        'strategies/EvictionPolicy: onInsert, onRead, onWrite, evict, keys (the next '
          + 'to leave is last).',
        'strategies/LruPolicy: the list code of Cache, moved. Entry loses its links.',
        'services/Cache: Cache(int) still means LRU. Cache(int, EvictionPolicy) takes '
          + 'any rule. audit() reads its keys from the rule.',
        'strategies/FifoPolicy: a queue. A use is ignored.',
        'strategies/Policies: byName("lru"), byName("fifo"), names(). An unknown name '
          + 'is refused.',
        'Cache.setPolicy(rule): every key stays; the new rule gets them in the old '
          + 'leaving order. A rule that already holds keys is refused.',
        'Grade: bash lab/u02/drill/grade.sh <your folder>',
      ],
    }),
    p(`A pass looks like this.`),
    run({ stage: S, file: R('grader-on-reference.txt'), by: 'lab/u02/drill/grade.sh',
      from: 1, to: 11 }),
    p(`The second rep starts from the finished stage. Copy ${k('models/')},`
      + ` ${k('services/')} and ${k('strategies/')} somewhere and add to the copy.`),
    cold({
      stage: S,
      minutes: 10,
      grader: 'lab/u02/drill/absorb.sh',
      prompt: `"Now make it evict the most recently used key." Add the rule under the`
        + ` name mru. Do not edit the cache.`,
      print: [
        'Start from a copy of this stage\'s models/, services/ and strategies/.',
        'Add strategies/MruPolicy: when the cache is full, the key used LAST leaves. '
          + 'A read and a write are both a use.',
        'keys() ends with the key that leaves next.',
        'Add "mru" to Policies: in byName and in names().',
        'services/Cache.java must not change.',
        'Grade: bash lab/u02/drill/absorb.sh <your folder>',
      ],
    }),
    p(`The grader runs the oracle for the four rules of the stage and yours, with`
      + ` switches to it and away from it.`),
    run({ stage: S, file: R('absorb-on-reference.txt'), by: 'lab/u02/drill/absorb.sh',
      from: 11, to: 12 }),
    p(`One answer is in ${k('lab/u02/drill/answer/')}. Open it after your own attempt.`
      + ` If ten minutes was easy, do it again with a harder rule: LFU where a tie`
      + ` leaves by smallest key. Nothing grades that one but you.`),
    p(`The next thing a cache is asked for is entries that expire. That is the first`
      + ` time a key leaves that the rule did not choose, and the seam will need to`
      + ` hear about it.`),
  ],
};

// ---------------------------------------------------------------- 13. what it is called

const secNames = {
  id: 'names', kind: 'ground', covers: ['K02'],
  question: 'Which patterns and principles are in this stage, when they ask?',
  short: 'Patterns and principles here',
  nofig: 'a table of five names: each points at code already shown above',
  parts: [
    p(`"Which patterns did you use, and why" has a short answer now. Give the name,`
      + ` point at the file, and say what it bought in this stage. Name only what the`
      + ` code has.`),
    table(['name', 'where in the code', 'the line to say', 'where it would be wrong'], [
      ['Strategy', `${k('strategies/EvictionPolicy')} and its four rules; ${k('Cache')}`
        + ` holds one in a field`,
        'The eviction rule is a strategy behind an interface. The cache tells it what '
        + 'happened and asks it for a victim, and does not know which rule it holds.',
        'One rule and no second in sight; or variants that differ only by a number.'],
      ['factory (a static factory method)', `${k('Policies.byName')}`,
        'One place turns a name into a rule, so callers depend on the name and the '
        + 'interface, not on a class.',
        'When the caller already has the class; or when rules must be added without '
        + 'recompiling: then a registry.'],
      ['open/closed', `a new rule is one new file; ${k('Cache.java')} is not opened;`
        + ` ${k('Policies')} gains a line in each method`,
        'A new rule is a new class. The cache is closed to it. The factory is the one '
        + 'file that changes.',
        'Claiming it for every change: a new kind of event still edits the interface '
        + 'and the cache.'],
      ['dependency inversion', `the field in ${k('Cache')} is typed`
        + ` ${k('EvictionPolicy')}; each rule implements it`,
        'The cache depends on the interface, and so does each rule. The default '
        + 'constructor is the one place that still names a concrete rule.',
        'An interface for a class with no second implementation and no test double: '
        + 'that is ceremony.'],
      ['single responsibility', `${k('Cache')} stores; a rule chooses who leaves`,
        'Stage one\'s cache did both jobs. Now storing and choosing change for '
        + 'different reasons, in different files.',
        'Splitting further than the reasons to change: a class per method is not '
        + 'cleaner.'],
    ]),
  ],
};

module.exports = {
  lede: 'You take the working cache and pull the rule for who leaves out of it, as a '
    + 'move you can check line by line. Then each new rule is one file: a queue, a '
    + 'counter, a ring with a bit. Last, the rule of a running cache is changed, and '
    + 'you see what the new rule inherits.',
  repMinutes: 30,
  sections: [secNeed, secSeam, secFifo, secSplit, secLfu, secClock, secName, secSwitch,
    secOthers, secFiles, secOracle, secRep, secNames],
  card: {
    one: 'The cache keeps the map; the rule keeps the keys and says who leaves.',
    say: 'The eviction rule sits behind an interface: told of an insert, a read and a '
      + 'write, asked for a victim. LRU is a linked list, FIFO a queue, LFU a count '
      + 'with buckets, CLOCK a ring with a bit. To switch rules on a live cache I '
      + 're-insert the keys into the new rule in the old leaving order.',
    carries: 'The seam and its four rules. Every later stage tells the rule what '
      + 'happened through it, and adds a hook only when a rule needs one.',
    reverses: 'The entry no longer holds its links, and a hit now costs two lookups.',
  },
};
