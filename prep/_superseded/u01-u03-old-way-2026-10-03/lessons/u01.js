'use strict';
// Unit 1 — the core, GROWN: a plain map, a capacity, the order in a list, linked nodes,
// two sentinels, the entry as a class. The finished files come last.
const {
  c3, t, k, n, g, p, ul, table, fileBench, flow, pointedAt, diffBench, run, stepper,
  predict, check, say, defend, decisions, figure, completion, cold, ladder,
} = require('../dsl');

const S = 'stage-01-core';
const R = f => `lab/u01/runs/${f}`;
const STEP = (s, f) => `lab/u01/steps/${s}/${f || 'Cache.java'}`;

// ---------------------------------------------------------------- drawings

const MONO = 'font-family="IBM Plex Mono, monospace" font-size="14"';
const SANS = 'font-family="IBM Plex Sans, sans-serif" font-size="13"';
const box = (x, y, label, w = 64, dashed = false) =>
  `<rect x="${x}" y="${y}" width="${w}" height="40" rx="6" fill="none" `
  + `stroke="currentColor"${dashed ? ' stroke-dasharray="4 4"' : ''}/>`
  + `<text x="${x + w / 2}" y="${y + 25}" text-anchor="middle" ${MONO}>${label}</text>`;
const both = (x, y) =>
  `<text x="${x}" y="${y + 25}" text-anchor="middle" ${MONO}>&#8644;</text>`;
const words = (x, y, text) => `<text x="${x}" y="${y}" ${SANS}>${text}</text>`;
const marker = id => `<defs><marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5" `
  + `markerWidth="7" markerHeight="7" orient="auto-start-reverse">`
  + `<path d="M0,0 L10,5 L0,10 z" fill="currentColor"/></marker></defs>`;
const arrow = (x1, y1, x2, y2, id, dashed) =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="currentColor" `
  + `${dashed ? 'stroke-dasharray="4 4" ' : ''}marker-end="url(#${id})"/>`;

const figList = figure({
  caption: 'Step 3. The map knows each value. The list knows the order. Nothing joins '
    + 'the two, so to move a key the code starts at the front of the list and looks '
    + 'at one key after another until it finds the right one.',
  svg: `<svg viewBox="0 0 760 210" role="img" aria-label="A map from keys to values on
 the left. On the right a list of keys from coldest to hottest. An arrow walks the list
 from the front, key by key, to find the key that was just read.">
${marker('u1a')}<g fill="currentColor">
${words(30, 24, 'the map: key to value')}
${box(30, 40, 'A : 1', 90)}${box(30, 88, 'B : 2', 90)}${box(30, 136, 'C : 3', 90)}
${words(230, 24, 'the list of keys: coldest first, hottest last')}
${box(230, 88, 'A')}${box(310, 88, 'B')}${box(390, 88, 'C')}${box(470, 88, '...')}
${box(550, 88, 'K')}${box(630, 88, '...')}
${arrow(240, 150, 575, 150, 'u1a')}
${words(240, 174, 'the search: one key at a time, from the front, until it finds K')}
${words(230, 78, 'coldest')}${words(640, 78, 'hottest')}
</g></svg>`,
});

const figNodes = figure({
  caption: 'Step 4. The map no longer holds the value. It holds the node, and the node '
    + 'holds the key, the value and a link to each neighbour. One lookup lands on the '
    + 'node. Its two neighbours are one link away, so it can be cut out where it sits.',
  svg: `<svg viewBox="0 0 760 230" role="img" aria-label="A map whose three keys each
 point with a dashed arrow straight at a node. The nodes are joined in a row, each
 linked to the one before and the one after. The row runs from hot, on the left, to
 cold, on the right.">
${marker('u1b')}<g fill="currentColor">
${words(250, 24, 'the list: every node links to both neighbours')}
${words(180, 65, 'hot')}${box(220, 40, 'C : 3', 90)}${both(335, 40)}
${box(360, 40, 'B : 2', 90)}${both(475, 40)}${box(500, 40, 'A : 1', 90)}
${words(604, 65, 'cold')}
${words(30, 150, 'the map: key to node')}
${box(220, 160, 'C')}${box(360, 160, 'B')}${box(500, 160, 'A')}
${arrow(252, 160, 262, 84, 'u1b', true)}${arrow(392, 160, 402, 84, 'u1b', true)}
${arrow(532, 160, 542, 84, 'u1b', true)}
${words(30, 220, 'a dashed arrow is one map lookup: it lands on the node, not on a value')}
</g></svg>`,
});

const figSentinel = figure({
  caption: 'Step 5. Two nodes that hold no key and never leave. Every real node now '
    + 'sits between two others, even when it is the only one. An empty list is the two '
    + 'sentinels linked to each other.',
  svg: `<svg viewBox="0 0 760 200" role="img" aria-label="Top row: a head sentinel, then
 nodes C, B and A, then a tail sentinel, each linked to both neighbours. Bottom row: an
 empty list, which is the head sentinel linked straight to the tail sentinel.">
<g fill="currentColor">
${words(30, 24, 'three entries')}
${box(30, 40, 'head', 80, true)}${both(135, 40)}${box(160, 40, 'C : 3', 90)}
${both(275, 40)}${box(300, 40, 'B : 2', 90)}${both(415, 40)}
${box(440, 40, 'A : 1', 90)}${both(555, 40)}${box(580, 40, 'tail', 80, true)}
${words(160, 100, 'hottest: head.next')}${words(440, 100, 'coldest: tail.prev')}
${words(30, 136, 'no entries')}
${box(30, 150, 'head', 80, true)}${both(135, 150)}${box(160, 150, 'tail', 80, true)}
</g></svg>`,
});

// ---------------------------------------------------------------- 1. a plain map

const secMap = {
  id: 'map', kind: 'ground', covers: ['K01'],
  question: 'What is the smallest thing you could call a cache?',
  short: 'A plain map',
  nofig: 'one map and two methods: the file is the picture',
  parts: [
    p(`A ${t('cache')} is a small store kept in front of something slow. You ask it for`
      + ` a key. If it has the value, that is a ${t('hit')}, and the slow thing is never`
      + ` asked. If it does not, that is a ${t('miss')}.`,
      c3('u01', 'what', 'What a cache is for, at more length.')),
    p(`This page does not show you a finished cache and then explain it. It starts`
      + ` with the smallest thing that runs and adds one piece at a time. Each piece`
      + ` comes after a run that shows why it is needed. The smallest thing is a map`
      + ` with two methods.`),
    fileBench({ stage: S, file: STEP('s1'), notes: [
      { lines: '10-12', text: `A read. The map either has the key or it does not.` },
      { lines: '14-16', text: `A write. Nothing here ever takes a key out.` },
    ] }),
    predict({ id: 'u01-p-map',
      q: `You put ${g('100000')} different keys into this class, one after another. How`
        + ` many keys does it hold at the end?`,
      keys: '100000|100,000|all|every',
      a: `All of them. Nothing in the class removes a key, so its size only goes up.` }),
    run({ stage: S, file: R('s1.txt'), by: STEP('s1', 'Run.java') }),
    p(`It answers reads, and it holds ${n('100000', S, R('s1.txt'))} keys after being`
      + ` given that many. That is a map, not yet a cache. A cache lives in memory, and`
      + ` memory is the one thing it must not use without limit. So the first thing to`
      + ` add is a limit.`),
  ],
};

// ---------------------------------------------------------------- 2. a capacity

const secCapacity = {
  id: 'capacity', kind: 'ground', covers: ['V6.01'],
  question: 'It needs a limit. Who leaves when it is full?',
  short: 'A capacity',
  nofig: 'the run is the picture: one line of it shows the wrong key leaving',
  parts: [
    p(`Give it a ${t('capacity')}: the most entries it may hold. Here the capacity is a`
      + ` count of entries. When the map is full and a new key arrives, one key has to`
      + ` go first. Throwing a key out to make room is called ${t('eviction')}.`),
    p(`Which key? This version has nothing to choose with. So it takes the first key`
      + ` the map hands over.`),
    fileBench({ stage: S, file: STEP('s2'), notes: [
      { lines: '8-13', text: `The limit, given once when the cache is made.` },
      { lines: '19-25', text: `Full, and the key is new: remove a key, then store. The`
        + ` key removed is whichever one the map gives first. A map has no order to`
        + ` ask.` },
    ] }),
    predict({ id: 'u01-p-cap',
      q: `The capacity is ${g('3')}. You put A, B and C, then read A, then put D. Which`
        + ` key would you want to leave? And can this code know that?`,
      keys: 'B|not A|cannot|no',
      a: `You want B to leave: it was put first and never used since. A was just read,`
        + ` so A is the last key you want to lose. This code cannot know any of that.`
        + ` It has no record of use.` }),
    run({ stage: S, file: R('s2.txt'), by: STEP('s2', 'Run.java') }),
    p(`The size stayed at ${n('3 of 3', S, R('s2.txt'))}, so the limit works. But the`
      + ` key that left was A, the one read a moment before. The code kept the limit by`
      + ` throwing out the one key it had just been told is in use.`),
    p(`What is missing is an order of use. With it, the rule is easy to say: when`
      + ` full, the key used longest ago leaves. That rule is called`
      + ` <dfn data-term="LRU">LRU</dfn>, least recently used. The key used last is the`
      + ` hottest. The key used longest ago is the coldest.`),
  ],
};

// ---------------------------------------------------------------- 3. the order, in a list

const secList = {
  id: 'list', kind: 'mechanism', covers: ['V1.01', 'S8'],
  question: 'Where do you keep the order of use?',
  short: 'The order, in a list of keys',
  parts: [
    p(`The simplest place is a list of keys, kept beside the map. The coldest key is at`
      + ` the front and the hottest is at the back. Three things keep it true. A new key`
      + ` goes on the back. A key that is used moves to the back. When the cache is`
      + ` full, the key at the front leaves.`),
    fileBench({ stage: S, file: STEP('s3'), notes: [
      { lines: '12-13', text: `The new field is the list. The counter under it is not`
        + ` part of a cache. It is here so the run can count work.` },
      { lines: '19-23', text: `A hit is now a use, so it moves the key.` },
      { lines: '25-36', text: `A put of a held key is a use too. A put of a new key`
        + ` into a full cache first takes the front key out of the list and out of the`
        + ` map. Both, always.` },
      { lines: '38-47', text: `To move a key, the code must first find it. It only has`
        + ` the key, not its place. So it walks from the front.` },
    ] }),
    predict({ id: 'u01-p-list1',
      q: `Same script: capacity ${g('3')}, put A, B, C, read A, put D. Which key leaves`
        + ` this time, and what is the order afterwards, coldest first?`,
      keys: 'B',
      a: `B leaves. Reading A moved A to the back, so the front was B. Afterwards the`
        + ` order is C, A, D.` }),
    predict({ id: 'u01-p-list2',
      q: `Now the cache holds ${g('100000')} keys and you read one of them. About how`
        + ` many keys does the walk look at before it finds yours?`,
      keys: 'half|50000|50,000|n/2',
      a: `About half of them, on average. The key could be anywhere in the list.` }),
    run({ stage: S, file: R('s3.txt'), by: STEP('s3', 'Run.java') }),
    figList,
    p(`The right key leaves now. But look at the last column.`),
    table(['entries held', 'keys looked at, for one read'], [
      [g('1,000'), n('500', S, R('s3.txt'))],
      [g('10,000'), n('5009', S, R('s3.txt'))],
      [g('100,000'), n('50120', S, R('s3.txt'))],
    ]),
    p(`Ten times the entries is ten times the work. A read costs ${k('O(n)')}. The map`
      + ` lookup is still ${k('O(1)')}, but the move after it is not. Taking the front`
      + ` key out of an ${k('ArrayList')} also shifts every other key, which the count`
      + ` leaves out. A ${k('LinkedList')} would fix that shift. It would not fix the`
      + ` search.`),
    predict({ id: 'u01-p-list3',
      q: `A put of a key that is already held: does this code treat it as a use? Which`
        + ` line says so?`,
      keys: 'yes|27|move',
      a: `Yes. The first branch of ${k('put')} calls ${k('moveToHotEnd')}. Writing a`
        + ` key is using it.` }),
    check({
      q: `Could the map store each key's position in the list, so nothing has to`
        + ` search?`,
      a: `Not in an array list. Every move shifts the keys behind it, so every stored`
        + ` position after that point would be wrong at once. You would have to fix`
        + ` them all, which is the same ${k('O(n)')} again. The place has to be`
        + ` something that does not change when other keys move.` }),
    say(`A list of keys gives me the right order, and every hit has to search it. I`
      + ` measured about half the list per read, so a read is ${k('O(n)')}. I need to`
      + ` reach a key's place in the order without searching for it.`,
      { from: 'measured', stage: S, run: R('s3.txt') }),
  ],
};

// ---------------------------------------------------------------- 4. linked nodes

const secNodes = {
  id: 'nodes', kind: 'mechanism', covers: ['V1.01', 'S8', 'S6'],
  question: 'How do you move a key without searching for it?',
  short: 'The map points at a node',
  parts: [
    p(`The search exists because the map knows the value and not the place. So store`
      + ` the place. Make each item in the list a small object, a ${t('node')}, that`
      + ` holds the key, the value and a link to each of its two neighbours. A list`
      + ` built this way is a ${t('doubly linked list')}. Then make the map point at`
      + ` the node, not at the value.`),
    figNodes,
    p(`Now one map lookup gives you the node itself. The node knows both neighbours. To`
      + ` take it out, point the neighbours at each other. No walk.`),
    p(`This is the step that needs three small methods, so this is where they get`
      + ` their names. ${k('unlink')} takes a node out of the list. ${k('linkHot')}`
      + ` puts a node in at the hot end. A use is the two together, and the pair is`
      + ` written twice, in ${k('get')} and in ${k('put')}, so it gets a name as`
      + ` well: ${k('touch')}.`),
    fileBench({ stage: S, file: STEP('s4'), notes: [
      { lines: '8-18', text: `The node. It carries its own key. The eviction below`
        + ` is why.` },
      { lines: '21-23', text: `The map now maps a key to a node. Two fields mark the`
        + ` ends of the list. Both are null while the list is empty.` },
      { lines: '30-35', text: `A hit: one lookup, then ${k('touch')}. No loop.` },
      { lines: '44-48', text: `Full: the victim is the node at the cold end. It comes`
        + ` out of the list, then out of the map. The map needs a key to remove, and`
        + ` the only thing in hand is the node. So the node must hold the key.` },
      { lines: '54-57', text: `A use: out of where it is, in at the hot end.` },
      { lines: '59-65', text: `Point the two neighbours at each other. Two link writes.`
        + ` The two ${k('if')} lines are for a node with no neighbour on one side.` },
      { lines: '67-74', text: `In at the hot end. Four link writes. The ${k('if')} is`
        + ` for a list with nothing in it.` },
    ] }),
    predict({ id: 'u01-p-nodes1',
      q: `The same reads as before, on ${g('100000')} entries. How many links does one`
        + ` read write, and does that change with the size?`,
      keys: '6|six|same|constant',
      a: `Six: two to unlink, four to link. The size does not come into it.` }),
    run({ stage: S, file: R('s4.txt'), by: STEP('s4', 'Run.java') }),
    table(['entries held', 'step 3: keys looked at per read',
      'step 4: links written per read'], [
      [g('1,000'), n('500', S, R('s3.txt')), n('6', S, R('s4.txt'))],
      [g('10,000'), n('5009', S, R('s3.txt')), n('6', S, R('s4.txt'))],
      [g('100,000'), n('50120', S, R('s3.txt')), n('6', S, R('s4.txt'))],
    ]),
    p(`The same key leaves as in step 3, so the behaviour did not change. Only the cost`
      + ` did. What it costs in memory: every entry is now a node with two more`
      + ` references than a bare value, on top of what the map keeps for it. That is a`
      + ` count of fields, not a measured number of bytes.`),
    predict({ id: 'u01-p-nodes2',
      q: `Why two links per node? What goes wrong with only a link to the next one?`,
      keys: 'previous|prev|before|walk|search',
      a: `To take a node out you must change the node before it. With one link you`
        + ` cannot reach that node from here, so you would walk from the hot end to`
        + ` find it. That is the search again.` }),
    predict({ id: 'u01-p-nodes3',
      q: `The map already has every key. Why does the node hold the key as well?`,
      keys: 'evict|remove|victim|map.remove',
      a: `Eviction starts from the list, at the cold end. It has a node and must remove`
        + ` that entry from the map. The map removes by key, so the node has to say`
        + ` which key it is.` }),
    check({
      q: `Which two structures must an eviction change, and what would you see if it`
        + ` changed only the list?`,
      a: `The list and the map. If only the list changed, the map would still find the`
        + ` old key and return a node that is in no list. The map would also grow past`
        + ` the capacity. Further down, a run shows exactly that mistake.` }),
    p(c3('u01', 'recency', 'The same structure, walked a second way.'),
      c3('u03', 'shapes', 'Other shapes that look right for this job and are not.')),
    say(`The map points at the node, not at the value. So a hit is one lookup, then`
      + ` unlink and link at the hot end: six link writes at any size. Get and put are`
      + ` both ${k('O(1)')}.`,
      { from: 'measured', stage: S, run: R('s4.txt') }),
  ],
};

// ---------------------------------------------------------------- 5. the sentinels

const secSentinel = {
  id: 'sentinel', kind: 'mechanism', covers: ['K01', 'S7'],
  question: 'What are the three if lines in the list code for?',
  short: 'Two sentinels',
  parts: [
    p(`Step 4 has three ${k('if')} lines in ${k('unlink')} and ${k('linkHot')}. Each`
      + ` one asks the same thing: is there a neighbour on this side? A node at an end`
      + ` of the list has none. To see what they guard, take them out and try every`
      + ` shape a list can have.`),
    fileBench({ stage: S, file: STEP('s4', 'NoGuards.java'), notes: [
      { lines: '21-24', text: `${k('unlink')} with its two ${k('if')} lines removed.` },
      { lines: '26-31', text: `${k('linkHot')} with its one ${k('if')} removed.` },
    ] }),
    predict({ id: 'u01-p-sent1',
      q: `Five cases: link into an empty list; unlink the only node; unlink the`
        + ` hottest of three; unlink the coldest of three; unlink the middle of three.`
        + ` Which of them throw?`,
      keys: 'four|4|all but|middle',
      a: `The first four. Each one reaches through a neighbour that is not there. Only`
        + ` the middle node has a real node on both sides.` }),
    run({ stage: S, file: R('s4-no-guards.txt'), by: STEP('s4', 'NoGuards.java') }),
    p(`Of the five shapes, ${n('4', S, R('s4-no-guards.txt'))} throw. The ${k('if')}`
      + ` lines are right, and they are also where the bug goes when you type this`
      + ` under a clock. There is a way to not need them. Make sure every real node`
      + ` always has two neighbours.`),
    p(`Put two extra nodes in the list that hold no key and never leave: ${k('head')}`
      + ` at the hot side and ${k('tail')} at the cold side. Such a node is a`
      + ` ${t('sentinel')}. The hottest real node sits after ${k('head')}. The coldest`
      + ` sits before ${k('tail')}.`),
    figSentinel,
    p(`Here are the two methods before and after. Nothing else in the class changes`
      + ` except the two fields and one small method that names the cold end.`),
    diffBench({
      broken: { stage: S, file: STEP('s4'), from: 59, to: 74,
        label: 'step 4: three special cases' },
      fixed: { stage: S, file: STEP('s5'), from: 61, to: 73, label: 'step 5: none' },
    }),
    p(`The whole of step 5 follows. Read the constructor first: an empty list is the`
      + ` two sentinels linked to each other.`),
    fileBench({ stage: S, file: STEP('s5'), notes: [
      { lines: '22-23', text: `The two sentinels replace the two end fields. They are`
        + ` made once and never change.` },
      { lines: '26-30', text: `The empty list.` },
      { lines: '46-50', text: `The victim is now asked for by name.` },
      { lines: '61-65', text: `Two lines. Both neighbours always exist.` },
      { lines: '67-73', text: `Four lines. The old hottest is read before`
        + ` ${k('head.next')} is changed.` },
      { lines: '75-77', text: `The coldest real node. It is named here because`
        + ` ${k('tail.prev')} at the call would not say what it means.` },
    ] }),
    p(`Run it on the same script and the same reads as step 4.`),
    run({ stage: S, file: R('s5.txt'), by: STEP('s5', 'Run.java') }),
    p(`Same key out, same six link writes per read, and the line for a capacity of one`
      + ` shows the two shapes that needed a guard before: a link into an empty list,`
      + ` then the only node unlinked. Now fill in the two methods yourself.`),
    completion({ stage: S, file: STEP('s5'), from: 61, to: 73,
      blank: [62, 63, 68, 69, 70, 71],
      hint: 'Type each line as it is in the file. Order matters in the second one.' }),
    predict({ id: 'u01-p-sent2',
      q: `In ${k('linkHot')}, what breaks if ${k('head.next = n')} is written first`
        + ` and not last?`,
      keys: 'lost|old|itself|overwrit',
      a: `The other lines read ${k('head.next')} to find the old hottest node. Change`
        + ` it first and that node is lost: the new node ends up linked to itself.` }),
    predict({ id: 'u01-p-sent3',
      q: `On an empty list, what does ${k('coldest()')} return?`,
      keys: 'head|sentinel',
      a: `The ${k('head')} sentinel, because ${k('tail.prev')} is ${k('head')} when`
        + ` nothing is held. That is not an entry. The next section shows the one way`
        + ` to reach it.` }),
    check({
      q: `What does a sentinel cost, and what does it buy?`,
      a: `It costs two nodes that hold nothing, once per cache. It buys list code with`
        + ` no branch, so there is no shape of list left to forget.` }),
    p(c3('u03', 'sentinels', 'More ways to get the ends of this list wrong.')),
    say(`Without sentinels the list code needs a special case for the empty list and`
      + ` for each end, and four of five shapes break without one. Two sentinel nodes`
      + ` give every real node two neighbours. Then unlink is two lines and link is`
      + ` four, with no branch.`,
      { from: 'measured', stage: S, run: R('s4-no-guards.txt') }),
  ],
};

// ---------------------------------------------------------------- 6. the decisions, the entry

const secEntry = {
  id: 'entry', kind: 'ground', covers: ['S4', 'S7', 'K01'],
  question: 'What has nobody decided yet?',
  short: 'Three decisions, and the entry',
  nofig: 'three calls and what each returns: the two runs, read one above the other, are'
    + ' the picture',
  parts: [
    p(`Step 5 passes every script so far. Here are three calls no script has made.`),
    predict({ id: 'u01-p-edge',
      q: `You make a step 5 cache with a capacity of zero, then put one key. What`
        + ` happens, and where?`,
      keys: 'null|throw|exception|unlink|sentinel',
      a: `The constructor accepts it. The put finds the cache full at size zero and`
        + ` asks for the coldest node. The list is empty, so that is the ${k('head')}`
        + ` sentinel. ${k('unlink')} then reaches past the end of the list and throws.` }),
    run({ stage: S, file: R('s5-edges.txt'),
      by: STEP('s5', 'Edges.java') }),
    p(`All ${n('3', S, R('s5-edges.txt'))} have an answer nobody chose. A capacity of`
      + ` zero is accepted and then fails later, deep in the list code. A null value is`
      + ` stored, and after that a read cannot tell a held key from a miss: both give`
      + ` null. A null key is stored like any other.`),
    decisions({
      title: 'What the finished code decides',
      rows: [
        ['A capacity below one', 'Refused when the cache is made',
          `${k('new Cache(0)')} in the run below`],
        ['A null value', `Refused. So null from ${k('get')} means a miss and nothing`
          + ` else: a miss is not a value`, `${k('put(A, null)')} in the run below`],
        ['A null key', `Refused, in ${k('get')} and in ${k('put')}`,
          `${k('put(null, 7)')} and ${k('get(null)')} in the run below`],
        ['Does replacing a value count as a use?', 'Yes',
          `the demo in the last file: C stays after its value is replaced`],
        ['Does a miss change anything?', 'No', `the edge of that name, in the testing section below`],
      ],
      where: `These are the choices this code makes. How you bring such questions up in`
        + ` the room is part of the round itself: `
        + c3('u10', 'open', 'the round, performed from its opening') + `.`,
    }),
    run({ stage: S, file: R('edges.txt'), by: 'lab/u01/drivers/Edges.java' }),
    p(`One more change, and it is a move, not new behaviour. The node has grown. It`
      + ` holds a key, a value and two links, and later stages will give it more. A`
      + ` data type that other files will need does not stay hidden inside the cache.`
      + ` It becomes its own class, ${k('models/Entry')}.`),
    defend({
      lead: ' Every choice so far, in your own words. For each one, say what breaks'
        + ' without it.',
      items: [
        'The map points at the node, not at the value.',
        'The node holds its own key.',
        'Each node links to both neighbours.',
        'Two sentinels sit at the ends of the list.',
        'A null key and a null value are refused.',
        'Replacing a value counts as a use.',
      ],
    }),
  ],
};

// ---------------------------------------------------------------- 7. the finished files

const secFiles = {
  id: 'files', kind: 'ground', covers: ['K01', 'V1.01', 'V6.01'],
  question: 'What do the finished files look like, in the order you type them?',
  short: 'The finished files',
  parts: [
    p(`Three files. Type the leaf first: the entry needs nothing else.`),
    fileBench({ stage: S, file: 'models/Entry.java', run: 'lab/entries/compile.txt',
      notes: [
        { lines: '5-8', text: `Step 5's node, moved out. The key never changes. The`
          + ` value and the two links do, and the cache is the only code that writes`
          + ` them.` },
      ] }),
    flow(`Next, the one class with behaviour. It is step 5 with the entry moved out,`
      + ` the three refusals added and the counter gone. Say the cost of each public`
      + ` method before you type it.`),
    fileBench({ stage: S, file: 'services/Cache.java', run: 'lab/entries/compile.txt',
      notes: [
        { lines: '12-15', text: `The limit, the map from key to entry, and the two`
          + ` sentinels.` },
        { lines: '17-24', text: `A capacity below one is refused here, before anything`
          + ` exists. Then the empty list.` },
        { lines: '26-33', text: `${k('O(1)')}: one lookup, six link writes on a hit. A`
          + ` miss returns before it touches the list.` },
        { lines: '35-53', text: `${k('O(1)')}. Both refusals come first, so a refused`
          + ` call changes nothing. A held key is replaced and touched. A new key into`
          + ` a full cache evicts first: out of the list, then out of the map.` },
        { lines: '59-78', text: `The list code, in private methods with plain names.`
          + ` Nothing outside this class can reach them.` },
        { lines: '80-94', text: `Not for callers. It hands a copy of what is held to`
          + ` the checks further down, and changes nothing.` },
      ] }),
    // T9-NAMES: named after the file that earned them.
    p(`The file is written, so two things it already does can be given their names.`
      + ` The map, the two sentinels and the four list methods are all ${k('private')}.`
      + ` A caller can ${k('get')} and ${k('put')}, and nothing else. That is`
      + ` ${t('encapsulation')}: a class keeps its state to itself and offers only the`
      + ` operations that keep that state true. What it bought here: the map and the`
      + ` list can only fall out of step inside this one file, so that is the only`
      + ` place to look. Where it would be wrong: handing callers the list, or a way`
      + ` to change it, gives that guarantee away. ${k('audit()')} is the one opening,`
      + ` it returns copies, and it is there for the checks.`),
    p(`Second, each file has one reason to change. ${k('Entry')} changes when what an`
      + ` entry holds changes. ${k('Cache')} changes when how the cache behaves changes.`
      + ` ${k('Main')} changes when the contract or the demo changes. That is the`
      + ` ${t('single responsibility principle')}. Be honest about its limit here:`
      + ` ${k('Cache')} does two jobs in one class. It stores the entries, and it`
      + ` decides who leaves. With one rule for who leaves, that is still one reason`
      + ` to change. The day a second rule is asked for, it is two.`),
    say(`The state is private and only get and put can change it, so the map and the`
      + ` list can only disagree inside this class. Each class has one reason to change`
      + ` today. The cache both stores and chooses the victim; if you want a second`
      + ` eviction rule, that choice is what I would pull out.`,
      { from: 'kit practice' }),
    flow(`Last, the entry file. It opens with the numbered requirements, then what is`
      + ` left out, then one line per class. Its demo checks the requirements by`
      + ` number.`),
    fileBench({ stage: S, file: 'Main.java', run: 'lab/entries/compile.txt', notes: [
      { lines: '3-23', text: `The contract, typed before any class. Each later stage`
        + ` adds its own lines here.` },
      { lines: '43-44', text: `The demo uses the same script as every step above, then`
        + ` goes two puts further.` },
    ] }),
    p(`This is what the demo prints. Each indented line is one requirement, checked.`),
    run({ stage: S, file: R('main.txt'), by: 'Main.java' }),
    p(`Now step through the same cache one operation at a time. Before some steps it`
      + ` asks you what will happen.`),
    stepper({
      id: 'u01-trace',
      caption: 'The finished cache, one operation at a time.',
      tracks: [{ label: 'the finished cache', stage: S, rec: R('trace.json'),
        by: 'lab/u01/drivers/Trace.java' }],
      predicts: {
        3: { about: 'get(A)', q: 'What is the order after this read, hottest first?',
          keys: 'A, C, B|A C B|ACB', a: 'A, C, B. The read moved A to the hot end.' },
        4: { about: 'put(D, 4)', q: 'The cache is full. Which key leaves?',
          keys: 'B', a: 'B. It is next to the tail sentinel, so it is the coldest.' },
        6: { about: 'put(C, 30)', q: 'C is already held. Does the size change, and '
          + 'where does C go?', keys: 'no|hot|front|same',
          a: 'The size stays the same. C gets the new value and moves to the hot end.' },
        7: { about: 'put(E, 5)', q: 'Full again. Which key leaves now?',
          keys: 'A', a: 'A. The put of C made C hot, which left A as the coldest.' },
      },
    }),
  ],
};

// ---------------------------------------------------------------- 8. testing it

const secOracle = {
  id: 'oracle', kind: 'ground', covers: ['S1', 'S7'],
  question: 'How would you test it?',
  short: 'The sheet and the oracle',
  nofig: 'a sheet of two lines and a program that checks them: the runs are the picture',
  parts: [
    p(`Two pieces: a sheet of things that must always be true, and a program that`
      + ` checks the sheet after every call. That program is called an ${t('oracle')}.`),
    p(`Start with what must be true after every single operation, whatever the calls`
      + ` were. Such a statement is an ${t('invariant')}. This cache has two so far.`
      + ` ${k('I1')}: the map and the list hold the same keys, each key once.`
      + ` ${k('I2')}: the size is at most the capacity. They live in one file, the`
      + ` sheet, and every later stage adds lines to it. The sheet reads only what`
      + ` ${k('audit()')} hands over.`),
    fileBench({ stage: S, file: 'lab/oracle/Invariants.java', notes: [
      { lines: '23-31', text: `${k('I1')}. A key twice in the list, or a key in one`
        + ` structure and not the other.` },
      { lines: '32-35', text: `${k('I2')}.` },
    ] }),
    p(`Then the oracle drives the cache and checks the sheet after every call.`
      + ` It runs a set of named edges first: a capacity`
      + ` of zero, null, a full cache, a read that saves the coldest key, a replaced`
      + ` value, a capacity of one, a miss. Then it runs thousands of random calls from`
      + ` fixed seeds, so every run is the same run. Beside the cache it keeps a slow`
      + ` model that is easy to believe: a plain list of keys, searched on every use.`
      + ` That is step 3. After each call the two must agree on the answer, the size`
      + ` and the order. It ends in one verdict line.`),
    run({ stage: S, file: R('grader-on-reference.txt'), by: 'lab/u01/drill/grade.sh' }),
    p(`To see the sheet at work, here is the classic mistake in this structure. The`
      + ` eviction takes the victim out of the list and forgets the map.`),
    diffBench({
      broken: { stage: S, file: 'lab/u01/wrong/services/Cache.java', from: 45, to: 48,
        label: 'the map is forgotten' },
      fixed: { stage: S, file: 'services/Cache.java', from: 45, to: 49,
        label: 'the finished cache' },
    }),
    p(`The same oracle, run on that version, stops at the first edge that fills the`
      + ` cache. Its verdict is a failure, and it is meant to be: this run is here to`
      + ` show what the sheet says.`),
    run({ stage: S, file: R('oracle-on-wrong.txt'), by: 'lab/oracle/RandomOps.java' }),
    pointedAt(S, [
      { file: 'lab/oracle/RandomOps.java', why: 'the oracle: the edges, the seeds and '
        + 'the slow model' },
      { file: 'lab/u01/run-all.sh', why: 'runs every program on this page and names '
        + 'the file each one writes' },
      { file: 'lab/u01/steps/*/Run.java', why: 'the small program that runs each step' },
      { file: 'lab/u01/drill/grade.sh', why: 'the grader used in the next section' },
    ]),
    p(c3('u02', 'testing', 'How to say all of this when the question is asked aloud.'),
      c3('u02', 'edges', 'The edges, one by one.')),
  ],
};

// ---------------------------------------------------------------- 9. the rebuild

const secRep = {
  id: 'rep', kind: 'practice', covers: ['K01', 'S8'],
  question: 'Can you build it from an empty folder in forty minutes?',
  short: 'The rebuild, on the clock',
  nofig: 'a timed rep: the page should be closed while you do it',
  parts: [
    ladder([
      { name: 'Done above', text: ' You read each step and filled in the two list'
        + ' methods.' },
      { name: 'Now', text: ' The whole core, from nothing, along the same path.' },
      { name: 'Then', text: ' The grader says pass, or names the first thing that'
        + ' broke.' },
    ]),
    p(`Make an empty folder anywhere, with ${k('models/')} and ${k('services/')} in it.`
      + ` Close this page. Follow the path you just read, and say the cost out loud`
      + ` before each method.`),
    cold({
      stage: S,
      minutes: 40,
      grader: 'lab/u01/drill/grade.sh',
      prompt: `Build the cache from an empty folder. Run the grader from the stage`
        + ` folder and give it the path of yours.`,
      print: [
        'A map with get and put.',
        'A capacity. A new key into a full cache evicts first.',
        'The order of use: least recently used leaves. A hit and every put are a use.',
        'The map points at a node with two links: unlink, linkHot, touch. No search.',
        'Two sentinels, so the list code has no branch. coldest() names the cold end.',
        'The entry as models/Entry. Capacity below one refused. Null key or value '
          + 'refused. A miss returns null.',
        'services/Cache has: Cache(int), get, put, size, and audit() returning a map '
          + 'with capacity, mapKeys, listKeys (hottest first) and listValues.',
        'Grade: bash lab/u01/drill/grade.sh <your folder>',
      ],
    }),
    p(`The grader compiles your two folders against the oracle above and prints its`
      + ` verdict. A pass looks like the run in the section before this one.`),
    p(`A room that has seen this working usually asks one thing next: can the rule for`
      + ` who leaves be swapped? A rule like that is called a ${t('policy')}, and the`
      + ` place in the code where one plugs in is a ${t('seam')}. This cache has no`
      + ` seam yet, on purpose: nothing so far needed one. That choice has a name:`
      + ` ${t('YAGNI')}, short for "you aren't gonna need it". Do not build for a need`
      + ` nobody has stated. An interface with one class behind it is a guess about`
      + ` the future, and it costs a file, a hop and a second place to read today.`
      + ` Where it would be wrong: if the requirements already say the rule must be`
      + ` swappable, the seam is a stated need and goes in from the start.`
      + ` The next unit takes this`
      + ` working cache and pulls the rule out of it. Until then, one more thing worth`
      + ` knowing: Java ships a map that already keeps an order of use,`
      + ` ${t('LinkedHashMap')}, and`,
      c3('u04', 'library', 'the short answer built on it') + ` is worth having ready.`),
  ],
};

// ---------------------------------------------------------------- 10. what it is called

const secNames = {
  id: 'names', kind: 'ground', covers: ['K01'],
  question: 'Which patterns and principles are in this stage, when they ask?',
  short: 'Patterns and principles here',
  nofig: 'a table of three names: each points at code already shown above',
  parts: [
    p(`An interviewer asks "which principles does this follow" of any design. Answer`
      + ` with the ones this code earned, and point at the lines. There is no design`
      + ` pattern in this stage yet, and saying so is part of the answer.`),
    table(['name', 'where in the code', 'the line to say', 'where it would be wrong'], [
      ['encapsulation', `${k('services/Cache.java')}: the map, the sentinels and`
        + ` ${k('touch')}, ${k('unlink')}, ${k('linkHot')}, ${k('coldest')} are private`,
        'Only get and put can change the state, so the map and the list can only '
        + 'disagree inside this one class.',
        'A getter that hands out the list or an entry\'s links: the guarantee is gone.'],
      ['single responsibility', `${k('Entry')} holds data, ${k('Cache')} holds the`
        + ` behaviour, ${k('Main')} holds the contract and the demo`,
        'Each class has one reason to change today. The cache stores and also picks '
        + 'the victim; a second rule would split that.',
        'Splitting sooner: one rule in its own class, with nothing to swap it for, is '
        + 'a class with no reason to exist yet.'],
      ['YAGNI', 'no interface and no rule class in this stage',
        'I left the eviction rule inside the cache because one rule was asked for. '
        + 'Pulling it out is a move, and I would do it when a second rule is asked.',
        'When the requirement already says "pluggable": then it is needed, and '
        + 'leaving it out is a miss.'],
    ]),
  ],
};

module.exports = {
  lede: 'You grow a cache from a plain map, one need at a time. Every step is a small '
    + 'program that runs, and each new piece arrives after a run that shows why it is '
    + 'needed. The finished files come last. Then you build them again from an empty '
    + 'folder, against a clock.',
  repMinutes: 40,
  sections: [secMap, secCapacity, secList, secNodes, secSentinel, secEntry, secFiles,
    secOracle, secRep, secNames],
  card: {
    one: 'The map points at the node, and the node sits in a list ordered by use.',
    say: 'A hash map from key to node, and a doubly linked list of those nodes in '
      + 'order of use, with a sentinel at each end. A hit unlinks the node and links '
      + 'it at the hot end. A full put evicts the node before the tail from both.',
    carries: 'The entry, the map, the list and the two checks on the sheet. Every '
      + 'later stage is this cache plus one concern.',
    reverses: 'Nothing yet. This is the base.',
  },
};
