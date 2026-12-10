'use strict';
// Unit one: the core, grown from a plain map to the three files that are handed over.
// Every step is a program under stage-01-core/lab/u01/steps/, run by lab/u01/run-all.sh.

const {
  c3, t, k, n, g, p, ul, table, fileBench, flow, diffBench, run, stepper, predict, check,
  say, defend, decisions, figure, completion, cold,
} = require('../dsl');

const S = 'stage-01-core';
const R = f => 'lab/u01/runs/' + f;
const step = i => `lab/u01/steps/s${i}/Cache.java`;

// ---------------------------------------------------------------- drawings

const MONO = 'font-family="IBM Plex Mono, monospace" font-size="13"';
const SANS = 'font-family="IBM Plex Sans, sans-serif"';
const box = (x, y, label, sub, extra) =>
  `<rect x="${x}" y="${y}" width="84" height="46" rx="6" fill="none" `
  + `${extra || 'stroke="currentColor"'}/>`
  + `<text x="${x + 42}" y="${y + 21}" text-anchor="middle">${label}</text>`
  + (sub ? `<text x="${x + 42}" y="${y + 37}" text-anchor="middle" ${SANS} font-size="10" `
    + `opacity="0.75">${sub}</text>` : '');
const both = (x1, x2, y, id) =>
  `<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" stroke="currentColor" `
  + `marker-end="url(#${id})" marker-start="url(#${id})"/>`;
const arrowDef = id =>
  `<defs><marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" `
  + `markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" `
  + `fill="currentColor"/></marker></defs>`;
const HOT = 'style="stroke: var(--hot)" stroke-width="2.5"';
const COLD = 'style="stroke: var(--cold)" stroke-width="2.5"';
const DASH = 'stroke="currentColor" stroke-dasharray="4 3"';

const figNodes = figure({
  caption: 'The same three entries, kept two ways. On top, step 3: the map holds the'
    + ' values and a separate list holds the keys in order, so a read has to walk the'
    + ' list to find its key. Below, step 4: the map points straight at a box, and the'
    + ' boxes are chained in order. A read lands on its box in one step and lifts it out'
    + ' by re-pointing its two neighbours.',
  svg: `<svg viewBox="0 0 760 330" role="img" aria-label="Top half: a map of a, b and c
 beside a list of keys b, a, c, with an arrow showing a search walking the list. Bottom
 half: a map whose three entries each point with a dashed arrow at a box, and the three
 boxes c, a and b are chained with arrows in both directions from hottest to coldest.">
${arrowDef('u1a')}
<g ${MONO} fill="currentColor">
<text x="20" y="24" ${SANS} font-weight="600" font-size="14">step 3: the order is a list of keys</text>
<text x="20" y="66">map</text>
${box(70, 40, 'a → 1')}${box(160, 40, 'b → 2')}${box(250, 40, 'c → 3')}
<text x="400" y="66">order</text>
${box(460, 40, 'b', 'coldest', COLD)}${box(550, 40, 'a')}${box(640, 40, 'c', 'hottest', HOT)}
<line x1="470" y1="106" x2="700" y2="106" style="stroke: var(--bad)" stroke-width="2"
 marker-end="url(#u1a)"/>
<text x="470" y="126" ${SANS} font-size="12" style="fill: var(--bad)">get c: look at b, then a, then c</text>
<line x1="20" y1="150" x2="740" y2="150" stroke="currentColor" opacity="0.25"/>
<text x="20" y="180" ${SANS} font-weight="600" font-size="14">step 4: the map points at a node, and the nodes are linked both ways</text>
<text x="20" y="226">map</text>
${box(70, 200, 'a')}${box(160, 200, 'b')}${box(250, 200, 'c')}
<text x="400" y="296">nodes</text>
${box(460, 270, 'c:3', 'hottest', HOT)}${box(550, 270, 'a:1')}${box(640, 270, 'b:2', 'coldest', COLD)}
${both(544, 550, 293, 'u1a')}${both(634, 640, 293, 'u1a')}
<path d="M292,246 C320,300 400,250 458,285" fill="none" stroke="currentColor"
 stroke-dasharray="4 3" marker-end="url(#u1a)"/>
<path d="M112,246 C150,330 480,330 580,318" fill="none" stroke="currentColor"
 stroke-dasharray="4 3" marker-end="url(#u1a)"/>
<path d="M202,246 C240,320 600,345 680,318" fill="none" stroke="currentColor"
 stroke-dasharray="4 3" marker-end="url(#u1a)"/>
</g></svg>`,
});

const figRing = figure({
  caption: 'One extra node, called head, that holds no entry and never leaves. Its next'
    + ' is the hottest node and its prev is the coldest, so the chain closes into a ring.'
    + ' Every real node always has a neighbour on each side. An empty list is the'
    + ' sentinel pointing at itself.',
  svg: `<svg viewBox="0 0 760 250" role="img" aria-label="A ring of four boxes: the
 sentinel head, then c the hottest, then a, then b the coldest, with arrows both ways
 between neighbours and a long curved arrow from b back to head. Below, an empty list:
 the sentinel alone with an arrow looping back to itself.">
${arrowDef('u1b')}
<g ${MONO} fill="currentColor">
<text x="20" y="24" ${SANS} font-weight="600" font-size="14">three entries</text>
${box(60, 44, 'head', 'sentinel', DASH)}${box(230, 44, 'c:3', 'hottest', HOT)}
${box(400, 44, 'a:1')}${box(570, 44, 'b:2', 'coldest', COLD)}
${both(144, 230, 67, 'u1b')}${both(314, 400, 67, 'u1b')}${both(484, 570, 67, 'u1b')}
<text x="150" y="58" ${SANS} font-size="11">head.next</text>
<path d="M612,90 C612,150 102,150 102,92" fill="none" stroke="currentColor"
 marker-end="url(#u1b)" marker-start="url(#u1b)"/>
<text x="300" y="130" ${SANS} font-size="11">head.prev is the coldest node</text>
<line x1="20" y1="168" x2="740" y2="168" stroke="currentColor" opacity="0.25"/>
<text x="20" y="196" ${SANS} font-weight="600" font-size="14">empty</text>
${box(160, 184, 'head', 'sentinel', DASH)}
<path d="M244,196 C300,180 300,236 246,220" fill="none" stroke="currentColor"
 marker-end="url(#u1b)"/>
<text x="310" y="212" ${SANS} font-size="11">head.next and head.prev are both head</text>
</g></svg>`,
});

// ---------------------------------------------------------------- the lesson

module.exports = {
  repMinutes: 40,

  lede: 'You start with a <code>HashMap</code> and end with the three files you would'
    + ' hand over. Each piece arrives at the step that needs it, and each step is a small'
    + ' program that ran. Then you build the whole thing again from an empty folder, on a'
    + ' clock.',

  sections: [
    // ============================================================ A
    {
      id: 'map', kind: 'foundation', covers: ['V6.01'],
      nofig: 'two short programs and what they printed; there is no structure to draw yet',
      question: 'What does a plain map get wrong?',
      short: 'A map, then a capacity',
      parts: [
        p(`A ${t('cache')} keeps answers you have already worked out, in memory, so the`,
          `next request for one is fast. A read that finds its key is a ${t('hit')}. A`,
          `read that does not is a ${t('miss')}. The smallest thing with that shape is a`,
          `${k('HashMap')} with a ${k('get')} and a ${k('put')}. Type that first. It`,
          `compiles and it runs.`),
        fileBench({ stage: S, file: step(1), notes: [
          { lines: '10-12', text: `A miss is ${k('null')}: the map's own answer for a key`
            + ` it does not hold. That stays true to the end.` },
          { lines: '22-33', text: `The class runs itself. Every step on this page does,`
            + ` so each one can be run alone.` },
        ] }),
        flow('Give it five keys and ask how many it holds.'),
        run({ stage: S, file: R('s1.txt'), by: step(1) }),
        p(`It holds all ${n('5', S, R('s1.txt'))}. It never lets go of anything, so its`,
          `memory has no ceiling. Give it one: a ${t('capacity')}, the most entries it`,
          `may hold. When one more arrives, one must leave. That leaving is an`,
          `${t('eviction')}. Step 2 adds the field, and evicts whichever key the map`,
          `hands over first.`),
        fileBench({ stage: S, file: step(2), notes: [
          { lines: '19-26', text: `Store, then look. If there is one key too many, take`
            + ` any key and remove it. Two questions hide in these lines. Which key`
            + ` should leave? And is “store first” the right order? The next step`
            + ` answers the first. Step 6 answers the second.` },
        ] }),
        predict({
          id: 'u01-which',
          q: `Capacity ${g(2)}. The run puts ${k('a')} and ${k('b')}, reads ${k('a')},`
            + ` then puts ${k('c')}. Which key would you want to leave, and why?`,
          keys: 'b',
          a: `${k('b')}. ${k('a')} was read a moment ago, so it is the likelier one to be`
            + ` asked for again. ${k('b')} has sat unused the longest.`,
        }),
        run({ stage: S, file: R('s2.txt'), by: step(2) }),
        p(`It threw out ${k('a')}, the key that was just read. The map has no idea what`,
          `was used when. That is the missing piece: an order of use. The word for it is`,
          `${t('recency')}, how long ago a key was last read or written. The victim`,
          `should be the key unused for longest, the least recently used. For why that`,
          `is a good guess at all, see`,
          `${c3('u01', 'recency', 'what least recently used is betting on')}.`),
      ],
    },

    // ============================================================ B
    {
      id: 'order', kind: 'mechanism', covers: ['V1.01', 'S6', 'S8'],
      question: 'Where does the order of use live, and what does it cost?',
      short: 'The order: a list, then nodes',
      parts: [
        p(`The simplest order is a list of keys. The coldest key sits at the front and`,
          `the hottest at the back. A use moves the key to the back. The victim is`,
          `whatever is at the front.`),
        fileBench({ stage: S, file: step(3), notes: [
          { lines: '26-31', text: `A key already there is used. A new key joins at the`
            + ` hot end. Then, if there is one too many, the front of the list names the`
            + ` victim.` },
          { lines: '34-41', text: `To move a key you must first find it, so the loop`
            + ` walks the list. Then ${k('remove(at)')} shifts every later cell one`
            + ` place left. Both are counted in ${k('touched')}.` },
          { lines: '43-46', text: `The demo has to print the order, so the cache has to`
            + ` hand it out: ${k('keys()')}, coldest first. It returns a copy, so a`
            + ` caller cannot reorder the cache by editing the list it was given.` },
        ] }),
        predict({
          id: 'u01-cells',
          q: `The cache holds a thousand keys and you read one of them. Count the search`
            + ` and the shift together. About how many list cells does that one read`
            + ` touch?`,
          keys: 'thousand|1000|1,000|all|every|n',
          a: `All of them. The search looks at every cell up to the key, and the remove`
            + ` shifts every cell after it. Together that is the whole list, wherever`
            + ` the key was.`,
        }),
        run({ stage: S, file: R('s3.txt'), by: step(3) }),
        p(`The order is right now: ${k('b')} left and ${k('a')} stayed. But look at the`,
          `cost. With ${n('1,000', S, R('s3.txt'))} entries one read touches`,
          `${n('1,000', S, R('s3.txt'))} cells. With ${n('100,000', S, R('s3.txt'))} it`,
          `touches ${n('100,000', S, R('s3.txt'))}. That is ${k('O(n)')} on every read.`,
          `A cache exists to be fast, and this one slows down as it fills.`),
        p(`Two things are needed. Reach a key's place in the order without searching.`,
          `Take it out without shifting. The map already reaches anything in one step,`,
          `so let the map point at the place itself. Each entry becomes a small object,`,
          `a ${t('node')}, that holds the key, the value and two links: ${k('prev')} and`,
          `${k('next')}. Chained by those links the nodes form a`,
          `${t('doubly linked list')}. Taking a node out is two link writes: its two`,
          `neighbours are pointed at each other. Nothing is searched and nothing shifts.`),
        figNodes,
        p(`Two helpers fall out of this, each because something needs it.`,
          `${k('unlink(node)')} takes a node out: a read needs it to move a key, and an`,
          `eviction needs it to drop one. ${k('addFirst(node)')} puts a node in at the`,
          `hot end: a new key needs it, and so does a key that was just used.`),
        predict({
          id: 'u01-victimkey',
          q: `The victim is the node at the cold end. The map must forget it too. What`
            + ` does the map need for that, and where can it come from?`,
          keys: 'key',
          a: `The key. ${k('map.remove')} takes a key, and the only thing in hand is the`
            + ` node. So the node must carry its own key. That is why ${k('Node')} has`
            + ` a ${k('key')} field and not only a value.`,
        }),
        fileBench({ stage: S, file: step(4), notes: [
          { lines: '11-21', text: `The node. ${k('key')} is here for the eviction on`
            + ` line 55: the list finds the victim, and the map has to be told which`
            + ` key to forget.` },
          { lines: '25-26', text: `Two ends. ${k('head')} is the hottest node and`
            + ` ${k('tail')} the coldest. Either can be ${k('null')}, when the list is`
            + ` empty. Hold that thought.` },
          { lines: '33-39', text: `A read: one map lookup, then the node is lifted out`
            + ` and put back at the hot end. No loop.` },
          { lines: '41-57', text: `Still “store, then make room”, as in step 2. The`
            + ` victim is now simply the node at ${k('tail')}.` },
          { lines: '59-66', text: `In at the hot end. The ${k('if')} is the empty list:`
            + ` the first node is both head and tail.` },
          { lines: '68-74', text: `Out. Two more special cases: the node may be the`
            + ` first, or the last, or both.` },
        ] }),
        predict({
          id: 'u01-links',
          q: `${k('touched')} now counts link writes. One read is one ${k('unlink')} and`
            + ` one ${k('addFirst')}. How will the count per read change from a thousand`
            + ` entries to a hundred thousand?`,
          keys: 'same|not|constant|no change|does not|doesn',
          a: `It will not change. The work is the same few link writes whatever the`
            + ` size.`,
        }),
        run({ stage: S, file: R('s4.txt'), by: step(4) }),
        p(`${n('6', S, R('s4.txt'))} link writes per read at every size: ${k('O(1)')}.`,
          `The price is memory. Each entry is now a node with two extra references,`,
          `${k('prev')} and ${k('next')}, on top of what the map itself keeps.`),
        check({
          q: `Why a doubly linked list? A singly linked one would save a reference per`
            + ` entry.`,
          a: `${k('unlink')} has to re-point the node <em>before</em> the one leaving.`
            + ` With only ${k('next')} links you would walk from the head to find it,`
            + ` and the read is ${k('O(n)')} again. More shapes that look right and are`
            + ` not: ${c3('u03', 'shapes', 'the wrong shapes, each run to its failure')}.`,
        }),
        say(`The map finds the node in ${k('O(1)')}, and the node is already in the`
          + ` list, so moving it is a fixed number of link writes. I counted six per read`
          + ` at a thousand entries and at a hundred thousand.`,
        { from: 'measured', stage: S, run: R('s4.txt') }),
      ],
    },

    // ============================================================ C
    {
      id: 'sentinel', kind: 'mechanism', covers: ['V1.01', 'S7'],
      question: 'Why does the list get one extra node that holds nothing?',
      short: 'moveToFront, and one sentinel',
      parts: [
        p(`In step 4 both ${k('get')} and ${k('put')} call ${k('unlink')} and then`,
          `${k('addFirst')}. Two calls that always travel together are one idea, so name`,
          `it: ${k('moveToFront(node)')}.`),
        p(`Now read step 4's two helpers again. Half their lines are special cases. Is`,
          `this the first node? Is it the last? Is the list empty? Each one is a branch`,
          `you can get wrong under time, and a list of one node is all of them at once.`),
        p(`The fix is one node that is always there and holds no entry: a`,
          `${t('sentinel')}. Call it ${k('head')}. Its ${k('next')} is the hottest node`,
          `and its ${k('prev')} is the coldest. In an empty list it points at itself.`),
        figRing,
        predict({
          id: 'u01-ring',
          q: `With the sentinel in place, ${k('unlink(node)')} needs no ${k('if')}.`
            + ` Write its two link writes before you look.`,
          keys: 'node.prev.next|prev.next',
          a: `${k('node.prev.next = node.next')} and ${k('node.next.prev = node.prev')}.`
            + ` Both neighbours always exist, because at worst a neighbour is the`
            + ` sentinel.`,
        }),
        diffBench({
          broken: { stage: S, file: step(4), from: 59, to: 74,
            label: 'step 4: two ends that can be null' },
          fixed: { stage: S, file: step(5), from: 58, to: 70,
            label: 'step 5: one sentinel' },
        }),
        flow(`Three ${k('if')}-${k('else')} pairs are gone and nothing took their place.`
          + ` Here is the whole of step 5.`),
        fileBench({ stage: S, file: step(5), notes: [
          { lines: '24-24', text: `The sentinel. Its key and value are ${k('null')} and`
            + ` nobody ever reads them.` },
          { lines: '27-31', text: `An empty ring: the sentinel is its own neighbour on`
            + ` both sides.` },
          { lines: '58-63', text: `Four writes. The new node's own links first, while`
            + ` ${k('head.next')} still names the old hottest node. Then the two`
            + ` neighbours.` },
          { lines: '65-70', text: `The last two lines clear the node's own links. An`
            + ` unlinked node that is used again then fails at once, loudly. Further`
            + ` down you will watch that catch a bug.` },
          { lines: '72-75', text: `The two together, under one name.` },
          { lines: '77-84', text: `Coldest first: start at ${k('head.prev')} and walk`
            + ` ${k('prev')} until you are back at the sentinel.` },
        ] }),
        predict({
          id: 'u01-peak',
          q: `Look at ${k('put')} in step 5 above. Capacity is ${g(2)}. What is`
            + ` the largest number of entries the map ever holds?`,
          keys: '3|three',
          a: `Three. It stores the new entry first and only then checks for one too`
            + ` many.`,
        }),
        predict({
          id: 'u01-one',
          q: `Capacity ${g(1)} on step 5. Put ${k('a')}, then put ${k('b')}. Step 4`
            + ` needed a special case for a list of one node. What does ${k('keys()')}`
            + ` print here at the end?`,
          keys: '[b]|b',
          a: `${k('[b]')}. ${k('a')} is unlinked from between ${k('b')} and the`
            + ` sentinel by the same two writes as ever. No special case ran.`,
        }),
        run({ stage: S, file: R('s5.txt'), by: step(5) }),
        p(`The order is the same as step 4 printed, and capacity ${g(1)} works with no`,
          `special handling: the list empties and refills through the same four lines.`),
        check({
          q: `In step 5 the victim is ${k('head.prev')}. What does ${k('head.prev')}`
            + ` give you on an empty list, and why does that matter?`,
          a: `The sentinel itself. Code that treats it as a real node would unlink the`
            + ` sentinel and break the ring. So whatever hands out “the coldest node”`
            + ` must say “none” on an empty list. Keep that in mind for the finished`
            + ` list. The earlier prep drew its list with a sentinel at each end:`
            + ` ${c3('u03', 'sentinels', 'two sentinels, and what they remove')}. One is`
            + ` enough when the list is a ring.`,
        }),
        say(`I use one dummy node so the list is a ring. Insert and unlink then have no`
          + ` empty-list case and no first-or-last case, and those cases are where`
          + ` linked-list bugs live.`, { from: 'kit practice' }),
      ],
    },

    // ============================================================ D
    {
      id: 'put', kind: 'mechanism', covers: ['V6.01', 'S4', 'S7'],
      nofig: 'the two versions of put, side by side with the changed lines marked, are the picture',
      question: 'In what order should put do its work?',
      short: 'put, in its final order',
      parts: [
        p(`Step 5's run ended on a line worth a second look. At capacity ${g(2)} it held`,
          `${n('3', S, R('s5.txt'))} entries. For a moment, inside ${k('put')}, the cache`,
          `was over its limit: it stored first and made room after.`),
        p(`That is harmless today. It will not stay harmless. In a later unit a put can`,
          `be turned down, because its value is too big to ever fit. “Store, then find`,
          `out” would leave the cache changed by a put that never went ahead. So decide`,
          `first. Is the key new, and is the cache full? Then evict the coldest. Only`,
          `then update or insert. Nothing is changed before it is known that the put`,
          `goes ahead.`),
        diffBench({
          broken: { stage: S, file: step(5), from: 40, to: 56,
            label: 'step 5: store, then make room' },
          fixed: { stage: S, file: step(6), from: 40, to: 56,
            label: 'step 6: make room, then store' },
        }),
        p(`Read the new test with care: ${k('node == null && map.size() == capacity')}.`,
          `Both halves matter.`),
        predict({
          id: 'u01-update',
          q: `Capacity ${g(2)}, holding ${k('a')} and ${k('c')}. Now ${k('put a=10')}.`
            + ` The cache is full. Who leaves?`,
          keys: 'nobody|no one|none|nothing|no-one',
          a: `Nobody. ${k('a')} is already there, so the put adds no entry. That is the`
            + ` ${k('node == null')} half of the test.`,
        }),
        run({ stage: S, file: R('s6.txt'), by: step(6) }),
        p(`Same order, and the most it ever held is ${n('2', S, R('s6.txt'))}. The rest`,
          `of step 6 is step 5 unchanged; the file is ${k(step(6))}.`),
        p(`Step 6 still trusts its caller. Here are three calls it should not accept.`),
        predict({
          id: 'u01-zero',
          q: `Build step 6 with capacity ${g(0)} and call ${k('put a=1')}. Walk the`
            + ` first three lines of ${k('put')}. Which node does it pick as the victim?`,
          keys: 'sentinel|head|itself',
          a: `The sentinel. The map is empty, and its size equals the capacity, so the`
            + ` cache counts as full. ${k('head.prev')} on an empty ring is ${k('head')}.`
            + ` Unlinking it clears the sentinel's links, and the next line fails.`,
        }),
        run({ stage: S, file: R('edges.txt'), by: 'lab/u01/drivers/Edges.java', to: 4,
          caption: 'the first part; the rest is further down' }),
        predict({
          id: 'u01-nullvalue',
          q: `The third line of that run stored a ${k('null')} value and then read the`
            + ` key back. The read is a hit. What is wrong with what the caller sees?`,
          keys: 'miss|null|tell|same',
          a: `The caller gets ${k('null')}, which is also what a miss returns. One`
            + ` answer now has two meanings, and the caller cannot tell them apart.`,
        }),
        p(`Capacity zero breaks the ring. A capacity below zero is never equal to the`,
          `size, so nothing is ever evicted and the limit is gone. A ${k('null')} value`,
          `is stored, and then ${k('get')} returns ${k('null')}: a hit that the caller`,
          `cannot tell from a miss. The finished cache refuses all three where they`,
          `enter, before anything has changed.`),
        check({
          q: `Suppose you drop the ${k('node == null')} half and evict whenever the`
            + ` cache is full. Name the bug.`,
          a: `An update in a full cache evicts the coldest entry for nothing, so a key`
            + ` vanishes that had every right to stay. Worse, the coldest entry may be`
            + ` the very key being updated: it is unlinked, and then moved to the front`
            + ` with its links cleared.`,
        }),
        say(`Put decides before it changes anything. If the key is new and the cache is`
          + ` full, it evicts the coldest; then it updates or inserts. One lookup and a`
          + ` fixed number of link writes, so put is ${k('O(1)')}, and so is get.`,
        { from: 'kit practice' }),
      ],
    },

    // ============================================================ E
    {
      id: 'result', kind: 'foundation', covers: ['K01', 'V1.01', 'S4', 'S8'],
      question: 'What do you hand over?',
      short: 'The files, whole',
      parts: [
        p(`Step 6 is one class doing two jobs. It knows what a cache is, and it knows`,
          `how a linked list is wired. Pull the list out into a class of its own,`,
          `${k('NodeList')}. The cache then says ${k('list.moveToFront(node)')} and`,
          `cannot touch a link. ${k('Node')} moves out to its own file as well. You type`,
          `them leaves first: the node, the list, the cache, then the entry file.`),
        fileBench({ stage: S, file: 'models/Node.java', notes: [
          { lines: '8-11', text: `The four fields step 4 arrived at. They are public`
            + ` because the list and the cache sit in different folders and both use`
            + ` them. The node itself never leaves the cache: ${k('get')} returns a`
            + ` value and ${k('keys()')} returns keys.` },
        ] }),
        flow(`Next the list. It is step 5's helpers, moved, plus the few questions the`
          + ` cache has to ask it.`),
        fileBench({ stage: S, file: 'models/NodeList.java', notes: [
          { lines: '10-11', text: `The sentinel is private. Nothing outside this file`
            + ` can reach it, so nothing outside can break the ring.` },
          { lines: '18-24', text: `Step 5's four writes, and a count.` },
          { lines: '26-32', text: `Step 5's ${k('unlink')}, links cleared.` },
          { lines: '34-37', text: `The pair, named.` },
          { lines: '39-42', text: `The victim. On an empty list ${k('head.prev')} is`
            + ` the sentinel, so this returns ${k('null')} instead. It is the one place`
            + ` the ring is hidden from the caller.` },
          { lines: '44-47', text: `One step towards the hot end, again never handing`
            + ` out the sentinel. ${k('coldFirst()')} below is built on it.` },
          { lines: '49-55', text: `Nothing in this unit calls these two. They are the`
            + ` two questions any list gets asked, typed now so this file is not opened`
            + ` again; the next unit asks both.` },
          { lines: '57-72', text: `${k('keys()')} has to walk the list from cold to hot`
            + ` without seeing a link. This hands it something a ${k('for')} loop can`
            + ` walk.` },
        ] }),
        flow(`Now the cache. Before each method, say its cost out loud. For ${k('get')}:`
          + ` one map lookup and one move, ${k('O(1)')}. For ${k('put')}: one lookup, at`
          + ` most one eviction, one insert, ${k('O(1)')}.`),
        fileBench({ stage: S, file: 'services/Cache.java', notes: [
          { lines: '16-18', text: `One class holds both structures: the map that finds,`
            + ` and the list that orders.` },
          { lines: '20-23', text: `A capacity below one is refused here, before a cache`
            + ` exists.` },
          { lines: '27-34', text: `Step 6's ${k('get')}. A miss is ${k('null')} and`
            + ` moves nothing.` },
          { lines: '40-45', text: `The order, coldest first, as keys. This is what the`
            + ` demo prints, and what the grader of your rebuild compares.` },
          { lines: '49-65', text: `Step 6's ${k('put')}, with one line added on top:`
            + ` nulls are refused before anything is read or changed.` },
          { lines: '67-74', text: `A test hook, not something a caller uses. It copies`
            + ` the keys the map holds and the keys the list holds, so a check can`
            + ` compare the two. Type it last. In the room, skip it unless you are`
            + ` asked how you would test.` },
        ] }),
        flow(`The entry file opens with what was agreed, as a numbered list, then one`
          + ` line per class. Its demo walks those numbered lines in order.`),
        fileBench({ stage: S, file: 'Main.java', notes: [
          { lines: '3-20', text: `The requirements, what is out of scope, and the`
            + ` ledger: each class, its folder and its job in one line.` },
          { lines: '22-46', text: `The demo. Every line prints ${k('keys()')}, so the`
            + ` order is visible after each call.` },
        ] }),
        flow('Compile the folder and run the entry file. This is all of what it prints.'),
        run({ stage: S, file: R('demo.txt'), by: 'Main.java' }),
        p(`Each line of that output answers one numbered requirement. ${k('b')} leaves`,
          `because ${k('a')} was read. The update of ${k('a')} moves it to the hot end`,
          `and evicts nobody. The two refusals close it. The same three calls that`,
          `broke step 6 now behave:`),
        run({ stage: S, file: R('edges.txt'), by: 'lab/u01/drivers/Edges.java', from: 6,
          caption: 'the second part: the finished cache' }),
        decisions({
          title: 'What this code has decided',
          rows: [
            ['What does a miss return?', `${k('null')}, and it moves nothing`,
              `${k('get("zz")')} in the run above`],
            ['Can a value be null?', `No. It is refused, so ${k('null')} only ever means`
              + ` a miss`, `${k('put("c", null)')} in the run above`],
            ['What does a capacity below one do?', 'It is refused before a cache exists',
              `${k('new Cache(0)')} in both runs`],
            ['Does an update count as a use?', 'Yes, and it evicts nobody',
              `${k('put a=10')} in the demo`],
            ['Does a refused put change anything?', 'No',
              'the keys printed after the two refused puts'],
          ],
          where: `More edges, each with its run, are in`
            + ` ${c3('u02', 'edges', 'the edges that decide the round')}. Two traps in`
            + ` the key itself are in ${c3('u04', 'keys', 'keys that change after they go in')}.`,
        }),
        flow(`One file is left. It is a plain holder for what ${k('audit()')} copies`
          + ` out, and like ${k('audit()')} it is typed last.`),
        fileBench({ stage: S, file: 'models/Audit.java', notes: [
          { lines: '7-11', text: `The capacity, the keys the map holds, and the keys`
            + ` the list holds. The next section reads exactly these.` },
        ] }),
        p(`Now step through the finished cache, at capacity ${g(3)}. It asks you`,
          `something before each step that matters. Answer before you press on.`),
        stepper({
          id: 'u01-core',
          caption: 'Nine operations on the finished cache.',
          tracks: [{ label: 'the finished cache', stage: S, rec: R('trace.json'),
            by: 'lab/u01/drivers/Trace.java' }],
          predicts: {
            3: { about: 'get a', keys: 'b',
              q: 'After this read, which key is the coldest?',
              a: 'b. The read lifts a to the hot end, so the order from hot to cold is'
                + ' a, c, b.' },
            4: { about: 'put d=4', keys: 'b',
              q: 'The cache is full and d is new. Which key leaves?',
              a: 'b, the coldest. It leaves before d goes in.' },
            5: { about: 'get b', keys: 'null|miss|nothing',
              q: 'What does this read return, and does the order change?',
              a: 'null, a miss. A miss moves nothing.' },
            6: { about: 'put c=30', keys: 'nobody|no one|none|nothing|no-one',
              q: 'The cache is full. Who leaves on this put?',
              a: 'Nobody. c is already there, so this is an update. It moves c to the'
                + ' hot end.' },
            7: { about: 'put e=5', keys: 'a',
              q: 'e is new and the cache is full. Which key leaves?',
              a: 'a. After the update of c the order from hot to cold was c, d, a.' },
          },
        }),
      ],
    },

    // ============================================================ F
    {
      id: 'sheet', kind: 'foundation', covers: ['S1', 'S7'],
      nofig: 'the checks and their runs are the evidence; the list they check is drawn above',
      question: 'How do you know it is right?',
      short: 'Two invariants and an oracle',
      parts: [
        p(`Two structures hold the same entries. The bug to fear is the two drifting`,
          `apart. So write down what must be true after every operation. Such a`,
          `statement is an ${t('invariant')}. This cache has two so far. ${k('I1')}: the`,
          `map and the list hold the same keys. ${k('I2')}: there are never more`,
          `entries than the capacity. They live on one sheet that every later unit`,
          `adds to. The sheet's folder is named for the program that reads it, an`,
          `${t('oracle')}: a second, simpler version of the same thing, to compare`,
          `against. It comes right after the sheet.`),
        fileBench({ stage: S, file: 'lab/oracle/Invariants.java', notes: [
          { lines: '20-23', text: `${k('I1')}. Same count, same set. The sheet calls the`
            + ` list “the rule”; in this unit the rule is the list.` },
          { lines: '25-26', text: `${k('I2')}.` },
        ] }),
        p(`Here is a wrong cache that is easy to write. The victim is unlinked from the`,
          `list, and the line that tells the map is forgotten. One line.`),
        diffBench({
          broken: { stage: S, file: 'lab/u01/wrong/Cache.java', from: 47, to: 60,
            label: 'wrong: the map is never told' },
          fixed: { stage: S, file: 'services/Cache.java', from: 51, to: 65,
            label: 'finished' },
        }),
        predict({
          id: 'u01-wrong',
          q: `Capacity ${g(2)}. On the wrong cache: put ${k('a')}, put ${k('b')}, put`
            + ` ${k('c')}, then get ${k('a')}. Which call first breaks ${k('I1')}? And`
            + ` what does the last call do?`,
          keys: 'put c|c|third',
          a: `Putting ${k('c')} breaks it: the list drops ${k('a')} and the map keeps`
            + ` it. Then the read finds ${k('a')} in the map, tries to move a node`
            + ` whose links were cleared, and throws.`,
        }),
        run({ stage: S, file: R('wrong.txt'), by: 'lab/u01/drivers/WrongRun.java' }),
        p(`The sheet caught it one call before anything visible went wrong. And the`,
          `crash itself is step 5's cleared links at work: without them the read would`,
          `have quietly re-linked a dead node.`),
        p(`A script like that finds the bug you thought of. For the ones you did not,`,
          `use the oracle: drive the cache and a simpler model with the same calls. Java`,
          `ships the model. A ${t('LinkedHashMap')} in access order, told to drop its eldest`,
          `entry when it grows past the capacity, is a least-recently-used cache in a`,
          `few lines (${c3('u04', 'library', 'the library answer, and when to give it')}).`,
          `The program below drives both with the same random calls, compares every`,
          `answer and the whole order after each one, and reads the sheet.`),
        fileBench({ stage: S, file: 'lab/oracle/RandomOps.java', notes: [
          { lines: '53-78', text: `The run against the model. Every read must agree,`
            + ` and after every call the keys must match in the same order.` },
          { lines: '80-105', text: `The second run switches on everything the stage`
            + ` has. In this unit that is nothing extra; from the next unit on, this`
            + ` is where each new concern is exercised.` },
        ] }),
        flow('Its last line is the one to read.'),
        run({ stage: S, file: R('oracle.txt'), by: 'lab/oracle/RandomOps.java' }),
        p(`${n('29718', S, R('oracle.txt'))} operations, ${n('54000', S, R('oracle.txt'))}`,
          `checks, ${n('0', S, R('oracle.txt'))} failures. What this does not show:`,
          `the seeds are fixed and the keys are few, so it is evidence and not a proof.`,
          `It says nothing about speed, and nothing about two callers at once.`),
        check({
          q: `Why compare the whole order after every call, and not only what the reads`
            + ` return?`,
          a: `A wrong order gives right answers for a while. It only shows when the`
            + ` wrong key is evicted, many calls later. Comparing the order points at`
            + ` the call that caused it. More on this:`
            + ` ${c3('u02', 'testing', 'how you would test a cache')}.`,
        }),
        say(`I keep two invariants: the map and the list hold the same keys, and the`
          + ` size never passes the capacity. I check both after every call of a random`
          + ` run, and I compare the cache with a ${k('LinkedHashMap')} model. That run`
          + ` found no difference.`, { from: 'measured', stage: S, run: R('oracle.txt') }),
      ],
    },

    // ============================================================ G
    {
      id: 'names', kind: 'foundation', covers: ['K01'],
      nofig: 'a table of names; the structures they name are drawn above',
      question: 'Which patterns and principles are in this code?',
      short: 'Patterns and principles',
      parts: [
        p(`You built these before you named them. An interviewer will ask for the`,
          `names, so here they are, each with the code that earned it.`),
        table(['name', 'where in the code', 'the line to say', 'what it bought here',
          'where it is the wrong choice'], [
          ['Sentinel node', `${k('NodeList.head')}`,
            '“One dummy node makes the list a ring, so insert and unlink have no'
            + ' empty-list case.”',
            `Three ${k('if')}-${k('else')} pairs gone between step 4 and step 5; the`
            + ` marked lines are above`,
            'A list you also scan from outside: every walker must know to stop at the'
            + ' dummy'],
          ['Encapsulation', `${k('NodeList')} keeps ${k('head')} private; ${k('Cache')}`
            + ` keeps the map and the list private; a ${k('Node')} never leaves`,
            '“Callers see keys and values. Nobody outside can re-point a link, so the'
            + ' order cannot be broken from outside.”',
            `${k('Cache')} has no line that writes ${k('prev')} or ${k('next')}`,
            'A throwaway script, where a second class is more to type than it saves'],
          ['Iterator', `${k('NodeList.coldFirst()')}`,
            '“The list hands out its order as something you can loop over, without'
            + ' handing out its links.”',
            `${k('keys()')} and ${k('audit()')} each walk the list in one ${k('for')}`
            + ` line`,
            'When the caller needs one node, not a walk: then ask for that node'],
          ['Fail fast', `the first line of the constructor and of ${k('put')}`,
            '“A bad input is refused where it enters, with nothing changed.”',
            'The three calls that broke step 6 are refused in the edges run',
            'When the input is a user typing, and a gentle default serves them better'],
          ['Single responsibility', `${k('NodeList')} orders; ${k('Cache')} decides`,
            '“The list knows links. The cache knows capacity and who leaves.”',
            'The list can be read and tested with no cache at all',
            'Splitting further now: one class per method would be noise'],
        ]),
        defend({
          lead: 'Defend each of these out loud, as if asked “why?”:',
          items: [
            'Why a map and a list, and not a map alone or a list alone.',
            'Why the list is doubly linked.',
            'Why the node holds its own key.',
            'Why one sentinel, and what it removes.',
            'Why put makes room before it stores.',
            'Why a null value is refused.',
            'Why the list is a class of its own.',
          ],
        }),
      ],
    },

    // ============================================================ H
    {
      id: 'rebuild', kind: 'practice', covers: ['K01'],
      nofig: 'a drill; you draw the list yourself as you go',
      question: 'Can you build it from an empty folder?',
      short: 'The rebuild, on a clock',
      parts: [
        p(`First a warm-up. This is the finished ${k('put')} with its deciding lines`,
          `left blank. Fill them from memory.`),
        completion({ stage: S, file: 'services/Cache.java', from: 49, to: 65,
          blank: [52, 53, 54, 55, 59, 63],
          hint: 'Decide, make room, then update or insert.' }),
        p(`Then the real thing. Make the folder ${k('prep/drills/u01')} empty and build`,
          `the cache in it, following the same seven steps you just read. Start from`,
          `the map, and let each piece arrive when you need it. Say the cost of`,
          `${k('get')} and of ${k('put')} out loud before you type each one. You end`,
          `with ${k('models/Node.java')}, ${k('models/NodeList.java')} and`,
          `${k('services/Cache.java')}. Skip ${k('audit()')}: the grader does not use`,
          `it.`),
        cold({
          stage: S,
          grader: 'lab/u01/drill/grade.sh',
          minutes: 40,
          prompt: `Build the least-recently-used cache from an empty folder. Run the`
            + ` grader from the folder ${k('prep/code/stages/' + S)}.`,
          print: [
            'An in-memory cache with a fixed capacity, in Java, from an empty folder.',
            'get(key) returns the value, or null on a miss. put(key, value) stores it.',
            'A put into a full cache first evicts the least recently used entry.',
            'A get, and a put of a key already there, both count as a use.',
            'get and put are O(1). Say why before you write each.',
            'A capacity below 1, a null key and a null value are refused with'
            + ' IllegalArgumentException.',
            'size() returns the number of entries. keys() returns the keys, the one'
            + ' that would be evicted first at the front.',
            'Files: models/Node.java, models/NodeList.java, services/Cache.java.',
            'Grow it: a map; a capacity; an order; nodes; one sentinel; put in its'
            + ' final order; the three files.',
          ],
        }),
        p(`The grader uses only what a caller can use: the constructor, ${k('get')},`,
          `${k('put')}, ${k('size()')} and ${k('keys()')}. Its last check is the same`,
          `comparison with a ${k('LinkedHashMap')} model that the oracle makes. This is`,
          `what it prints for the finished stage:`),
        run({ stage: S, file: R('grade-reference.txt'), by: 'lab/u01/drill/Grade.java' }),
      ],
    },
  ],

  card: {
    one: 'A map to find, a doubly linked list to order, one sentinel so the list has no'
      + ' special cases, and a put that decides before it changes anything.',
    say: 'The map points at a node that is already in the list, so a read and a write'
      + ' are both O(1): one lookup and a fixed number of link writes.',
    carries: 'Node, NodeList and the order of put stay as they are in every later unit.'
      + ' The two invariants and the run against the model are repeated by every stage.',
    reverses: 'Cache holds its list directly here. The next unit takes the choice of'
      + ' victim out of Cache.',
  },
};
