'use strict';
// Unit 2: the eviction rule taken out of unit one's working cache, in eight steps.
// Nothing is shown finished first: the interface, each of its four methods, each rule,
// the factory and the live switch arrive at the step whose run needed them. The
// stage's files come last, as the result.

const {
  c3, t, k, n, g, p, ul, steps, table, fileBench, flow, diffBench, run, stepper,
  predict, check, say, defend, decisions, figure, completion, cold, ladder,
} = require('../dsl');

const S = 'stage-02-rules';
const S1 = 'stage-01-core';
const R = name => 'lab/u02/runs/' + name;
const STEP = (no, file) => `lab/u02/steps/s${no}/${file || 'Cache.java'}`;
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
const cell = (x, y, label, extra) => box(x, y, 64, 40, extra)
  + `<text x="${x + 14}" y="${y + 25}" ${MONO}>${label}</text>`;

// ---------------------------------------------------------------- the drawings

const figBuried = figure({
  caption: 'Unit one\'s cache. Seven of its lines call the list, and between them they'
    + ' are the whole rule: what a use does, what a new entry does, and who leaves.'
    + ' Nothing marks them as a rule; they are lines of get and put like any other.',
  svg: `<svg viewBox="0 0 820 250" role="img" aria-label="A box labelled Cache. Inside
 it, on the left, the map; on the right, the list. Three groups of calls from the
 cache's methods to the list are labelled: a use moves the node to the front; a new
 node is added at the front; the last node leaves.">${ARROW('u2a')}${SVG_G}
${box(20, 20, 780, 210)}
<text x="36" y="46" ${MONO} font-weight="600">Cache</text>
${box(50, 70, 220, 130, 'stroke-dasharray="5 4"')}
<text x="66" y="96" font-size="12" opacity="0.75">get, put, keys, audit</text>
<text x="66" y="128" font-size="12">look the key up in the map</text>
<text x="66" y="150" font-size="12">make room if it is full</text>
<text x="66" y="172" font-size="12">update, or insert</text>
${box(560, 70, 210, 130)}
<text x="576" y="96" ${MONO}>list</text>
<text x="576" y="120" font-size="12" opacity="0.75">a NodeList: the order of use</text>
${[['a use: moveToFront(node)', 100], ['a new entry: addFirst(node)', 140],
    ['who leaves: last(), unlink(victim)', 180]].map(([label, y]) =>
    `<line x1="274" y1="${y}" x2="556" y2="${y}" stroke="currentColor"
 marker-end="url(#u2a)"/><text x="290" y="${y - 7}" font-size="12"
 style="fill: var(--hot)">${label}</text>`).join('')}
</g></svg>`,
});

const figSeam = figure({
  caption: 'The same cache with the rule behind an interface. The cache keeps the map'
    + ' and tells the rule three things that happened; it asks one question back.'
    + ' Which class answers is not the cache\'s business.',
  svg: `<svg viewBox="0 0 860 300" role="img" aria-label="On the left a box, Cache,
 holding capacity, the map and a policy. Four arrows run from it to a box in the
 middle, the interface EvictionPolicy: onInsert, onAccess, onRemove and coldFirst. On
 the right, four boxes that implement the interface: LruPolicy, FifoPolicy, LfuPolicy,
 ClockPolicy.">${ARROW('u2b')}${SVG_G}
${box(20, 40, 210, 200)}
<text x="36" y="66" ${MONO} font-weight="600">Cache</text>
<text x="36" y="94" font-size="12" opacity="0.75">capacity</text>
<text x="36" y="114" font-size="12" opacity="0.75">map: key to node</text>
<text x="36" y="134" font-size="12" opacity="0.75">policy</text>
<text x="36" y="180" font-size="12">says what happened;</text>
<text x="36" y="198" font-size="12">asks who is coldest</text>
${box(400, 40, 200, 200, 'stroke-dasharray="5 4"')}
<text x="414" y="66" ${MONO} font-weight="600">EvictionPolicy</text>
<text x="414" y="84" font-size="11" opacity="0.75">an interface: no code in it</text>
${['onInsert(node)', 'onAccess(node)', 'onRemove(node)', 'coldFirst()'].map((call, i) =>
    `<line x1="234" y1="${112 + i * 34}" x2="396" y2="${112 + i * 34}"
 stroke="currentColor" marker-end="url(#u2b)"/>
<text x="414" y="${116 + i * 34}" ${MONO} font-size="12"
 style="fill: var(--hot)">${call}</text>`).join('')}
${['LruPolicy', 'FifoPolicy', 'LfuPolicy', 'ClockPolicy'].map((name, i) =>
    box(690, 40 + i * 54, 150, 38)
    + `<text x="704" y="${64 + i * 54}" ${MONO} font-size="12">${name}</text>
<line x1="686" y1="${59 + i * 54}" x2="604" y2="${59 + i * 54}" stroke="currentColor"
 stroke-dasharray="4 3" marker-end="url(#u2b)"/>`).join('')}
<text x="612" y="272" font-size="12" opacity="0.75">each implements the interface</text>
</g></svg>`,
});

const figLfu = figure({
  caption: 'Least frequently used, after put a, put b, put c, get a, get a, get b. One'
    + ' list per use count. The victim is the coldest node of the lowest count that'
    + ' has a list, and a number kept beside the map says which count that is.',
  svg: `<svg viewBox="0 0 820 240" role="img" aria-label="Three rows. Row count 1
 holds the node c. Row count 2 holds the node b. Row count 3 holds the node a. An
 arrow labelled lowest count points at row 1, and c is labelled leaves first.">
${ARROW('u2c')}${SVG_G}
<text x="20" y="28" font-size="12" opacity="0.75">a map from count to list</text>
${[['1', 'c'], ['2', 'b'], ['3', 'a']].map(([count, key], i) =>
    box(150, 44 + i * 60, 110, 40, 'stroke-dasharray="5 4"')
    + `<text x="164" y="${69 + i * 60}" ${MONO}>count ${count}</text>
<line x1="264" y1="${64 + i * 60}" x2="336" y2="${64 + i * 60}" stroke="currentColor"
 marker-end="url(#u2c)"/>`
    + cell(340, 44 + i * 60, key)).join('')}
<line x1="60" y1="64" x2="146" y2="64" stroke="currentColor" marker-end="url(#u2c)"/>
<text x="20" y="52" font-size="12" style="fill: var(--hot)">lowest count</text>
<text x="424" y="69" font-size="12" style="fill: var(--cold)">leaves first</text>
<text x="424" y="189" font-size="12" style="fill: var(--hot)">used three times:
 leaves last</text>
<text x="560" y="100" font-size="12" opacity="0.75">a use takes the node out of</text>
<text x="560" y="118" font-size="12" opacity="0.75">its row and puts it at the hot</text>
<text x="560" y="136" font-size="12" opacity="0.75">end of the row one count up</text>
</g></svg>`,
});

const figClock = figure({
  caption: 'CLOCK, as second chance, after put a, put b, put c, get b. The nodes sit in'
    + ' arrival order and the read only set b\'s bit. The sweep starts at the old end:'
    + ' a node with its bit clear is a candidate; a node with its bit set loses the bit'
    + ' and goes to the new end.',
  svg: `<svg viewBox="0 0 820 220" role="img" aria-label="Three nodes in a row, oldest
 on the right: c with bit 0, b with bit 1, a with bit 0. An arrow labelled the sweep
 starts here points at a. A curved arrow shows b, whose bit is set, going to the new
 end on the left with its bit cleared.">${ARROW('u2d')}${SVG_G}
<text x="120" y="30" font-size="12" style="fill: var(--hot)">the new end</text>
<text x="560" y="30" font-size="12" style="fill: var(--cold)">the old end</text>
${[['c', '0'], ['b', '1'], ['a', '0']].map(([key, bit], i) =>
    box(240 + i * 130, 60, 100, 50, bit === '1' ? 'stroke-width="2.5"' : '')
    + `<text x="${256 + i * 130}" y="82" ${MONO}>${key}</text>
<text x="${256 + i * 130}" y="100" font-size="11" opacity="0.75">bit ${bit}</text>`)
    .join('')}
<line x1="700" y1="85" x2="606" y2="85" stroke="currentColor" marker-end="url(#u2d)"/>
<text x="640" y="72" font-size="12" style="fill: var(--cold)">the sweep starts here</text>
<path d="M 420 114 C 420 190, 170 190, 170 100" fill="none" stroke="currentColor"
 stroke-dasharray="4 3" marker-end="url(#u2d)"/>
<text x="200" y="204" font-size="12" opacity="0.75">b is passed by: its bit is cleared
 and it goes to the new end</text>
</g></svg>`,
});

const figSwitch = figure({
  caption: 'A switch on a live cache. The cache asks the old rule for every node,'
    + ' coldest first, then tells the new rule about each one in that order as if it'
    + ' had just arrived. The map is not touched, so no caller sees an entry move.',
  svg: `<svg viewBox="0 0 860 220" role="img" aria-label="On the left the old rule,
 LRU, holding b, c, a from coldest to hottest. An arrow labelled coldFirst leads to a
 plain list in the middle: b, c, a. An arrow labelled onInsert, three times, leads to
 the new rule on the right, LFU, holding b, c, a at count 1.">${ARROW('u2e')}${SVG_G}
${box(20, 50, 230, 110)}
<text x="34" y="74" ${MONO} font-weight="600">the old rule: LRU</text>
${['b', 'c', 'a'].map((key, i) => cell(34 + i * 70, 96, key)).join('')}
<text x="34" y="182" font-size="12" style="fill: var(--cold)">coldest first</text>
<line x1="254" y1="116" x2="326" y2="116" stroke="currentColor"
 marker-end="url(#u2e)"/>
<text x="256" y="104" ${MONO} font-size="11">coldFirst()</text>
${box(330, 70, 190, 80, 'stroke-dasharray="5 4"')}
<text x="344" y="94" font-size="12" opacity="0.75">a plain list, copied</text>
<text x="344" y="126" ${MONO}>b, c, a</text>
<line x1="524" y1="116" x2="606" y2="116" stroke="currentColor"
 marker-end="url(#u2e)"/>
<text x="524" y="104" ${MONO} font-size="11">onInsert x3</text>
${box(610, 50, 230, 110)}
<text x="624" y="74" ${MONO} font-weight="600">the new rule: LFU</text>
${['b', 'c', 'a'].map((key, i) => cell(624 + i * 70, 96, key + ':1')).join('')}
<text x="624" y="182" font-size="12" opacity="0.75">same order, every count 1</text>
</g></svg>`,
});

// ---------------------------------------------------------------- the page

module.exports = {
  repMinutes: 30,
  lede: `You hold the cache of unit one: a map, a list, and least recently used written
straight into ${k('get')} and ${k('put')}. An interviewer now says "make it LFU", or
"let me choose the rule", or "change the rule while it runs". Eight small steps take
the rule out of the working cache and put four rules behind one interface. Every step
is a program that was run, every name arrives at the step that needed it, and the
stage's files come last.`,

  sections: [
    // ------------------------------------------------------------------ 1
    {
      id: 'buried', kind: 'mechanism', covers: ['K02', 'V1.01', 'V1.03'],
      short: 'A second rule is asked for',
      question: 'Where is the rule in unit one\'s cache, and what does a second one cost?',
      parts: [
        p(`Unit one's cache evicts the ${t('least recently used')} entry. That choice`
          + ` is an eviction rule: the answer to "the cache is full, who`
          + ` leaves?". There are others. The smallest is ${t('first in, first out')},`
          + ` FIFO: the entry that ARRIVED longest ago leaves, however recently it`
          + ` was read.`),
        figBuried,
        { part: 'step1', title: 'Step 1: FIFO, the only way unit one\'s cache allows',
          html:
          p(`Start from the cache as unit one left it. Where would you change it to`
            + ` get FIFO? Under FIFO a use does not change the order. So the two`
            + ` lines that move a used node to the front must go, one in`
            + ` ${k('get')} and one in ${k('put')}.`)
          + predict({ id: 'p-s1',
            q: `You may not break the cache that exists: other code uses it as LRU.`
              + ` With the rule written inside ${k('get')} and ${k('put')}, how do`
              + ` you offer FIFO as well?`,
            keys: 'copy|second|another|new class|duplicate',
            a: `A second class. Copy ${k('Cache')}, call it ${k('FifoCache')}, and`
              + ` delete the two lines. Or put an ${k('if')} on a rule name in`
              + ` front of each of the seven lines that touch the list, and add an`
              + ` arm to every one of them for every rule after that.` })
          + diffBench({
            broken: { stage: S, file: STEP(1), from: 30, to: 37, word: 'the cache',
              label: 'unit one\'s get' },
            fixed: { stage: S, file: STEP(1, 'FifoCache.java'), from: 30, to: 36,
              word: 'the copy', label: 'the copy\'s get' } })
          + flow(`And the second half of ${k('put')}, where an update used to`
            + ` count as a use:`)
          + diffBench({
            broken: { stage: S, file: STEP(1), from: 56, to: 70, word: 'the cache',
              label: 'unit one\'s put' },
            fixed: { stage: S, file: STEP(1, 'FifoCache.java'), from: 55, to: 68,
              word: 'the copy', label: 'the copy\'s put' } })
          + predict({ id: 'p-s1b',
            q: `Capacity ${g(2)}, both classes: put ${k('a')}, put ${k('b')}, get`
              + ` ${k('a')}, put ${k('c')}. What does ${k('keys()')} hold at the`
              + ` end in each?`,
            keys: 'a, c|b, c',
            a: `Unit one's cache: ${k('[a, c]')}; the read saved ${k('a')} and`
              + ` ${k('b')} left. The copy: ${k('[b, c]')}; ${k('a')} was first`
              + ` in, so it left, read or not.` })
          + predict({ id: 'p-s1c',
            q: `The copy is a whole second class. Roughly how much of it is new,`
              + ` and how much is the first class typed again?`,
            keys: 'nothing|none|all|same|two',
            a: `None of it is new. Two lines were removed, two were renamed, and`
              + ` every other line is the first class again.` })
          + p(`A program ran both and then counted the two source files:`)
          + stepRun(1)
          + p(`The copy works: after the same four operations it holds ${k('b')}`
            + ` and ${k('c')}, because the read of ${k('a')} saved nothing. And`
            + ` it cost ${n('79', S, R('s1.txt'))} lines of the same text to drop`
            + ` ${n('2', S, R('s1.txt'))}. A fix to ${k('put')} now has to be made`
            + ` twice, and a third rule makes it three times.`)
          + check({
            q: `The copy deleted two lines. Which other lines of the cache would a`
              + ` rule that counts how often each entry is used have to change?`,
            a: `All of the lines that touch the list. A new entry would not simply`
              + ` go to the front; a use would raise a count; and the victim would`
              + ` not be the last node of one list. Unit one's cache has seven such`
              + ` lines and one field. FIFO only looked cheap because it reuses`
              + ` five of the seven.` })
          + say(`The rule is not a thing in unit one's cache; it is spread over`
            + ` the lines of get and put that touch the list. A second rule means a`
            + ` second copy of the class: ${n('79', S, R('s1.txt'))} lines repeated`
            + ` to drop ${n('2', S, R('s1.txt'))}.`,
          { from: 'measured', stage: S, run: R('s1.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 2
    {
      id: 'seam', kind: 'mechanism', covers: ['K02', 'V1.00'],
      short: 'The lines become calls',
      question: 'What does the cache have to tell a rule, and what does it ask back?',
      parts: [
        { part: 'step2', title: 'Step 2: each line that touched the list, as a sentence',
          html:
          p(`Read the seven lines of unit one's cache that call the list, and for`
            + ` each ask what the cache is SAYING, without the word "list". A rule`
            + ` that keeps counts, or a ring, or two queues, must be able to hear`
            + ` the same sentence.`)
          + table(['the line in unit one\'s cache', 'what the cache is saying',
            'so the rule needs'], [
            [`${k('list.addFirst(node)')} in ${k('put')}`,
              `"this node just entered"`, k('onInsert(node)')],
            [`${k('list.moveToFront(node)')} in ${k('get')}, and again in`
              + ` ${k('put')} for an update`,
              `"this node was just used"`, k('onAccess(node)')],
            [`${k('list.unlink(victim)')} in ${k('put')}`,
              `"this node has left; forget it"`, k('onRemove(node)')],
            [`${k('list.last()')} in ${k('put')}; ${k('list.coldFirst()')} in`
              + ` ${k('keys')} and ${k('audit')}`,
              `"which node would you evict first?" and "all of them, in that`
              + ` order"`, k('coldFirst()')],
          ])
          + p(`Four sentences, so four methods. Three are things the cache TELLS`
            + ` the rule; one is the question it ASKS. A set of methods with no code`
            + ` behind them is an ${t('interface')}, and the place where one part`
            + ` of a design can be swapped for another without touching the rest is`
            + ` called a ${t('seam')}. The object behind this one gets the name`
            + ` the libraries use for it, a ${t('policy')}: the eviction policy.`)
          + predict({ id: 'p-s2a',
            q: `The cache could hand the rule the KEY (${k('onAccess(key)')}) or`
              + ` the NODE (${k('onAccess(node)')}). The node already has`
              + ` ${k('prev')} and ${k('next')}. What would a rule have to keep`
              + ` for itself if it were handed only the key?`,
            keys: 'map|lookup|own node|second',
            a: `Its own map from key to its own node, so it could find the place`
              + ` in its order. That is a second lookup on every hit and a second`
              + ` node class. Handed the node, the rule links the cache's own node`
              + ` through the node's own two fields and needs no map at all.` })
          + fileBench({ stage: S, file: STEP(2, 'EvictionPolicy.java'), notes: [
            { lines: '12-13', text: `From ${k('list.addFirst(node)')}.` },
            { lines: '15-16', text: `From the two ${k('list.moveToFront(node)')}`
              + ` lines: a read and an update are the same sentence.` },
            { lines: '18-19', text: `From ${k('list.unlink(victim)')}. "For any`
              + ` reason": today the only reason is an eviction.` },
            { lines: '21-22', text: `From ${k('list.last()')} and`
              + ` ${k('list.coldFirst()')}. One method serves both: the victim is`
              + ` the first node it hands out. The rule offers; it does not remove`
              + ` anything.` },
          ] })
          + flow(`The interface says nothing about a list. The class that keeps`
            + ` unit one's behaviour does, and it is unit one's seven calls with`
            + ` nothing added:`)
          + fileBench({ stage: S, file: STEP(2, 'LruPolicy.java'), notes: [
            { lines: '11-11', text: `The ${k('NodeList')} that was a field of`
              + ` ${k('Cache')}. It moved here; the class itself is unit one's,`
              + ` untouched.` },
            { lines: '13-23', text: `Each sentence, said to the list in unit`
              + ` one's words. Each is constant time, as it was.` },
            { lines: '25-27', text: `The list already knew how to answer.` },
          ] })
          + flow(`Now the cache. Each line that named the list names the rule`
            + ` instead. Left: unit one's cache. Right: this step's. First the`
            + ` field:`)
          + diffBench({
            broken: { stage: S, file: STEP(1), from: 16, to: 19, word: 'before',
              label: 'unit one: the fields' },
            fixed: { stage: S, file: STEP(2), from: 16, to: 19, word: 'after',
              label: 'step 2: the fields' } })
          + flow(`The read: "this node was used".`)
          + diffBench({
            broken: { stage: S, file: STEP(1), from: 30, to: 37, word: 'before',
              label: 'unit one: get' },
            fixed: { stage: S, file: STEP(2), from: 30, to: 37, word: 'after',
              label: 'step 2: get' } })
          + flow(`The write. Four of its lines speak to the rule: ask for the`
            + ` coldest, say it left, say a node was used, say a node entered.`)
          + diffBench({
            broken: { stage: S, file: STEP(1), from: 56, to: 70, word: 'before',
              label: 'unit one: put' },
            fixed: { stage: S, file: STEP(2), from: 56, to: 70, word: 'after',
              label: 'step 2: put' } })
          + p(`Two more lines change the same way, one in ${k('keys()')} and one`
            + ` in the test hook ${k('audit()')}: each walked`
            + ` ${k('list.coldFirst()')} and now walks ${k('policy.coldFirst()')}.`
            + ` The import of ${k('NodeList')} went too: the cache no longer knows`
            + ` there is a list. Nothing else in the file moved. The whole file,`
            + ` with these lines marked from the recorded diff, is in the section`
            + ` on what you hand over.`)
          + predict({ id: 'p-s2b',
            q: `The eviction used to read ${k('list.last()')}. It now reads`
              + ` ${k('policy.coldFirst().iterator().next()')}. An interface with`
              + ` a method ${k('evict()')} that removes and returns the victim`
              + ` would be shorter. What can the cache do with candidates that it`
              + ` cannot do with ${k('evict()')}?`,
            keys: 'skip|decide|before|more than one|pinned',
            a: `Look before anything is removed. With candidates the cache can`
              + ` walk past one that must not leave, take two for one large value,`
              + ` or find that the put cannot go ahead and remove nothing. With`
              + ` ${k('evict()')} the node is gone before the cache has decided.`
              + ` None of that is needed in this stage; the cost of asking it this`
              + ` way now is one longer line.` })
          + p(`Did anything a caller sees move? The same random operations went`
            + ` to unit one's cache and to this one, and a program compared every`
            + ` answer:`)
          + stepRun(2)
          + figSeam
          + check({
            q: `${k('onAccess')} is called for a read and for an update. Why one`
              + ` method and not ${k('onRead')} and ${k('onWrite')}?`,
            a: `Because unit one's cache already treated them as one thing: both`
              + ` were ${k('list.moveToFront(node)')}. No rule in this stage tells`
              + ` them apart. Two methods would be a guess about a rule nobody has`
              + ` asked for; if one arrives, a method can be added then.` })
          + say(`The cache tells the rule three things, a node entered, was used,`
            + ` left, and asks one, who is coldest. ${n('8', S, R('s2.txt'))} lines`
            + ` of the cache were rewritten and no caller can tell:`
            + ` ${n('10000', S, R('s2.txt'))} random operations gave the same`
            + ` answers before and after.`,
          { from: 'measured', stage: S, run: R('s2.txt') })
          + p(`The same seam at more length, with the invariant it must keep:`
            + ` ${c3('u05', 'seam', 'the cache stops deciding who leaves')} and`
            + ` ${c3('u05', 'invariant', 'what the seam must never break')}.`) },

        { part: 'step3', title: 'Step 3: the rule is handed in',
          html:
          p(`Step 2's cache builds its own ${k('LruPolicy')}. The seam exists but`
            + ` nobody outside can use it. A caller who tries to choose:`)
          + fileBench({ stage: S, file: 'lab/u02/steps/s3need/Use.java', notes: [
            { lines: '13-14', text: `A capacity and a rule. Step 2's cache has no`
              + ` constructor that takes both.` },
          ] })
          + flow(`Compiled against step 2, the compiler answers:`)
          + run({ stage: S, file: R('need-s3.txt'),
            by: 'lab/u02/steps/s3need/Use.java', from: 1, to: 6 })
          + p(`So the cache gets a second constructor that takes the rule. The`
            + ` first one stays, and now calls the second with an`
            + ` ${k('LruPolicy')}: every program written against unit one's cache`
            + ` still compiles and still gets least recently used.`)
          + fileBench({ stage: S, file: STEP(3), notes: [
            { lines: '21-21', text: `The field no longer builds its own rule.` },
            { lines: '23-25', text: `Unit one's constructor, kept. Its body is one`
              + ` line: the default rule.` },
            { lines: '27-33', text: `New. The capacity check moved here, so both`
              + ` constructors refuse a capacity below one.` },
          ] })
          + predict({ id: 'p-s3',
            q: `Capacity ${g(2)}. The cache is handed a rule that writes down every`
              + ` call it gets. Then: ${k('put a')}, ${k('put b')}, ${k('get a')},`
              + ` ${k('get z')} (a miss), ${k('put a=10')}, ${k('put c')}. Which`
              + ` calls does ${k('put c')} make, in order? And what does the miss`
              + ` tell the rule?`,
            keys: 'coldFirst|onRemove|nothing',
            a: `${k('coldFirst()')}, then ${k('onRemove(b)')}, then`
              + ` ${k('onInsert(c)')}: ask, remove, insert. The miss tells the rule`
              + ` nothing at all; there is no node to speak of.` })
          + stepRun(3)
          + say(`The cache takes its rule as a constructor argument and keeps the`
            + ` one-argument constructor, which defaults to least recently used.`
            + ` Existing callers do not change.`, { from: 'kit practice' }) },
      ],
    },

    // ------------------------------------------------------------------ 3
    {
      id: 'fifo', kind: 'mechanism', covers: ['V1.03'],
      short: 'FIFO, as one small file',
      nofig: 'the rule is the list of unit one with one method left empty; the'
        + ' stepper further down draws its state beside the other three',
      question: 'What does the smallest second rule not do?',
      parts: [
        { part: 'step4', title: 'Step 4: first in, first out',
          html:
          p(`Step 1 needed a second cache class for FIFO. Now it needs a class`
            + ` that implements four methods. Say its costs before typing it: every`
            + ` method constant time, the same list as LRU.`)
          + predict({ id: 'p-s4a',
            q: `FIFO keeps arrival order. Of the four methods, which one has an`
              + ` EMPTY body?`,
            keys: 'onAccess|access',
            a: `${k('onAccess')}. A use changes nothing about when the entry`
              + ` arrived. The method must still exist, because the cache calls it`
              + ` on every hit.` })
          + fileBench({ stage: S, file: STEP(4, 'FifoPolicy.java'), notes: [
            { lines: '11-13', text: `A new node joins at the new end.` },
            { lines: '15-16', text: `The whole difference from LRU: nothing.` },
            { lines: '18-24', text: `As in LRU. The oldest node is at the cold`
              + ` end.` },
          ] })
          + predict({ id: 'p-s4b',
            q: `Capacity ${g(2)}, one ${k('Cache')} class, two rules: put`
              + ` ${k('a')}, put ${k('b')}, get ${k('a')}, put ${k('c')}. Write`
              + ` ${k('keys()')} after the read for each rule, and who leaves.`,
            keys: 'b, a|a, b|b|a',
            a: `LRU: ${k('[b, a]')} after the read, and ${k('b')} leaves. FIFO:`
              + ` ${k('[a, b]')}, unmoved, and ${k('a')} leaves although it was`
              + ` just read.` })
          + stepRun(4)
          + predict({ id: 'p-s4c',
            q: `How many lines of ${k('Cache')} changed between step 3 and this`
              + ` step, to get a second rule?`,
            keys: 'none|zero|0|no',
            a: `None. The run above uses step 3's ${k('Cache')} for both columns.`
              + ` Step 1 needed a second cache class; this needed a class of four`
              + ` short methods.` })
          + check({
            q: `When is FIFO the RIGHT rule, given that it ignores every read?`,
            a: `When reads say nothing about the future: entries that are each`
              + ` wanted for a short while after they arrive and then never again,`
              + ` such as recent messages. And when a read must be as cheap as`
              + ` possible, because FIFO's read writes nothing at all. Whether it`
              + ` wins on a given workload is a measurement, not an opinion.` })
          + decisions({
            title: 'What FIFO has decided',
            rows: [
              [`Does a read count as a use?`, `No. Under FIFO nothing counts as a`
                + ` use.`, `step 4's run: ${k('keys()')} after ${k('get a')}`],
              [`Does writing a key that is already there count?`, `No. The value`
                + ` is replaced and the entry keeps its place in line.`,
                `the grader's third check, in the last section`],
            ],
            where: `The rules that come for free once the seam exists, most`
              + ` recently used and random among them:`
              + ` ${c3('u06', 'family', 'the rules that fall out of the seam')}.`,
          })
          + say(`FIFO is the same list with onAccess left empty. One file, and`
            + ` the cache class did not change: in the run LRU evicted`
            + ` ${k('b')} and FIFO evicted ${k('a')} from the same`
            + ` ${k('Cache')}.`,
          { from: 'measured', stage: S, run: R('s4.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 4
    {
      id: 'lfu', kind: 'mechanism', covers: ['V1.02', 'K02'],
      short: 'LFU: a list per count',
      question: 'How does "least often used" stay constant time?',
      parts: [
        { part: 'step5', title: 'Step 5: the entry used least often',
          html:
          p(`${t('least frequently used', 'Least frequently used')}, LFU: the entry`
            + ` used the FEWEST times leaves. Among entries used equally often, the`
            + ` one used longest ago leaves. This is the follow-up asked most`
            + ` often after the core.`)
          + say(`"Now make it LFU" is the most frequent change of requirement in`
            + ` the newer question-bank rows for this problem.`,
          { from: 'sourced', source: 'research/DELTA.md' })
          + p(`Grow it from what the rule is handed.`)
          + steps([
            `The rule must know how often each node was used. It is handed the`
              + ` node, so the count goes ON the node: a field, ${k('freq')}.`,
            `The victim is the node with the lowest count. Looking at every node`
              + ` to find it is linear in the size of the cache, on every`
              + ` eviction. Requirement four says constant time.`,
            `So keep the nodes grouped by count: a map from a count to a list of`
              + ` the nodes that have it. A use takes the node out of its list and`
              + ` puts it in the list one count up. Both are constant time, and`
              + ` unit one's ${k('NodeList')} already does them.`,
            `Each of those lists is in order of use, hottest first, exactly like`
              + ` LRU's one list. So the tie inside a count is settled for free: the`
              + ` coldest node of the list.`,
            `Which list is the lowest? Searching the map's keys is linear in the`
              + ` number of counts. Keep one number instead, the lowest count,`
              + ` ${k('minFreq')}, and keep it right as nodes move.`,
          ])
          + figLfu
          + predict({ id: 'p-s5a',
            q: `A node at the lowest count is used. It leaves its list and that`
              + ` list is now EMPTY. What must happen to ${k('minFreq')}, and what`
              + ` does the rule have to ask the list to know?`,
            keys: 'empty|isEmpty|plus one|up',
            a: `It goes up by one: the node is about to join the next list, so`
              + ` that list exists and is now the lowest. To know, the rule asks`
              + ` the list whether it is empty. Unit one's ${k('NodeList')} cannot`
              + ` answer that.` })
          + p(`Type the rule against unit one's ${k('Node')} and`
            + ` ${k('NodeList')}, as they stand, and compile. The compiler lists`
            + ` what LFU needs that unit one never did:`)
          + run({ stage: S, file: R('need-s5.txt'),
            by: 'lab/u02/steps/s5/LfuPolicy.java', from: 1, to: 4,
            caption: 'the first of the errors about the count' })
          + flow(`Five more like it follow, all about ${k('freq')}. One is about`
            + ` something else:`)
          + run({ stage: S, file: R('need-s5.txt'),
            by: 'lab/u02/steps/s5/LfuPolicy.java', from: 33, to: 36,
            caption: 'the one about the list' })
          + flow(`And the end of what the compiler said:`)
          + run({ stage: S, file: R('need-s5.txt'),
            by: 'lab/u02/steps/s5/LfuPolicy.java', from: 57, to: 58,
            caption: 'the count of errors, and the verdict' })
          + p(`Two things are missing: a field ${k('freq')} on the node, and`
            + ` ${k('isEmpty()')} on the list. The field is one line. For`
            + ` ${k('isEmpty()')} the list needs to know how many nodes it holds,`
            + ` so it gets a counter, raised in ${k('addFirst')} and lowered in`
            + ` ${k('unlink')}, and ${k('size()')} beside it. Unit one left the`
            + ` counter out because nothing asked; LFU asks. With those in the`
            + ` models, the rule compiles:`)
          + fileBench({ stage: S, file: STEP(5, 'LfuPolicy.java'), notes: [
            { lines: '19-20', text: `The map from count to list, and the lowest`
              + ` count.` },
            { lines: '22-26', text: `A new node has been used once. Its list is`
              + ` count one, so one is now the lowest count whatever it was.` },
            { lines: '28-32', text: `A use: out of its list, count up, into the`
              + ` next list at the hot end. Constant time: one map lookup each`
              + ` side and eight link writes.` },
            { lines: '34-36', text: `A removal: out of its list. The count on the`
              + ` node is left as it is; ${k('onInsert')} resets it if the node is`
              + ` ever handed to a rule again.` },
            { lines: '38-40', text: `The list for a count, made the first time`
              + ` that count is reached.` },
            { lines: '49-55', text: `Where ${k('isEmpty()')} is asked. An empty`
              + ` list is dropped from the map. If it was the lowest, the lowest`
              + ` moves up by one. After a use that is exact. After a removal it`
              + ` is a guess: the next count up may have no list.` },
            { lines: '63-68', text: `The cheap path: the lowest count's list,`
              + ` coldest first. An eviction reads one node from it.` },
            { lines: '70-81', text: `The check on the guess, and the long walk.`
              + ` Only when the lowest list is used up, or was never there, are`
              + ` the counts sorted, once, and walked in order. ${k('keys()')}`
              + ` takes this path; an eviction after a put almost never does.` },
          ] })
          + predict({ id: 'p-s5b',
            q: `Capacity ${g(3)}: put ${k('a')}, ${k('b')}, ${k('c')}; get`
              + ` ${k('a')} twice, get ${k('b')} once. Then put ${k('d')}, then put`
              + ` ${k('e')}. Who leaves on each put?`,
            keys: 'c|d',
            a: `${k('c')}, used once. Then ${k('d')}: it arrived a moment ago`
              + ` with a count of one, and one is the lowest count there is. A new`
              + ` entry is always the next to leave under LFU unless it is used`
              + ` first.` })
          + predict({ id: 'p-s5c',
            q: `A tie. Put ${k('a')}, ${k('b')}, ${k('c')}; then get ${k('b')},`
              + ` get ${k('a')}, get ${k('c')}. All three have been used twice.`
              + ` Put ${k('d')}: who leaves, the one that ARRIVED first or the one`
              + ` USED longest ago?`,
            keys: 'b',
            a: `${k('b')}, the one used longest ago. ${k('a')} arrived first, but`
              + ` the list for count two is in order of use, and ${k('b')} joined`
              + ` it first.` })
          + stepRun(5)
          + p(`The last block drives the rule with no cache around it, to reach`
            + ` the guess. In this stage the cache only removes a node when it is`
            + ` about to insert another, and the insert sets the lowest count back`
            + ` to one, so the guess is never left standing. A later unit removes`
            + ` entries for other reasons, and the check in ${k('coldFirst()')}`
            + ` is what keeps that safe.`)
          + check({
            q: `LFU's weakness is in the run above. What is it, and what would an`
              + ` interviewer ask next?`,
            a: `An entry used many times long ago keeps its count and cannot be`
              + ` pushed out, while every new entry leaves before it has a chance:`
              + ` ${k('d')} came last and left first. The next question is "how do`
              + ` you let old counts fade?" The answer is to age the counts, and it`
              + ` is not built here:`
              + ` ${c3('u08', 'counting', 'counting uses in constant time')} and`
              + ` ${c3('u18', 'counter', 'a counter that is not exact')}.` })
          + decisions({
            title: 'What LFU has decided',
            rows: [
              [`What is a new entry's count?`, `One.`, `step 5's run: ${k('d')}`
                + ` left before ${k('b')}`],
              [`Does an update count as a use?`, `Yes: the cache calls`
                + ` ${k('onAccess')} for it, as for a read.`, `step 3's run:`
                + ` ${k('put a=10')} told the rule ${k('onAccess(a)')}`],
              [`Who leaves among equal counts?`, `The one used longest ago, not`
                + ` the one that arrived first.`, `step 5's run, the tie`],
            ],
            where: `The lowest count and how it moves, at more length:`
              + ` ${c3('u08', 'minfreq', 'the lowest count, kept as a number')}.`,
          })
          + say(`LFU is a map from use count to a list of nodes, plus the lowest`
            + ` count as a number. A use moves the node up one list; the victim is`
            + ` the coldest node of the lowest list. All constant time. Its`
            + ` weakness: a new entry leaves first, as ${k('d')} did in the run.`,
          { from: 'measured', stage: S, run: R('s5.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 5
    {
      id: 'clock', kind: 'mechanism', covers: ['V1.04'],
      short: 'CLOCK: a read sets a bit',
      question: 'What if a read is not allowed to move anything?',
      parts: [
        { part: 'step6', title: 'Step 6: a read that only sets a bit',
          html:
          p(`Under LRU every read rewrites eight links of a shared list. That is`
            + ` cheap for one thread. When many threads read at once, each read is`
            + ` a WRITE to the same list, and they queue for it; a later unit`
            + ` measures that. ${t('CLOCK')} is the rule built to avoid it: a read`
            + ` sets one bit on the node and touches nothing else.`)
          + steps([
            `Nodes sit in arrival order, as in FIFO.`,
            `A use sets the node's bit, ${k('referenced')}. No link is written.`,
            `To find a victim, a ${t('sweep')} starts at the old end. A node`
              + ` whose bit is CLEAR is the candidate.`,
            `A node whose bit is SET was read since the sweep last passed it. It`
              + ` gets a ${t('second chance')}: the bit is cleared, the node goes to`
              + ` the new end, and the sweep moves on.`,
          ])
          + p(`The textbook draws this as a clock face with a hand that stops`
            + ` where it last was. Here the hand is the cursor of the sweep and it`
            + ` starts from the old end each time; moving a spared node to the new`
            + ` end does the work of the hand walking past it.`)
          + figClock
          + p(`Against unit one's models the compiler again names what is`
            + ` missing: the bit on the node, and the list's ${k('size()')}, which`
            + ` the sweep uses to know when to stop.`)
          + run({ stage: S, file: R('need-s6.txt'),
            by: 'lab/u02/steps/s6/ClockPolicy.java', from: 17, to: 20,
            caption: 'the one error that is not about the bit' })
          + flow(`The other four are about ${k('referenced')}:`)
          + run({ stage: S, file: R('need-s6.txt'),
            by: 'lab/u02/steps/s6/ClockPolicy.java', from: 41, to: 42,
            caption: 'the count of errors, and the verdict' })
          + predict({ id: 'p-s6c',
            q: `The sweep reads a node, finds its bit set, and is about to move`
              + ` that node to the new end of the ring. What must it do BEFORE the`
              + ` move, or lose its place?`,
            keys: 'next|cursor|hotter|remember|step',
            a: `Step its cursor on to the next node. Once the node has moved to`
              + ` the new end, "the node after it" is nothing: the sweep would`
              + ` stop one node in.` })
          + flow(`With ${k('referenced')} on the node and ${k('size()')} on the`
            + ` list, the rule compiles:`)
          + fileBench({ stage: S, file: STEP(6, 'ClockPolicy.java'), notes: [
            { lines: '22-25', text: `A new node starts with its bit clear and`
              + ` joins at the new end.` },
            { lines: '27-29', text: `The whole of a read: one assignment. Constant`
              + ` time, and no shared link is written.` },
            { lines: '35-40', text: `The sweep is the iterator of`
              + ` ${k('coldFirst()')}. It starts at the old end. The step budget is`
              + ` two laps: on the first lap every set bit is cleared, so the`
              + ` second lap finds every bit clear.` },
            { lines: '42-55', text: `One turn of the sweep. Read the node, step`
              + ` the cursor on BEFORE moving anything. Bit clear: this node is`
              + ` ready to hand out. Bit set: clear it and move the node to the`
              + ` new end. These lines WRITE, and they run when someone only asks`
              + ` to look.` },
            { lines: '57-62', text: `Hands out the node that is ready.` },
          ] })
          + predict({ id: 'p-s6a',
            q: `The cost of finding one victim: how many nodes can the sweep pass`
              + ` before it finds a clear bit, at worst? And why is that not as`
              + ` bad as it sounds?`,
            keys: 'all|every|n|whole',
            a: `All of them, when every bit is set: it clears each one and comes`
              + ` round. But each node it passes is one whose bit a read had set,`
              + ` so every step of the sweep was paid for by an earlier read. Over`
              + ` a long run that is a constant amount of work per operation.` })
          + p(`Now the price. ${k('keys()')} asks the rule for every node, coldest`
            + ` first. Under LRU that is a walk. Under CLOCK it is a full sweep.`)
          + predict({ id: 'p-s6b',
            q: `Capacity ${g(3)}: put ${k('a')}, ${k('b')}, ${k('c')}; get`
              + ` ${k('b')}. Two caches, the same so far. One of them is asked for`
              + ` ${k('keys()')}; the other is not. Then both get put ${k('d')},`
              + ` put ${k('e')}, put ${k('f')}. Do they evict the same three`
              + ` entries?`,
            keys: 'no|differ|different',
            a: `No. The look cleared ${k('b')}'s bit, which was its second chance.`
              + ` The cache that was never looked at still has ${k('b')} at the`
              + ` end; the one that was looked at has evicted it.` })
          + stepRun(6)
          + check({
            q: `An interviewer says: "A method called keys() that changes what`
              + ` gets evicted is a bug." What do you say?`,
            a: `That it is the rule's price, and it is owned. CLOCK is defined`
              + ` by its sweep; a sweep that does not clear bits would hand out`
              + ` the same order every time and never give a second chance. The`
              + ` cache could keep a separate read-only walk for ${k('keys()')},`
              + ` at the cost of a fifth method on every rule. This design keeps`
              + ` four and says so.` })
          + say(`CLOCK keeps arrival order and one bit per entry. A read sets the`
            + ` bit and moves nothing; the sweep clears set bits and takes the`
            + ` first clear one. The price is that looking is a sweep too: one`
            + ` call to keys() changed the victims from ${k('[a, c, d]')} to`
            + ` ${k('[a, c, b]')}.`,
          { from: 'measured', stage: S, run: R('s6.txt') })
          + p(`The rule and its cousin that needs no moves at all:`
            + ` ${c3('u13', 'clock', 'a hit that sets a bit')} and`
            + ` ${c3('u13', 'sieve', 'SIEVE')}.`) },
      ],
    },

    // ------------------------------------------------------------------ 6
    {
      id: 'live', kind: 'mechanism', covers: ['V1.05', 'K02'],
      short: 'By name, and switched live',
      question: 'How is a rule chosen by its name, and changed on a running cache?',
      parts: [
        { part: 'step7', title: 'Step 7: a rule by its name',
          html:
          p(`A caller who wants LFU writes ${k('new LfuPolicy<>()')}. That is`
            + ` fine in code. But the choice often arrives as TEXT: a setting, a`
            + ` command, the interviewer typing ${k('"LFU"')} into your demo.`
            + ` Then some piece of code must turn a name into an object, and if`
            + ` every caller writes its own ${k('if')} chain, a fifth rule means`
            + ` finding all of them.`)
          + p(`One class that knows which names exist:`)
          + fileBench({ stage: S, file: STEP(7, 'Policies.java'), notes: [
            { lines: '14-15', text: `Nobody makes one of these. It only holds a`
              + ` static method.` },
            { lines: '17-22', text: `Upper-cased first, so ${k('"lfu"')} works.`
              + ` One line per rule: a new rule is its own file and one line`
              + ` here.` },
            { lines: '23-24', text: `A name that is not a rule is refused, loudly,`
              + ` with the name in the message. The alternative, a silent default,`
              + ` hides a typing mistake for ever.` },
          ] })
          + predict({ id: 'p-s7',
            q: `Five names are asked for: ${k('"LRU"')}, ${k('"LFU"')},`
              + ` ${k('"FIFO"')}, ${k('"CLOCK"')} and ${k('"lfu"')}; then`
              + ` ${k('"NEWEST"')}. Which of the six give a rule?`,
            keys: 'five|5|all but|newest',
            a: `The first five; the lower-case one is upper-cased first.`
              + ` ${k('"NEWEST"')} is refused with an exception that names it.` })
          + flow(`Each name builds a cache and runs the same six operations:`)
          + stepRun(7)
          + p(`A class whose only job is to build the right object for a request`
            + ` is a ${t('factory')}. This is the smallest kind: one static`
            + ` method.`)
          + say(`A rule by name is one static method with a switch. It is the one`
            + ` place that names the rule classes, so adding a rule is one new`
            + ` file and one line there.`, { from: 'kit practice' })
          + p(`Looking a rule up, at more length:`
            + ` ${c3('u06', 'lookup', 'a rule found by its name')}.`) },

        { part: 'step8', title: 'Step 8: the rule changed while the cache runs',
          html:
          p(`"Can I change the rule without restarting?" The cache is full of`
            + ` entries, and the old rule holds them in its order. The smallest`
            + ` thing to try is an assignment.`)
          + fileBench({ stage: S, file: 'lab/u02/steps/s8need/Cache.java', notes: [
            { lines: '81-84', text: `The first try. The field is replaced and`
              + ` nothing else happens.` },
          ] })
          + predict({ id: 'p-s8a',
            q: `Three entries under LRU, then this ${k('setPolicy')} with a new`
              + ` ${k('LfuPolicy')}. The map holds three keys. How many nodes does`
              + ` the new rule hold, which invariant is that, and what happens on`
              + ` the next put of a new key?`,
            keys: 'none|zero|0|I1|throw',
            a: `None. The map and the rule no longer hold the same keys, which is`
              + ` ${k('I1')}. The next put finds the cache full, asks the new rule`
              + ` for its coldest node, and the rule has nothing to offer.` })
          + stepRun(8, { from: 1, to: 4 })
          + p(`So the new rule must be TOLD about every entry. In what order? If`
            + ` they were handed over in the map's order, the new rule would start`
            + ` from a shuffle and the entry everybody is reading could be the`
            + ` first to leave. The old rule knows the order: ask it for every`
            + ` node coldest first, and hand them to the new rule in that order,`
            + ` each with ${k('onInsert')}. A rule that puts each new node at the`
            + ` hot end ends with the same order it was given.`)
          + figSwitch
          + fileBench({ stage: S, file: STEP(8), notes: [
            { lines: '85-87', text: `Copy the old order into a plain list FIRST.`
              + ` The nodes' links are about to be rewritten by the new rule, so`
              + ` the old rule's own walk cannot be trusted once that starts.` },
            { lines: '88-89', text: `Swap, then tell the new rule about each`
              + ` node. ${k('onInsert')} resets what the old rule left on the node:`
              + ` LFU sets the count to one, CLOCK clears the bit.` },
          ] })
          + predict({ id: 'p-s8b',
            q: `Under LRU the keys are ${k('[b, c, a]')}, coldest first. Switch to`
              + ` LFU, then get ${k('b')} twice and put ${k('d')}. What is`
              + ` ${k('keys()')} right after the switch, and who leaves on the`
              + ` put?`,
            keys: 'c|b, c, a',
            a: `${k('[b, c, a]')}: the order is inherited, and every count`
              + ` starts at one. Then ${k('b')} has count three, so the lowest`
              + ` list holds ${k('c')} and ${k('a')}, and ${k('c')} is the colder`
              + ` of the two. ${k('c')} leaves.` })
          + stepRun(8, { from: 5, to: 12, caption: 'the rest of the same run' })
          + check({
            q: `What is LOST in a switch from LFU to LRU and back to LFU?`,
            a: `The counts. A switch hands over an order and nothing else, so`
              + ` every entry comes back with a count of one. The order survives,`
              + ` the history behind it does not. That is a decision; the other`
              + ` choice is a method on the rule that takes over another rule's`
              + ` state, and nothing here needed it.` })
          + say(`A live switch asks the old rule for its nodes coldest first and`
            + ` inserts them into the new rule in that order, so the order is`
            + ` inherited and the map is never touched. An assignment alone left`
            + ` the new rule empty and the next put threw. Handed over, the`
            + ` invariant held across ${n('16', S, R('s8.txt'))} of`
            + ` ${n('16', S, R('s8.txt'))} switches between the four rules.`,
          { from: 'measured', stage: S, run: R('s8.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 7
    {
      id: 'four', kind: 'mechanism', covers: ['V1.02', 'V1.03', 'V1.04', 'V1.06'],
      short: 'Four rules, one sequence',
      nofig: 'the stepper draws the state of all four rules, frame by frame, from'
        + ' four recordings',
      question: 'Given the same operations, who does each rule evict?',
      parts: [
        p(`Say the cost of each rule before you write it. All four are constant`
          + ` time for the three things the cache tells them. They differ in what`
          + ` a read WRITES and in what finding a victim costs.`),
        table(['rule', k('onInsert'), k('onAccess'), k('onRemove'),
          'the first node of ' + k('coldFirst()')], [
          ['LRU', 'four link writes', 'eight link writes', 'four link writes',
            'the cold end of one list'],
          ['FIFO', 'four link writes', 'nothing', 'four link writes',
            'the old end of one list'],
          ['LFU', 'a map lookup, four link writes', 'two map lookups, eight link'
            + ' writes', 'a map lookup, four link writes',
          'the cold end of the lowest count\'s list; a sort of the counts only'
            + ' after a removal left the lowest count wrong'],
          ['CLOCK', 'four link writes', 'one bit', 'four link writes',
            'a sweep: constant on average, a whole lap at worst, and it writes'],
        ]),
        p(`The costs in that table are read off the code of the four files; no`
          + ` run here timed them. What a run can show is who leaves. Ten`
          + ` operations, capacity three, the finished cache under each rule:`),
        predict({ id: 'p-four',
          q: `Capacity ${g(3)}: put ${k('a')}, ${k('b')}, ${k('c')}; get`
            + ` ${k('c')}; get ${k('a')}; put ${k('d')}; put ${k('e')}. For each of`
            + ` LRU, LFU, FIFO and CLOCK, write the two entries that leave.`,
          keys: 'b|a|c|d',
          a: `LRU: ${k('b')}, then ${k('c')}. LFU: ${k('b')}, then ${k('d')}.`
            + ` FIFO: ${k('a')}, then ${k('b')}. CLOCK: ${k('b')}, then`
            + ` ${k('a')}. At the second put all four choose differently.` }),
        run({ stage: S, file: R('compare.txt'), by: 'lab/u02/drivers/Compare.java' }),
        p(`Step through the first seven of those operations. Pick a rule with`
          + ` the buttons; the frames of each come from its own recording.`),
        stepper({
          id: 'st-rules',
          caption: 'Capacity three, seven operations, four rules.',
          tracks: ['LRU', 'LFU', 'FIFO', 'CLOCK'].map(rule => ({
            label: rule, stage: S, rec: R(`trace-${rule.toLowerCase()}.json`),
            by: 'lab/u02/drivers/Trace.java' })),
          predicts: {
            3: { about: 'get c', keys: 'move|front|count|bit|nothing',
              q: 'Under the rule you have chosen, what does this read change?',
              a: 'LRU: c moves to the hot end. LFU: c\'s count goes to 2 and it'
                + ' joins the count-2 list. FIFO: nothing. CLOCK: c\'s bit is set'
                + ' and nothing moves.' },
            5: { about: 'put d', keys: 'b|a',
              q: 'The cache is full. Which key leaves under this rule?',
              a: 'LRU: b, never used. LFU: b, the only one at count 1. FIFO: a,'
                + ' the first in. CLOCK: b; the sweep passed a, whose bit was set,'
                + ' cleared it and sent it to the new end.' },
            6: { about: 'put e', keys: 'c|d|b|a',
              q: 'Full again. Which key leaves now?',
              a: 'LRU: c, used before a. LFU: d, which just arrived with count 1.'
                + ' FIFO: b, the next in line. CLOCK: a; its second chance was'
                + ' spent on the last put, and c still has its bit.' },
          },
        }),
        check({
          q: `Which of the four evicted ${k('d')}, the entry that had only just`
            + ` arrived, and why is that the rule's nature and not a bug?`,
          a: `LFU. A new entry has the lowest possible count, so until it is`
            + ` used it is the least frequently used entry in the cache.` }),
        { part: 'others', title: 'The rules that are not built here',
          html:
          p(`Every other eviction rule is another value of the same seam: one`
            + ` more class that implements the four methods, and one more line in`
            + ` ${k('Policies')}. None of them is built on this cache. Each is`
            + ` built and run in the earlier prep, on a cache of its own; the`
            + ` third column is what it would need here, read off this stage's`
            + ` code and not run.`)
          + table(['the rule', 'in one line', 'what it would need here'], [
            [c3('u06', 'family', 'most recently used, last in first out, random'),
              `the list of LRU or FIFO, read from the other end or at random`,
              `one file; the ten-minute rep below is the first of them`],
            [c3('u11', 'slru', 'segmented LRU'),
              `a new entry is on probation until it is used a second time`,
              `one file with two lists, and a flag on the node for which list`],
            [c3('u12', 'twoq', '2Q') + ' and ' + c3('u12', 'lruk', 'LRU-K'),
              `remember keys that have left, or the last K uses of each`,
              `one file; 2Q keeps a small set of keys of its own, LRU-K a field`
              + ` on the node`],
            [c3('u13', 'sieve', 'SIEVE'),
              `CLOCK without the move: a hand that stays where it stopped`,
              `one file, the ${k('referenced')} bit that is already on the node,`
              + ` and a hand kept between sweeps`],
            [c3('u14', 's3fifo', 'S3-FIFO'),
              `three queues and a list of keys that left`,
              `one file with three lists and a set of keys`],
            [c3('u17', 'sample', 'sampled eviction'),
              `no order at all: pick a few entries at random, evict the worst`,
              `one file and a time stamp on the node; it needs to reach random`
              + ` nodes, which this interface does not offer`],
            [c3('u18', 'hybrid', 'a hybrid: how lately and how often'),
              `score each entry by both, with a counter that is not exact`,
              `one file and a small counter on the node`],
            [c3('u41', 'loop', 'ARC, LIRS and CLOCK-Pro'),
              `the rules the libraries use: adaptive, with history`,
              `one file each, the longest of all; told, never asked to be typed`],
          ])
          + p(`Which rule is BEST is a different question from how to plug one`
            + ` in, and it has no answer without a workload:`
            + ` ${c3('u09', 'harness', 'measuring one rule against another')} and`
            + ` ${c3('u09', 'ceiling', 'the best any rule could have done')}.`) },
        say(`On one sequence the four rules evicted four different lists of`
          + ` entries. LRU keeps what was used lately, LFU what was used often,`
          + ` FIFO what came lately, and CLOCK is LRU's cheaper cousin: a read is`
          + ` one bit.`, { from: 'measured', stage: S, run: R('compare.txt') }),
      ],
    },

    // ------------------------------------------------------------------ 8
    {
      id: 'result', kind: 'result', covers: ['K02', 'V1.00', 'V1.05'],
      short: 'The stage\'s files',
      nofig: 'the section is the finished files themselves, each shown whole with'
        + ' its notes; the drawings of what they hold are in the steps above',
      question: 'What do you hand over?',
      parts: [
        p(`Step 8 is the product. In the folders a reviewer expects it is six new`
          + ` files in ${k('strategies/')}, one new entry file, and changes to`
          + ` ${k('Node')}, ${k('NodeList')}, ${k('Cache')} and ${k('Main')}, plus`
          + ` one word of a comment in ${k('Audit')}.`
          + ` Typed in this order: the two models, the interface, the four rules,`
          + ` the factory, the cache, the entry files. Nothing in them is new;`
          + ` each line came out of a step above. The step files and these differ`
          + ` only in their package and import lines.`),
        defend({
          lead: ` Seven things have been decided. Say each one aloud, with its`
            + ` reason, as you would to someone who asked "why?":`,
          items: [
            `Why the rule is an interface and not an ${k('if')} on a name inside`
              + ` the cache.`,
            `Why the rule is handed the node and not the key.`,
            `Why the rule offers candidates with ${k('coldFirst()')} and has no`
              + ` ${k('evict()')}.`,
            `Why the count and the bit are fields of the node.`,
            `Why ${k('NodeList')} has a counter now and did not before.`,
            `Why an unknown rule name is refused and not defaulted.`,
            `Why a switch hands the nodes over coldest first.`,
          ],
        }),
        fileBench({ stage: S, file: 'models/Node.java', notes: [
          { lines: '13-14', text: `Step 5's count and step 6's bit. Each has a`
            + ` default, zero and false, that changes nothing for a rule that does`
            + ` not read it. The fields are public for the reason unit one gave:`
            + ` the cache, the list and now the rules write this plain record from`
            + ` three packages.` },
        ] }),
        flow(`The list gains its counter, and the two questions asked of it.`),
        fileBench({ stage: S, file: 'models/NodeList.java', notes: [
          { lines: '12-12', text: `Step 5: the counter.` },
          { lines: '24-24', text: `One more node.` },
          { lines: '32-32', text: `One fewer.` },
          { lines: '50-56', text: `Step 6 asks ${k('size()')}; step 5 asks`
            + ` ${k('isEmpty()')}. Nothing else in the list changed.` },
        ] }),
        flow(`The third model changes by a comment and nothing else.`),
        fileBench({ stage: S, file: 'models/Audit.java', notes: [
          { lines: '13-13', text: `One word of a comment: the order belongs to`
            + ` the rule now, not to a list.` },
        ] }),
        flow(`The models are ready. The interface next, because every rule and`
          + ` the cache are typed against it.`),
        fileBench({ stage: S, file: 'strategies/EvictionPolicy.java', notes: [
          { lines: '11-23', text: `Step 2. Three things told, one thing asked.` },
        ] }),
        flow(`Then the rules, simplest first. The default:`),
        fileBench({ stage: S, file: 'strategies/LruPolicy.java', notes: [
          { lines: '10-28', text: `Step 2: unit one's seven calls, moved here.` },
        ] }),
        flow(`The same list with one method left empty:`),
        fileBench({ stage: S, file: 'strategies/FifoPolicy.java', notes: [
          { lines: '14-15', text: `Step 4: the empty method is the rule.` },
        ] }),
        flow(`The rule that needed the count on the node and the list's`
          + ` ${k('isEmpty()')}:`),
        fileBench({ stage: S, file: 'strategies/LfuPolicy.java', notes: [
          { lines: '18-19', text: `Step 5: the lists by count, and the lowest`
            + ` count.` },
          { lines: '48-54', text: `Step 5: where an empty list moves the lowest`
            + ` count up.` },
          { lines: '62-87', text: `Step 5: the lowest list first; the sort only`
            + ` when that is not enough.` },
        ] }),
        flow(`The rule that needed the bit on the node and the list's`
          + ` ${k('size()')}:`),
        fileBench({ stage: S, file: 'strategies/ClockPolicy.java', notes: [
          { lines: '26-28', text: `Step 6: a read is one bit.` },
          { lines: '41-54', text: `Step 6: the sweep, which writes while it`
            + ` looks.` },
        ] }),
        flow(`Last in the folder, the class that knows all four by name:`),
        fileBench({ stage: S, file: 'strategies/Policies.java', notes: [
          { lines: '11-20', text: `Step 7: the one place that names the four`
            + ` classes.` },
        ] }),
        flow(`With the rules typed, the cache. Its changed lines are marked from`
          + ` the recorded diff against unit one's stage; click a changed line to`
          + ` see what stood there.`),
        fileBench({ stage: S, file: 'services/Cache.java', notes: [
          { lines: '9-10', text: `The cache imports the interface and the one`
            + ` default. It never names LFU, FIFO or CLOCK.` },
          { lines: '21-21', text: `The one reshape of the whole build: unit`
            + ` one's field ${k('list')} is now ${k('policy')}.` },
          { lines: '23-33', text: `Step 3: two constructors, the old one kept.` },
          { lines: '40-40', text: `Step 2.` },
          { lines: '53-53', text: `Step 2.` },
          { lines: '65-67', text: `Step 2: ask, tell the rule, tell the map. The`
            + ` wrong version in the next section leaves the middle line out.` },
          { lines: '71-75', text: `Step 2.` },
          { lines: '79-90', text: `Step 8.` },
          { lines: '100-100', text: `Step 2.` },
        ] }),
        flow(`The entry file of this concern: four rules on one sequence, a name`
          + ` that is refused, a switch.`),
        fileBench({ stage: S, file: 'RulesMain.java', notes: [
          { lines: '11-23', text: `Step 7's run, on the product.` },
          { lines: '25-30', text: `The refusal.` },
          { lines: '32-46', text: `Step 8's run, on the product.` },
        ] }),
        flow(`Run, it prints one line per rule, the refusal, and the three lines of`
          + ` the switch:`),
        run({ stage: S, file: R('rules.txt'), by: 'RulesMain.java' }),
        flow(`${k('Main')} gains a requirement and four lines of ledger. Its`
          + ` demonstration is not touched.`),
        fileBench({ stage: S, file: 'Main.java', notes: [
          { lines: '14-15', text: `Requirement six: this unit.` },
          { lines: '27-30', text: `The ledger: three lines for six classes, each`
            + ` marked as added in stage two.` },
        ] }),
        p(`${k('Main')} still builds its cache with ${k('new Cache<>(2)')}, so it`
          + ` is the test of the neutral default: with the rule left alone, the`
          + ` stage prints what stage one printed.`),
        run({ stage: S, file: R('main.txt'), by: 'Main.java' }),
      ],
    },

    // ------------------------------------------------------------------ 9
    {
      id: 'sheet', kind: 'result', covers: ['K02', 'V1.05'],
      short: 'The sheet, grown',
      nofig: 'the section is two runs and the files that made them; the state they'
        + ' talk about is the one the stepper above already draws',
      question: 'What can go wrong at the seam, and what catches it?',
      parts: [
        p(`Unit one's sheet has two rules. ${k('I1')}: the map and the list hold`
          + ` the same keys, each once. ${k('I2')}: never more entries than the`
          + ` capacity. With the list behind an interface, ${k('I1')} reads "the`
          + ` map and the RULE hold the same keys", and it has a new way to`
          + ` break: there are now two objects to keep in step, and the cache must`
          + ` tell the rule about every change.`),
        { part: 'wrong', title: 'A wrong version: the rule is not told',
          html:
          p(`A mistake that is easy to make while rewriting the eight lines: the`
            + ` eviction asks the rule for its coldest node, takes that key out of`
            + ` the map, and never calls ${k('onRemove')}. Unit one's wrong`
            + ` version forgot the map; this one forgets the rule.`)
          + diffBench({
            broken: { stage: S, file: 'lab/u02/wrong/Cache.java', from: 63, to: 76,
              label: 'wrong: the rule is never told' },
            fixed: { stage: S, file: 'services/Cache.java', from: 63, to: 77,
              label: 'the finished put' } })
          + predict({ id: 'p-wrong',
            q: `Capacity ${g(2)}, the wrong version: put ${k('a')}, ${k('b')},`
              + ` ${k('c')}, ${k('d')}. Which node does the rule offer as victim on`
              + ` the put of ${k('d')}, and what is the size afterwards?`,
            keys: 'a|3|three',
            a: `${k('a')} again. The rule was never told ${k('a')} had left, so`
              + ` ${k('a')} is still its coldest node. The map has no ${k('a')} to`
              + ` remove, nothing leaves, ${k('d')} goes in, and the size is`
              + ` three. From then on the size is never equal to the capacity, so`
              + ` the cache never evicts again.` })
          + run({ stage: S, file: R('wrong.txt'),
            by: 'lab/u02/drivers/WrongRun.java' })
          + check({
            q: `Unit one's wrong version threw an exception within a few`
              + ` operations. This one never throws. Which is worse?`,
            a: `This one. It answers every get correctly and grows without`
              + ` limit: a memory leak that looks like a working cache. Only the`
              + ` sheet, or a memory graph days later, shows it. That is why the`
              + ` sheet is read after every operation of the oracle and not only`
              + ` when something crashes.` }) },

        { part: 'oracle', title: 'The oracle, with every rule and a switch',
          html:
          p(`The sheet itself changes by one word. The oracle grows: its second`
            + ` run, the one with every concern switched on, now builds its cache`
            + ` with a rule chosen by name, and now and then switches the rule in`
            + ` the middle. Left: unit one's oracle. Right: this stage's. First`
            + ` where the cache is built:`)
          + diffBench({
            broken: { stage: S1, file: 'lab/oracle/RandomOps.java', from: 104,
              to: 108, word: 'unit one', label: 'unit one: the cache is built' },
            fixed: { stage: S, file: 'lab/oracle/RandomOps.java', from: 106,
              to: 112, word: 'this stage', label: 'this stage: built by name' } })
          + flow(`Then the end of its loop, where the new operation is:`)
          + diffBench({
            broken: { stage: S1, file: 'lab/oracle/RandomOps.java', from: 124,
              to: 133, word: 'unit one', label: 'unit one: put, then the sheet' },
            fixed: { stage: S, file: 'lab/oracle/RandomOps.java', from: 128,
              to: 142, word: 'this stage', label: 'this stage: a switch' } })
          + p(`The first run is not in that picture because it did not change at`
            + ` all: the plain ${k('new Cache<>(CAPACITY)')} against a`
            + ` ${k('LinkedHashMap')}, same answers and same order, operation by`
            + ` operation. It passes on this stage as it did on the last, which`
            + ` is the check that the default rule is unit one's cache.`)
          + fileBench({ stage: S, file: 'lab/oracle/Invariants.java', notes: [
            { lines: '22-27', text: `${k('I1')}, now about the rule. The oracle`
              + ` reads it after every operation, a switch included, so`
              + ` "${k('I1')} holds across a switch" is checked wherever a switch`
              + ` lands.` },
          ] })
          + flow(`The oracle whole, as it stands in this stage:`)
          + fileBench({ stage: S, file: 'lab/oracle/RandomOps.java', notes: [
            { lines: '27-27', text: `New: the four names.` },
            { lines: '67-100', text: `Unit one's first run, untouched.` },
            { lines: '110-112', text: `New: the starting rule depends on the`
              + ` seed, so the six seeds between them start from all four.` },
            { lines: '133-137', text: `New: two operations in a hundred are a`
              + ` switch to a rule picked at random.` },
          ] })
          + flow(`Six seeds, three thousand operations each, on both runs:`)
          + run({ stage: S, file: R('oracle.txt'),
            by: 'lab/oracle/RandomOps.java' })
          + p(`What this does not show: that any rule evicts the RIGHT entry.`
            + ` The second run only checks that a get never returns a value that`
            + ` was not the last one written, and that the sheet holds. Whether`
            + ` LFU really evicts the least used is shown by step 5's run and the`
            + ` grader below, on small cases, not by the oracle.`) },
      ],
    },

    // ------------------------------------------------------------------ 10
    {
      id: 'names', kind: 'result', covers: ['K02'],
      short: 'Patterns and principles',
      nofig: 'a table of names against code already drawn above',
      question: 'Which patterns and principles does this stage use?',
      parts: [
        p(`"Which patterns did you use, and why?" Each name below has code behind`
          + ` it in this stage, and each was built before it was named.`),
        table(['name', 'where in the code', 'the line to say', 'what it bought here',
          'where it would be wrong'], [
          [`Strategy`,
            `${k('EvictionPolicy')} and its four classes; ${k('Cache.policy')}`,
            `"The eviction rule is a strategy: the cache holds an interface and`
            + ` calls it; which rule it is gets decided outside."`,
            `a second rule went from a copied class of`
            + ` ${n('79', S, R('s1.txt'))} repeated lines to one small file, and`
            + ` four rules ran on one ${k('Cache')}`,
            `one rule, for ever. Unit one had no interface and was right not`
            + ` to: an interface with one implementation is a guess`],
          [`Simple factory`,
            `${k('Policies.byName')}`,
            `"One static method turns a name into a rule, so only one place`
            + ` knows the class names."`,
            `${n('5', S, R('s7.txt'))} names gave a rule and`
            + ` ${n('1', S, R('s7.txt'))} was refused, from one switch`,
            `when the caller already holds the object. In code,`
            + ` ${k('new LfuPolicy<>()')} is clearer than a string that can be`
            + ` mistyped`],
          [`Open/closed principle`,
            `${k('Cache')} against ${k('strategies/')}`,
            `"A new rule is a new class. The cache is open to new rules and`
            + ` closed to edits for them."`,
            `FIFO, LFU and CLOCK were added in steps four to six with no change to`
            + ` the cache of step 3`,
            `claimed too widely: the models did change. LFU added a field to`
            + ` ${k('Node')} and a counter to ${k('NodeList')}. The cache is`
            + ` closed; the node is not`],
          [`Dependency inversion`,
            `the imports of ${k('Cache')}: the interface, and ${k('LruPolicy')}`
            + ` only for the default`,
            `"The cache depends on the interface, and so do the rules. Neither`
            + ` depends on the other."`,
            `the rules compile without the cache and were driven without one in`
            + ` step 5's run`,
            `said without the caveat: the one-argument constructor does name a`
            + ` concrete class. That is the price of keeping unit one's`
            + ` constructor`],
        ]),
        p(`Three names an interviewer may offer that this code does NOT have.`
          + ` State pattern: the rule does not change itself; the caller swaps`
          + ` it. Template method: the rules share no skeleton in a base class;`
          + ` they share an interface. Observer: the rule is told what happened,`
          + ` but there is exactly one, it is required, and the cache asks it a`
          + ` question back; listeners come in a later unit.`),
      ],
    },

    // ------------------------------------------------------------------ 11
    {
      id: 'rebuild', kind: 'practice', covers: ['K02', 'V1.05'],
      short: 'Rebuild it, then absorb a rule',
      nofig: 'two drills: the reader produces the code, so nothing is drawn for them',
      question: 'Can you take the rule out of your own cache, and add a new one live?',
      parts: [
        ladder([
          { name: 'Read', text: ' the eight steps above, each with its run.' },
          { name: 'Fill in', text: ' the seven lines of the cache that speak to'
            + ' the rule.' },
          { name: 'Cold', text: ' the seam and four rules from unit one\'s stage;'
            + ' then one new rule in ten minutes.' },
        ]),
        p(`First the lines that carry the unit. Seven are blank: the four of`
          + ` ${k('put')} that speak to the rule, and the body of the switch.`),
        completion({ stage: S, file: 'services/Cache.java', from: 59, to: 90,
          blank: [65, 66, 71, 75, 87, 88, 89],
          hint: 'Ask, then tell. In the switch: copy the order, swap, insert each.' }),
        p(`Then the rebuild. A follow-up reaches this stage; a round does not`
          + ` open here. So you start from unit one's stage, not from an empty`
          + ` folder: copy ${k('prep/code/stages/stage-01-core')} (its`
          + ` ${k('models/')}, ${k('services/')} and ${k('Main.java')}) into`
          + ` ${k('prep/drills/u02')} and grow it. The path is the one you read:`),
        steps([
          `${k('strategies/EvictionPolicy')}: say the four sentences aloud, then`
            + ` type the four methods.`,
          `${k('LruPolicy')}; rewrite the eight lines of ${k('Cache')}. Run`
            + ` ${k('Main')}: it must print what it printed.`,
          `The second constructor.`,
          `${k('FifoPolicy')}. Say what it does not do.`,
          `${k('Node.freq')}, the counter in ${k('NodeList')}, ${k('LfuPolicy')}.`
            + ` Say each method's cost before typing it.`,
          `${k('Node.referenced')}, ${k('ClockPolicy')}. Say what the sweep`
            + ` writes.`,
          `${k('Policies.byName')}, refusing an unknown name.`,
          `${k('setPolicy')}: copy the order, swap, insert each.`,
        ]),
        cold({
          minutes: 20, stage: S, grader: 'lab/u02/drill/grade.sh',
          prompt: `Starting from a copy of unit one's stage in`
            + ` ${k('prep/drills/u02')}: put the eviction rule behind an`
            + ` interface, write the four rules, the lookup by name and the live`
            + ` switch. No notes, no page.`,
          print: [
            'You have a working LRU cache: services/Cache, models/Node,'
              + ' models/NodeList.',
            'Make the eviction rule pluggable. new Cache(capacity) must still be'
              + ' least recently used.',
            'new Cache(capacity, rule) takes the rule.',
            'Four rules: LRU; LFU (ties: the one used longest ago leaves); FIFO'
              + ' (neither a read nor an update saves an entry); CLOCK (a read'
              + ' gives one second chance).',
            'strategies.Policies.byName(name) returns a rule for LRU, LFU, FIFO,'
              + ' CLOCK in any letter case, and refuses any other name.',
            'cache.setPolicy(rule) changes the rule on a live cache. keys() is'
              + ' the same right after the switch as right before.',
            'keys() is the keys, the one that would be evicted first at the'
              + ' front.',
            'Every rule: insert, use and remove in constant time.',
          ],
        }),
        p(`Run the grader from this stage's folder,`
          + ` ${k('prep/code/stages/stage-02-rules')}. It reads your folder`
          + ` through the constructors, ${k('get')}, ${k('put')}, ${k('size')},`
          + ` ${k('keys')}, ${k('setPolicy')} and ${k('Policies.byName')} only.`
          + ` This is what it prints for the finished files of this stage:`),
        run({ stage: S, file: R('grade-reference.txt'),
          by: 'lab/u02/drill/grade.sh' }),
        p(`It cannot see whether your rules are constant time, and its check of`
          + ` CLOCK is one small case. An LFU that scans every node for the`
          + ` lowest count would pass it. That part you check yourself: no loop`
          + ` in ${k('onInsert')}, ${k('onAccess')} or ${k('onRemove')}.`),
        { part: 'absorb', title: 'Ten minutes: a rule nobody told you about',
          html:
          p(`The round's version of this unit is one sentence from the`
            + ` interviewer, late, with the clock running: "add most recently`
            + ` used, and let me switch to it while it runs". Most recently used,`
            + ` MRU: the entry used LAST leaves first. Do it on your rebuilt`
            + ` stage, or on a copy of this stage's files.`)
          + say(`Changing the eviction rule of a running cache is asked as a`
            + ` follow-up in the newer question-bank rows, a Flipkart round among`
            + ` them.`,
          { from: 'sourced', source: 'research/DELTA.md' })
          + cold({
            minutes: 10, stage: S, grader: 'lab/u02/drill/absorb.sh',
            prompt: `Add a fifth rule, most recently used, reachable as`
              + ` ${k('Policies.byName("MRU")')}, to the stage in`
              + ` ${k('prep/drills/u02')}. Say aloud, before you type, which files`
              + ` you will touch and which you will not.`,
            print: [
              'Add an eviction rule: most recently used. The entry used last'
                + ' leaves first.',
              'A read and an update both count as a use.',
              'It is reachable by name: Policies.byName("MRU").',
              'A live cache can be switched to it; it inherits the order of use.',
              'The four existing rules must not change.',
            ],
          })
          + p(`Before you start, the grader says this about the stage as it`
            + ` stands, with no such rule in it. The last line is the lab's own:`
            + ` it records that the grader did refuse.`)
          + run({ stage: S, file: R('absorb-before.txt'),
            by: 'lab/u02/drill/absorb.sh' })
          + p(`And this about a reference answer, which is in the stage's lab`
            + ` and not on this page:`)
          + run({ stage: S, file: R('absorb-reference.txt'),
            by: 'lab/u02/drill/absorb.sh' })
          + check({
            q: `AFTER your attempt: which files did you touch? And what did`
              + ` ${k('NodeList')} not offer that you wanted?`,
            a: `Two: a new file for the rule, and one line in ${k('Policies')}.`
              + ` Not the cache, not the models, not the other rules. What the`
              + ` list does not offer is a walk from its HOT end: it only hands`
              + ` out nodes coldest first. The reference answer copies that walk`
              + ` and reverses it, which makes each eviction linear in the size of`
              + ` the cache. A constant-time answer needs one more method on the`
              + ` list. Saying that trade aloud is worth more than hiding it.` }) },
      ],
    },
  ],

  card: {
    one: 'The cache tells its rule three things, a node entered, was used, left, and'
      + ' asks one: who is coldest. The rule links the cache\'s own node.',
    say: '"The eviction rule is a strategy behind an interface that is handed the'
      + ' node. LRU, FIFO, LFU and CLOCK are one file each, a factory finds them by'
      + ' name, and a live switch hands the new rule the nodes coldest first."',
    carries: 'The four methods of the interface and the four rule files are never'
      + ' edited again. Later units add to the cache around them.',
    reverses: 'Unit one said the cache owns the list. It does not any more: the'
      + ' field list became the field policy, the one reshape in the whole build.',
  },
};
