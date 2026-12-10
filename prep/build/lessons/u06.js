'use strict';
// Unit 6: the capacity becomes a budget in bytes, in five steps, on the cache of unit
// five. Nothing is shown finished first: the weigher, the weight on the node, the
// total, the loop, the two guards and selectVictims each arrive at the step whose run
// needed them. The stage's files come last, as the result.

const {
  c3, t, k, n, g, p, ul, steps, table, fileBench, flow, pointedAt, diffBench, run, stepper,
  predict, check, say, defend, figure, completion, cold, ladder,
} = require('../dsl');

const S = 'stage-06-bytes';
const R = name => 'lab/u06/runs/' + name;
const STEP = (no, file) => `lab/u06/steps/s${no}/${file || 'Cache.java'}`;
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

// ---------------------------------------------------------------- the drawings

// ten cells of budget; an entry takes as many cells as it weighs
const cells = (y, letters) => letters.map((c, i) =>
  box(40 + i * 44, y, 44, 36, c === '.' ? 'stroke-dasharray="3 4"' : '')
  + (c === '.' ? '' : `<text x="${40 + i * 44 + 17}" y="${y + 23}" ${MONO}>${c}</text>`))
  .join('');

const figBudget = figure({
  svg: `<svg viewBox="0 0 720 250" role="img" aria-label="A budget of ten bytes as ten
 cells. Three entries of three bytes fill nine. A fourth entry of five bytes needs five
 cells and one is free, so two entries have to leave.">${SVG_G}
 <text x="40" y="24">the budget: ten bytes, drawn as ten cells</text>
 ${cells(36, ['a', 'a', 'a', 'b', 'b', 'b', 'c', 'c', 'c', '.'])}
 <text x="500" y="59">weight nine, one cell free</text>
 <text x="40" y="112">put d, five bytes: it needs five cells, one is free</text>
 ${cells(124, ['d', 'd', 'd', 'd', 'd']).replace(/x="40"/, 'x="40"')}
 <text x="280" y="147">one entry gone frees three more: four. Not enough.</text>
 <text x="280" y="167">two gone frees six more: seven. Enough.</text>
 <text x="40" y="200">after</text>
 ${cells(208, ['c', 'c', 'c', 'd', 'd', 'd', 'd', 'd', '.', '.'])}
 <text x="500" y="231">weight eight, two cells free</text>
 </g></svg>`,
  caption: `A count asks "is there a free slot?", and one eviction always makes one.
A budget asks "are there enough free bytes?", and the answer may take several
evictions, or be no.`,
});

const figPhases = figure({
  svg: `<svg viewBox="0 0 720 230" role="img" aria-label="A write in two phases. The
 first phase only reads: it weighs the request against the free room and lists the
 entries that would have to leave. If no such list exists the write returns and nothing
 was touched. Only if it exists does the second phase run: each victim leaves, then the
 value is stored.">${ARROW('ph')}${SVG_G}
 ${box(30, 30, 300, 150)}
 <text x="46" y="54" font-weight="600">decide: reads only</text>
 <text x="46" y="82">is the value heavier than the budget?</text>
 <text x="46" y="106">how much more room does it need?</text>
 <text x="46" y="130">walk the coldest entries, adding up</text>
 <text x="46" y="150">what they would free</text>
 ${box(420, 30, 270, 62)}
 <text x="436" y="54" font-weight="600">mutate</text>
 <text x="436" y="78">each victim leaves; store the value</text>
 ${box(420, 118, 270, 62, 'stroke-dasharray="5 4"')}
 <text x="436" y="142" font-weight="600">refuse</text>
 <text x="436" y="166">count it, return; nothing was touched</text>
 <line x1="330" y1="70" x2="414" y2="62" stroke="currentColor" marker-end="url(#ph)"/>
 <text x="340" y="50">a full set</text>
 <line x1="330" y1="140" x2="414" y2="148" stroke="currentColor" marker-end="url(#ph)"/>
 <text x="344" y="170">no set</text>
 <text x="30" y="212">Everything that can say no sits in the left box. Nothing in the
 left box writes.</text>
 </g></svg>`,
  caption: `The order of the two boxes is the whole idea. A loop that evicts while it
is still finding out is both boxes at once.`,
});

module.exports = {
  repMinutes: 25,
  lede: `You hold the cache of unit five: one lock, expiry, and one way out that tells a
listener of every exit. Its capacity is a number of entries. An interviewer now says
"the values are different sizes; give me a limit in bytes". Five small steps turn the
count into a budget, and end at the rule the rest of the build keeps: a put that is
refused changes nothing. Every step is a program that was run, every name arrives at
the step that needed it, and the stage's files come last.`,

  sections: [
    // ------------------------------------------------------------------ 1
    {
      id: 'count', kind: 'mechanism', covers: ['V6.02'],
      short: 'The capacity counts entries',
      nofig: 'one run of five lines; the drawing of a budget comes with the step that'
        + ' bounds by it',
      question: 'What does the cache of unit five do when the limit is meant in bytes?',
      parts: [
        p(`A ${t('byte budget', 'budget')} is a limit on a total, not on a number of things. "At`
          + ` most ten megabytes of thumbnails" is a budget. "At most ten`
          + ` thumbnails" is a count. The cache so far has only the second.`),
        { part: 'step1', title: 'Step 1: the cache as it stands, asked for ten bytes',
          html:
          p(`Start from the cache of unit five and change nothing. Build it with`
            + ` ${k('capacity(10)')}, meaning ten bytes, and put five values of`
            + ` three, three, three, five and eleven bytes. The values are strings`
            + ` and a byte is one character, to keep the sums small.`)
          + predict({ id: 'p-s1',
            q: `How many of the five entries are still in the cache at the end,`
              + ` and how many bytes is that?`,
            keys: 'five|all|25|twenty',
            a: `All five, twenty-five bytes. The cache compares`
              + ` ${k('map.size()')} with the capacity. Five entries is fewer`
              + ` than ten, so nothing leaves.` })
          + predict({ id: 'p-s1b',
            q: `Which comparison in ${k('write')} decides that somebody must`
              + ` leave? Say the two things it compares.`,
            keys: 'size|capacity|number of',
            a: `${k('map.size() == capacity')}: the number of entries against`
              + ` the capacity. Neither side knows a size.` })
          + predict({ id: 'p-s1c',
            q: `To bound the bytes, the cache needs a number per entry. Who can`
              + ` supply it: the cache, or the caller?`,
            keys: 'caller|user|outside',
            a: `The caller. The cache holds a value of a type it knows nothing`
              + ` about. Only the caller knows whether "size" means characters,`
              + ` bytes on the wire, or rows.` })
          + stepRun(1)
          + p(`The cache held ${n('25', S, R('s1.txt'))} bytes under a limit meant`
            + ` as ten, and the last value alone was bigger than the limit. Note`
            + ` who did the adding up: the program. The cache has no idea what a`
            + ` value costs, and nobody has told it how to find out.`)
          + check({
            q: `Could the caller fix this from outside, by dividing: "my values`
              + ` are about a kilobyte, so ten megabytes is ten thousand`
              + ` entries"?`,
            a: `Only if every value is the same size. With one large value among`
              + ` many small ones the count is wrong in both directions: it`
              + ` lets the total run over, or it evicts when there was room. The`
              + ` cache has to count what the limit is in.` })
          + say(`The capacity of the cache so far is a count of entries. Asked to`
            + ` hold ten bytes it held ${n('25', S, R('s1.txt'))}, because it has`
            + ` no way to know what an entry costs.`,
          { from: 'measured', stage: S, run: R('s1.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 2
    {
      id: 'weigh', kind: 'mechanism', covers: ['V6.02'],
      short: 'A weigher, and a weight on the node',
      nofig: 'the section is four small diffs of the cache, each beside the sentence'
        + ' that says why; the budget is drawn in the next section',
      question: 'Who knows what an entry costs, and where is that number kept?',
      parts: [
        { part: 'step2', title: 'Step 2: the cache is told what an entry costs',
          html:
          p(`Who knows the size of a value? Not the cache: it holds a ${k('V')}`
            + ` and knows nothing about it. The caller knows. So the caller hands`
            + ` the cache a function from an entry to a number. That function is`
            + ` the ${t('weigher')}, and the number is the entry's`
            + ` ${t('weight of an entry', 'weight')}: what it costs of the capacity. The interface has`
            + ` one method, ${k('int weigh(K key, V value)')}, and lives in`
            + ` ${k('strategies/')} beside the eviction rule.`)
          + p(`${k('CacheBuilder')} gets one more field with a default. The default`
            + ` is the point: with no weigher, every entry weighs one.`)
          + diffBench({
            broken: { stage: S, file: STEP(1, 'CacheBuilder.java'), from: 25, to: 26,
              word: 'unit five', label: 'unit five\'s builder' },
            fixed: { stage: S, file: STEP(2, 'CacheBuilder.java'), from: 26, to: 28,
              word: 'step 2', label: 'step 2' } })
          + flow(`The cache keeps the weigher, and one running total.`)
          + diffBench({
            broken: { stage: S, file: STEP(1), from: 43, to: 44, word: 'unit five',
              label: 'unit five\'s fields' },
            fixed: { stage: S, file: STEP(2), from: 44, to: 47, word: 'step 2',
              label: 'step 2' } })
          + predict({ id: 'p-s2a',
            q: `The weigher is the caller's code. Unit five decided where the`
              + ` caller's code may run. So where is ${k('weigh')} called: inside`
              + ` ${k('write')}, or before it?`,
            keys: 'before|outside|newNode|not under',
            a: `Before, outside the lock. Every write already builds its node in`
              + ` ${k('newNode')} before it takes the lock. The weight is one more`
              + ` thing filled in there, and it is stored on the node, in a new`
              + ` field ${k('Node.weight')} that starts at one.` })
          + diffBench({
            broken: { stage: S, file: STEP(1), from: 247, to: 251, word: 'unit five',
              label: 'unit five\'s newNode' },
            fixed: { stage: S, file: STEP(2), from: 251, to: 256, word: 'step 2',
              label: 'step 2' } })
          + flow(`Then the total has to follow the entry everywhere it goes. An`
            + ` entry comes in, is updated, or leaves. Two of those are in`
            + ` ${k('write')}:`)
          + diffBench({
            broken: { stage: S, file: STEP(1), from: 266, to: 284, word: 'unit five',
              label: 'unit five\'s write, second half' },
            fixed: { stage: S, file: STEP(2), from: 271, to: 292, word: 'step 2',
              label: 'step 2' } })
          + predict({ id: 'p-s2c',
            q: `An entry can leave because it was evicted, expired, removed or`
              + ` cleared. How many lines of the cache must subtract its`
              + ` weight?`,
            keys: 'one|1|exit',
            a: `One, in ${k('exit')}. Unit five put every way out through that`
              + ` one method so that a listener is told once. The same funnel`
              + ` now keeps the total right.` })
          + flow(`Leaving is one place only, because unit five made it so.`
            + ` Whatever the cause, the entry gives its weight back here:`)
          + diffBench({
            broken: { stage: S, file: STEP(1), from: 325, to: 329, word: 'unit five',
              label: 'unit five\'s exit' },
            fixed: { stage: S, file: STEP(2), from: 333, to: 338, word: 'step 2',
              label: 'step 2' } })
          + p(`Say the cost before running it. ${k('weigh')} is called once per`
            + ` write and costs whatever the caller wrote. The total is three`
            + ` additions, each constant time. Nothing here loops.`)
          + predict({ id: 'p-s2b',
            q: `Budget ${g(10)}, weigher: the length of the value. Put ${k('a')}`
              + ` and ${k('b')} of three bytes; put ${k('a')} again with one byte;`
              + ` remove ${k('b')}; clear. Write the weight after each of the`
              + ` four.`,
            keys: '6|4|1|0',
            a: `Six, four, one, zero. The update adds the difference, minus two.`
              + ` The removal and the clear both go through ${k('exit')}.` })
          + stepRun(2)
          + p(`The total follows every path. With no weigher it is the number of`
            + ` entries: three puts into ${k('new Cache<>(2)')} leave a weight of`
            + ` ${n('2', S, R('s2.txt'))}. And the last weighed line is the next`
            + ` need. The cache now KNOWS it holds ${n('14', S, R('s2.txt'))}`
            + ` bytes against ten, and the sheet's new line says so, but nothing`
            + ` acts on it: the eviction still asks ${k('map.size() == capacity')}.`)
          + check({
            q: `Why keep the weight on the node? ${k('exit')} could ask the`
              + ` weigher again when the entry leaves.`,
            a: `Three reasons. ${k('exit')} runs under the lock, and the weigher`
              + ` is the caller's code. The value may have changed since it was`
              + ` weighed, so the second answer could differ from the first and`
              + ` the total would drift. And the stored number is one field read`
              + ` where a call could cost anything. What was added is what is`
              + ` subtracted.` })
          + say(`A weigher is a function the caller supplies: entry in, cost out.`
            + ` It runs once per write, outside the lock; the weight is kept on`
            + ` the node and summed in the cache. With no weigher every entry`
            + ` weighs one, so the total is the count.`,
          { from: 'measured', stage: S, run: R('s2.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 3
    {
      id: 'loop', kind: 'mechanism', covers: ['V6.02'],
      short: 'One put, many exits',
      question: 'How many entries must leave for one put?',
      parts: [
        figBudget,
        { part: 'step3', title: 'Step 3: while there is not room, the coldest leaves',
          html:
          p(`Under a count, a new key into a full cache costs exactly one`
            + ` eviction. Under a budget the question changes from "is it full?"`
            + ` to "how much more room does this write need?". For a new key that`
            + ` is its whole weight. For an update it is the difference between`
            + ` the new weight and the old, which may be negative. Call it`
            + ` ${k('need')}. The room there is, is ${k('capacity - weight')}.`)
          + p(`So the ${k('if')} becomes a ${k('while')}:`)
          + diffBench({
            broken: { stage: S, file: STEP(2), from: 261, to: 270, word: 'step 2',
              label: 'step 2: one eviction, by count' },
            fixed: { stage: S, file: STEP(3), from: 262, to: 272, word: 'step 3',
              label: 'step 3: as many as it takes' } })
          + predict({ id: 'p-s3a',
            q: `Budget ${g(10)}; ${k('a')}, ${k('b')}, ${k('c')} of three bytes`
              + ` each. Put ${k('d')}, five bytes. Which keys are left, what is`
              + ` the weight, and how many times is the listener told?`,
            keys: 'c, d|c and d|two|twice|8',
            a: `${k('[c, d]')}, weight eight, told twice. The need is five, the`
              + ` room is one. ${k('a')} leaves: room four. ${k('b')} leaves:`
              + ` room seven. Each went through ${k('exit')}, so each was told.` })
          + stepRun(3, { to: 3 })
          + p(`One put, two exits, both told: the listener of unit five needed no`
            + ` change, because the loop calls the one way out. That is the case`
            + ` the loop was written for. Now two it was not.`)
          + predict({ id: 'p-s3b',
            q: `The same cache, ${k('[c, d]')}, weight eight. Put ${k('big')},`
              + ` eleven bytes, into a budget of ten. Walk the loop. What is in`
              + ` the cache when it stops?`,
            keys: 'nothing|empty|throw|exception',
            a: `Nothing. The need is eleven and the room can never pass ten. The`
              + ` loop evicts ${k('c')}, evicts ${k('d')}, then asks an empty rule`
              + ` for its coldest node.` })
          + predict({ id: 'p-s3c',
            q: `A fresh cache: ${k('a')}, ${k('b')}, ${k('c')} of three. Put`
              + ` ${k('a')} again, now eight bytes. ${k('a')} is the coldest`
              + ` entry. Who does the loop evict first?`,
            keys: 'a|itself',
            a: `${k('a')} itself: the entry the write is about to update. Then`
              + ` the update goes on with a node that is no longer in the map or`
              + ` the list.` })
          + stepRun(3, { from: 4 })
          + p(`Both threw, and look at what was true when they threw. The`
            + ` oversized put had already emptied the cache: two live entries`
            + ` gone, their listeners told, for a value that was never going to`
            + ` fit. The growing update evicted its own entry and one more, told`
            + ` the listener ${k('a')} was replaced, and left ${k('a')}`
            + ` unreadable. The sheet is clean afterwards only because the damage`
            + ` was done through ${k('exit')}; what is wrong is that it was done`
            + ` at all.`)
          + check({
            q: `Both failures have the same shape. Say it in one sentence, without`
              + ` the words "oversized" or "update".`,
            a: `The loop changes the cache while it is still finding out whether`
              + ` the write can succeed. When the answer turns out to be no, the`
              + ` changes are already made.` })
          + say(`Under a budget one put can evict many entries, and each leaves`
            + ` through the same exit, so each is told. A loop that evicts as it`
            + ` goes serves that, and fails two ways: an oversized value empties`
            + ` the cache before failing, and an update that grows can evict the`
            + ` entry it is updating.`,
          { from: 'measured', stage: S, run: R('s3.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 4
    {
      id: 'guards', kind: 'mechanism', covers: ['V6.02', 'F08'],
      short: 'Two guards, and a refusal that came too late',
      nofig: 'the two guards are two marked lines of a diff; the half-done refusal is'
        + ' drawn as two phases in the next section',
      question: 'Can the two failures be guarded one at a time?',
      parts: [
        { part: 'step4', title: 'Step 4: refuse what can never fit; never pick yourself',
          html:
          p(`Guard each failure where it happens. A value heavier than the whole`
            + ` budget can be known before the loop: compare, count it in a new`
            + ` counter ${k('CacheStats.rejected')}, and return ${k('false')}.`
            + ` ${k('write')} already returns a boolean, and ${k('put')} returns`
            + ` nothing, so the caller of ${k('put')} learns of a refusal from the`
            + ` counter. And the loop skips the node being written.`)
          + predict({ id: 'p-s4a',
            q: `Where can the cache know that ${k('big')} will never fit: before`
              + ` the loop, or only inside it? What does it compare?`,
            keys: 'before|capacity|budget',
            a: `Before. The weight of the new value against the whole capacity:`
              + ` if it is heavier than the budget, no amount of evicting helps.` })
          + predict({ id: 'p-s4b',
            q: `The loop must not pick the entry being written. It asks the rule`
              + ` for candidates coldest first. What does it do with the first`
              + ` candidate when that is the node being updated?`,
            keys: 'skip|next|continue|pass',
            a: `Skips it and takes the next one. If there is no next one, there`
              + ` is nobody to evict, and the write has to be refused.` })
          + diffBench({
            broken: { stage: S, file: STEP(3), from: 262, to: 272, word: 'step 3',
              label: 'step 3' },
            fixed: { stage: S, file: STEP(4), from: 263, to: 286, word: 'step 4',
              label: 'step 4: two guards' } })
          + p(`The loop grew a third exit of its own: if the rule has nobody else`
            + ` to offer, refuse. Run the two failures again:`)
          + stepRun(4, { to: 8 })
          + p(`Both fixed. The oversized put is refused with the three entries in`
            + ` place and nobody told. The growing update evicts the other two and`
            + ` keeps its own entry.`)
          + p(`Is that the end? In this stage every rule offers every entry, and`
            + ` then the third exit of the loop can never be reached: once the`
            + ` value fits the budget, evicting everybody else always makes room.`
            + ` But the cache does not own the rule. The rule is a strategy,`
            + ` handed in. A later unit adds entries that may not be evicted. To`
            + ` see what the loop does on that day, the lab has a stand-in: least`
            + ` recently used, except that it never offers the keys it was told`
            + ` to keep.`)
          + fileBench({ stage: S, file: 'lab/u06/steps/Withholds.java', notes: [
            { lines: '13-22', text: `A stand-in, and it says so. It breaks the`
              + ` rule's contract on purpose by leaving kept keys out of`
              + ` ${k('coldFirst()')}; a later stage does this properly, with a`
              + ` method of its own.` },
            { lines: '44-64', text: `Because ${k('keys()')} reads`
              + ` ${k('coldFirst()')}, a kept key would vanish from it. So the`
              + ` programs that use this rule list what is held by reading each`
              + ` key, and read only the sheet's lines about the budget.` },
            { lines: '66-72', text: `The whole refusal: a kept node is not`
              + ` offered.` },
          ] })
          + predict({ id: 'p-s4',
            q: `Budget ${g(10)}; ${k('a')}, ${k('b')}, ${k('c')} of three; the`
              + ` rule keeps ${k('c')}. Put ${k('d')}, eight bytes. It is not`
              + ` heavier than the budget, so the first guard passes. What does`
              + ` the cache hold afterwards?`,
            keys: 'c|only c|just c',
            a: `Only ${k('c')}. The loop evicts ${k('a')}, evicts ${k('b')},`
              + ` finds nobody else offered, and refuses. ${k('d')} was never`
              + ` stored. Two entries were evicted for a put that did not`
              + ` happen.` })
          + stepRun(4, { from: 9 })
          + p(`The put was refused, and the cache went from nine bytes of live`
            + ` entries to three. A caller who retries, or who treats a refusal as`
            + ` harmless, has lost two entries each time. Step 3's failure is`
            + ` back, by a third door.`)
          + check({
            q: `A third guard could catch this case too. Why is one more guard`
              + ` the wrong repair?`,
            a: `Because the guards are a list of the ways to fail that someone`
              + ` thought of. Each new reason to refuse, a kept entry now, a`
              + ` test at the door later, needs its own guard written before the`
              + ` loop, and the loop still mutates as it goes. The repair is to`
              + ` change the loop so that it cannot matter how many reasons there`
              + ` are.` })
          + say(`Guards before the loop fix the failures you thought of. A put`
            + ` that finds out half way that it cannot fit has already evicted:`
            + ` here ${n('2', S, R('s4.txt'))} entries were gone when it was`
            + ` refused.`,
          { from: 'measured', stage: S, run: R('s4.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 5
    {
      id: 'decide', kind: 'mechanism', covers: ['K06', 'F08', 'V6.02'],
      short: 'Decide, then mutate',
      question: 'How does a refused put leave the cache exactly as it was?',
      parts: [
        figPhases,
        { part: 'step5', title: 'Step 5: the loop only reads; the write acts on its answer',
          html:
          p(`Split the loop in two. The first half walks the same candidates in`
            + ` the same order and adds up what they WOULD free. It evicts nobody.`
            + ` It answers with the list of entries that would have to leave, or`
            + ` with ${k('null')} if no list is enough. The second half takes a`
            + ` list and lets each one go. The name of the habit is`
            + ` ${t('decide, then mutate')}, and the first half is a method,`
            + ` ${k('selectVictims(need, self)')}.`)
          + predict({ id: 'p-s5a',
            q: `The first half must hand the second half everything it needs, so`
              + ` that the second half asks no more questions. What does it`
              + ` return when the write can go ahead, and what when it cannot?`,
            keys: 'list|victims|null|nothing',
            a: `The list of entries that have to leave, which is empty when`
              + ` there is already room. And ${k('null')} when no list is`
              + ` enough. Three answers, one return type.` })
          + p(`Its cost, before you read it: one pass over as many candidates as`
            + ` it takes. If ${k('v')} entries leave, it looks at ${k('v')} nodes,`
            + ` or one more when the entry being written is among them. A put`
            + ` that fits looks at none. Only a refusal walks every node the rule`
            + ` offers, which is linear in the size of the cache, and it is the`
            + ` rare case.`)
          + diffBench({
            broken: { stage: S, file: STEP(4), from: 263, to: 286, word: 'step 4',
              label: 'step 4: evicts while it finds out' },
            fixed: { stage: S, file: STEP(5), from: 264, to: 279, word: 'step 5',
              label: 'step 5: decide, then mutate' } })
          + flow(`The rest of ${k('write')} is as it was. The walk that used to`
            + ` be inside it is now the method after it:`)
          + diffBench({
            broken: { stage: S, file: STEP(4), from: 307, to: 308, word: 'step 4',
              label: 'step 4: the end of write' },
            fixed: { stage: S, file: STEP(5), from: 300, to: 319, word: 'step 5',
              label: 'step 5: the end of write, and selectVictims' } })
          + p(`Read the right side top to bottom. The two reasons to refuse, too`
            + ` heavy and no set of victims, end in ONE ${k('if')}. Above that`
            + ` ${k('if')} nothing writes. Below it nothing can fail. The first`
            + ` guard of step 4 is still there as the left arm of the`
            + ` conditional; the second, never pick yourself, is the`
            + ` ${k('self')} parameter.`)
          + predict({ id: 'p-s5',
            q: `The run that step 4 got wrong: the rule keeps ${k('c')}; put`
              + ` ${k('d')}, eight bytes. What does ${k('selectVictims')} return,`
              + ` and what has changed when ${k('write')} returns?`,
            keys: 'null|nothing',
            a: `${k('null')}: after ${k('a')} and ${k('b')} the room would be`
              + ` seven, the need is eight, and nobody else is offered. Nothing`
              + ` has changed except the counter of refusals. The two entries it`
              + ` looked at were only looked at.` })
          + predict({ id: 'p-s5b',
            q: `Next in the same run: put ${k('e')}, four bytes, into the cache`
              + ` that still holds ${k('a')}, ${k('b')}, ${k('c')} at weight`
              + ` nine. How many entries leave?`,
            keys: 'one|1|a',
            a: `One, ${k('a')}. The room is one, the need is four, and ${k('a')}`
              + ` frees three. The walk stops as soon as it is enough.` })
          + stepRun(5)
          + p(`Before and after the refused put are the same line. Then a put the`
            + ` rule can serve evicts exactly one entry, and an update that grows`
            + ` evicts the two others and replaces its own value.`)
          + p(`Step 5's file and the stage's cache are the same file. A program`
            + ` compared them:`)
          + run({ stage: S, file: R('s5-is-the-stage.txt'), by: 'lab/u06/run-all.sh' })
          + check({
            q: `${k('selectVictims')} is called under the lock, and the victims`
              + ` leave a few lines later. Could the list be out of date by then?`,
            a: `No. The lock is held from before the decision until after the`
              + ` last exit, so nothing else can run in between. Decide-then-`
              + `mutate without the lock would be a check and an act with a gap`
              + ` between them. With it, the two phases are one step to everybody`
              + ` else.` })
          + check({
            q: `What does this run NOT prove?`,
            a: `That a refusal can happen in this stage's product at all for a`
              + ` value that fits the budget. It cannot: every rule built so far`
              + ` offers every entry. The refusal was forced with a stand-in`
              + ` rule from the lab. The claim that stands on the product's own`
              + ` rules is the oversized value, and the oracle further down`
              + ` checks that one on every put.` })
          + say(`A write first decides everything that could refuse it, and only`
            + ` then changes anything. selectVictims returns the entries that`
            + ` would have to leave, or null, and touches nothing; a refused put`
            + ` leaves the cache exactly as it was.`,
          { from: 'measured', stage: S, run: R('s5.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 6
    {
      id: 'walk', kind: 'mechanism', covers: ['V6.02', 'K06'],
      short: 'Eight writes, stepped',
      nofig: 'the stepper draws the nodes and their weights, frame by frame, from a'
        + ' recording of the finished cache',
      question: 'Given the weights, who leaves at each put, and when does nobody?',
      parts: [
        p(`The finished cache, budget ${g(10)}, least recently used, through`
          + ` eight writes. The number after each key is its weight. Answer`
          + ` before each step that asks.`),
        stepper({
          id: 'st-bytes',
          caption: 'Budget ten bytes; eight writes on the finished cache.',
          tracks: [{ label: 'budget 10', stage: S, rec: R('trace-bytes.json'),
            by: 'lab/u06/drivers/Trace.java' }],
          predicts: {
            3: { about: 'put d, 5 bytes', keys: 'a|b|two',
              q: 'Weight nine of ten. d needs five. Who leaves, and what is the'
                + ' weight after?',
              a: 'a and b, the two coldest: one free, plus three, plus three, is'
                + ' seven. Weight eight.' },
            4: { about: 'put big, 11 bytes', keys: 'nothing|nobody|refuse|none',
              q: 'Eleven bytes into a budget of ten. What changes?',
              a: 'Nothing. It is refused before anybody is looked at; c and d'
                + ' stay, weight eight.' },
            5: { about: 'put c, 8 bytes', keys: 'd',
              q: 'c is held at three bytes and is the coldest. It grows to eight.'
                + ' The need is five, two are free. Who leaves?',
              a: 'd. The walk skips c itself, takes d, and that frees five. c'
                + ' stays, now eight bytes, and moves to the hot end.' },
            7: { about: '5 ticks pass; put e, 2 bytes', keys: 't|expired|nobody|no live',
              q: 'The cache is full: c of eight, t of two, and t has just'
                + ' expired. e needs two. Is a live entry evicted?',
              a: 'No. The write clears the expired first, so t gives its two'
                + ' bytes back and e fits. c is not touched.' },
          },
        }),
        run({ stage: S, file: R('trace.txt'), by: 'lab/u06/drivers/Trace.java' }),
        check({
          q: `In the frame for ${k('put big')}, nothing moved, not even the order.`
            + ` Why does a refused put not count as a use of anything?`,
          a: `Because it changed nothing, and the order is part of the cache. A`
            + ` refusal that moved an entry to the hot end would be a refused put`
            + ` that changed who leaves next.` }),
        say(`Under a byte budget the victims are taken coldest first until the`
          + ` room is enough; the entry being written is never one of them; the`
          + ` expired give their bytes back before anyone live is asked.`,
        { from: 'measured', stage: S, run: R('trace.txt') }),
      ],
    },

    // ------------------------------------------------------------------ 7
    {
      id: 'result', kind: 'result', covers: ['K06', 'V6.02'],
      short: 'The stage\'s files',
      nofig: 'the section is the finished files themselves, each shown whole with'
        + ' its notes; the drawings of what they do are in the steps above',
      question: 'What do you hand over?',
      parts: [
        p(`Step 5 is the product. In the folders a reviewer expects it is one new`
          + ` file in ${k('strategies/')}, one new entry file, and added lines in`
          + ` ${k('Node')}, ${k('CacheStats')}, ${k('Audit')},`
          + ` ${k('CacheBuilder')}, ${k('Cache')} and ${k('Main')}. Typed in this`
          + ` order: the interface, the three models, ${k('CacheBuilder')}, the cache, the`
          + ` entry files. Nothing in them is new; each line came out of a step`
          + ` above. No rule file changes, and no method of the cache changed its`
          + ` signature.`),
        defend({
          lead: ` Six things have been decided. Say each one aloud, with its`
            + ` reason, as you would to someone who asked "why?":`,
          items: [
            `Why the cost of an entry is a function the caller hands in, and not`
              + ` something the cache works out.`,
            `Why the weigher runs in ${k('newNode')}, before the lock.`,
            `Why the weight is stored on the node and not asked for again.`,
            `Why the count needs no code of its own.`,
            `Why ${k('selectVictims')} returns a list and evicts nobody.`,
            `Why a refusal is a counter and a ${k('false')}, not an exception.`,
          ],
        }),
        fileBench({ stage: S, file: 'strategies/Weigher.java', notes: [
          { lines: '7-8', text: `Step 2. One method, so a caller writes it as a`
            + ` lambda. It returns an ${k('int')}: one entry's cost. The total in`
            + ` the cache is a ${k('long')}.` },
        ] }),
        flow(`The node carries what the weigher said.`),
        fileBench({ stage: S, file: 'models/Node.java', notes: [
          { lines: '17', text: `Step 2. The default of one is the count: a node`
            + ` nobody weighed costs one slot.` },
        ] }),
        flow(`The counters gain the refusals.`),
        fileBench({ stage: S, file: 'models/CacheStats.java', notes: [
          { lines: '12', text: `Step 4. How a caller of ${k('put')}, which`
            + ` returns nothing, learns that a write was refused.` },
          { lines: '46', text: `And the copy handed out carries it.` },
        ] }),
        flow(`The audit, which the sheet reads, gains the total and each entry's`
          + ` weight, so that the two can be compared.`),
        fileBench({ stage: S, file: 'models/Audit.java', notes: [
          { lines: '25-26', text: `What the cache says it weighs, and what each`
            + ` live entry weighs. The sheet adds up the second and compares.` },
        ] }),
        flow(`The models are ready. ${k('CacheBuilder')} takes the weigher.`),
        fileBench({ stage: S, file: 'services/CacheBuilder.java', notes: [
          { lines: '28', text: `Step 2. The neutral default: with no weigher the`
            + ` capacity is a count, and every earlier entry file prints what it`
            + ` printed.` },
          { lines: '88-95', text: `The capacity keeps its name and its type. What`
            + ` it is measured in is whatever the weigher returns.` },
        ] }),
        flow(`Then the cache. Its marks are computed from the recorded diff`
          + ` against unit five's stage.`),
        fileBench({ stage: S, file: 'services/Cache.java', notes: [
          { lines: '46-47', text: `Step 2: the weigher, and the running total.` },
          { lines: '251-256', text: `Step 2. The caller's code, called before the`
            + ` lock is taken. The null test is for a later stage that builds a`
            + ` node with no value yet.` },
          { lines: '270-279', text: `Step 5, the decide block. The need of an`
            + ` update is a difference and can be negative. Too heavy, or no set`
            + ` of victims, is one refusal. Only after that ${k('if')} does`
            + ` anything leave.` },
          { lines: '288-289', text: `Step 2: an update moves the total by the`
            + ` difference, and the node takes the new weight.` },
          { lines: '296', text: `Step 2: a new entry adds its weight.` },
          { lines: '308-319', text: `Step 5. Reads only. An empty list means "it`
            + ` already fits"; ${k('null')} means "it cannot". The ${k('self')}`
            + ` test is step 4's second guard.` },
          { lines: '363', text: `Step 2. The one way out gives the weight back,`
            + ` whatever the cause.` },
          { lines: '515', text: `For the sheet: the total.` },
          { lines: '520', text: `For the sheet: each live entry's weight.` },
        ] }),
        flow(`The entry file of this concern: a budget of ten bytes, a put with`
          + ` two exits, the refusal, the update that grows, the expired first,`
          + ` and the count.`),
        fileBench({ stage: S, file: 'BytesMain.java', notes: [
          { lines: '15-20', text: `One cache with a clock, a weigher and a`
            + ` listener: three concerns on one product.` },
          { lines: '37-41', text: `The refusal: the keys and the weight are`
            + ` printed after it, and the listener's list is empty.` },
          { lines: '44-46', text: `${k('c')} is the coldest entry and grows; it`
            + ` is not its own victim.` },
          { lines: '51-55', text: `${k('t')} expires; the next put clears it`
            + ` first.` },
          { lines: '59-64', text: `No weigher: three long values, capacity two,`
            + ` weight two.` },
        ] }),
        flow(`Run, it prints six lines of state. The third is one put with two`
          + ` exits; the fourth is the refusal, with the listener's list empty.`),
        run({ stage: S, file: R('bytes.txt'), by: 'BytesMain.java' }),
        flow(`${k('Main')} gains a requirement and one line of ledger. Its demo is`
          + ` untouched.`),
        fileBench({ stage: S, file: 'Main.java', notes: [
          { lines: '22-23', text: `The requirement, numbered after the earlier`
            + ` ones.` },
          { lines: '47', text: `The ledger: one class, and the stage that added`
            + ` it.` },
        ] }),
        p(`${k('Main')} still builds its cache with ${k('new Cache<>(2)')}, so it`
          + ` is the test of the neutral default: with the weigher left alone, the`
          + ` stage prints what stage one printed.`),
        run({ stage: S, file: R('main.txt'), by: 'Main.java' }),
        p(`And the files this stage did not touch. A byte budget reached none of`
          + ` the eviction rules, none of the expiry classes, and none of the`
          + ` earlier entry files:`),
        pointedAt(S, [
          'ExitsMain.java', 'ExpiryMain.java', 'RulesMain.java', 'ThreadsMain.java',
          'models/Clock.java', 'models/ExpiryHeap.java', 'models/ManualClock.java',
          'models/NodeList.java', 'models/RemovalCause.java',
          'models/RemovalEvent.java', 'strategies/ClockPolicy.java',
          'strategies/EvictionPolicy.java', 'strategies/ExpireAfterAccess.java',
          'strategies/ExpireAfterWrite.java', 'strategies/ExpiryPolicy.java',
          'strategies/FifoPolicy.java', 'strategies/LfuPolicy.java',
          'strategies/LruPolicy.java', 'strategies/Policies.java',
          'strategies/RemovalListener.java',
        ].map(file => ({ file, why: 'as unit five left it' }))),
      ],
    },

    // ------------------------------------------------------------------ 8
    {
      id: 'against', kind: 'result', covers: ['V6.02', 'F09'],
      short: 'Against expiry, the listener, the lock, the count',
      nofig: 'the section is two runs, each line of which is one earlier concern'
        + ' meeting the budget; the state they talk about is the one the stepper'
        + ' above draws',
      question: 'What happens where the budget meets what the cache already had?',
      parts: [
        p(`A concern that is stacked has to hold against everything under it.`
          + ` Five meetings, one program, on the finished stage:`),
        run({ stage: S, file: R('interactions.txt'),
          by: 'lab/u06/drivers/Interactions.java' }),
        table(['the meeting', 'what was forced', 'what the run shows'], [
          ['weight and expiry',
            `the expired entry is the HOTTEST, so the rule would offer two live`
            + ` entries before it`,
            `only the expired entry left, with the cause EXPIRED; the write`
            + ` clears what is due before it decides`],
          ['where that stops',
            `more entries expired at once than one write will clear`,
            `${n('16', S, R('interactions.txt'))} were cleared, and`
            + ` ${n('2', S, R('interactions.txt'))} live entries were evicted`
            + ` while ${n('4', S, R('interactions.txt'))} expired ones were still`
            + ` held. The clearing is bounded per write on purpose, so the`
            + ` promise is "first, up to the bound"`],
          ['weight and the listener',
            `one put that needs five entries gone`,
            `five exits counted, five told, each once, coldest first, and`
            + ` nothing left undelivered`],
          ['weight and the lock',
            `a weigher that waits for another thread to get an answer from the`
            + ` cache`,
            `the other thread was answered, so the lock was free while the`
            + ` weigher ran`],
          ['weight and the count',
            `${n('20000', S, R('interactions.txt'))} random operations on unit`
            + ` five's cache and on this one with no weigher`,
            `the same keys after every operation, and the same`
            + ` ${n('7533', S, R('interactions.txt'))} evictions`],
        ]),
        check({
          q: `The second line is a limit. Is it a bug?`,
          a: `It is a trade made in the expiry unit: a write clears at most a`
            + ` fixed number of expired entries so that no single put pays for a`
            + ` thousand. The price shows here. If it mattered, the repair is in`
            + ` the decide phase: let ${k('selectVictims')} prefer a candidate`
            + ` whose deadline has passed. Say the limit before the interviewer`
            + ` finds it.` }),
        { part: 'liar', title: 'A weigher that lies',
          html:
          p(`The cache believes its weigher. It has no other way to know. So`
            + ` what does a wrong answer do? Four lies, each run:`)
          + predict({ id: 'p-liar',
            q: `The values are ${k('StringBuilder')}s, weighed by their length:`
              + ` three entries of three. After they are stored, the caller`
              + ` appends a hundred characters to each. What does the cache say`
              + ` it weighs, and does the sheet complain?`,
            keys: 'nine|9|no|clean',
            a: `Nine, and the sheet is clean. The sheet compares the cache's`
              + ` total with the sum of the weights the cache stored. Both are`
              + ` the old numbers. Nothing inside the cache is inconsistent; it`
              + ` is the world that moved.` })
          + run({ stage: S, file: R('liar.txt'), by: 'lab/u06/drivers/Liar.java' })
          + table(['the lie', 'what the cache does', 'who has to prevent it'], [
            ['the value grows after it was weighed',
              `holds ${n('309', S, R('liar.txt'))} characters while saying nine;`
              + ` the weight is corrected only when the key is written again`,
              'the caller: store values that do not change, or put again after'
              + ' changing one'],
            ['the weigher says zero',
              `holds ${n('1000', S, R('liar.txt'))} entries under a budget of`
              + ` ten: an entry that costs nothing is never a reason to evict`,
              'the caller; a cache could refuse a weight below one, and this one'
              + ' does not'],
            ['the weigher says a negative number',
              'the total goes down, so the liar makes room for others: fifteen'
              + ' bytes held beside it under a budget of ten',
              'the same; a stricter cache would throw on a negative weight in '
              + k('newNode')],
            ['the weigher throws',
              'the put throws to the caller before the lock was ever taken;'
              + ' nothing changed and the next put works',
              'nobody: this is decide-then-mutate again, one phase earlier'],
          ])
          + check({
            q: `The sheet was clean after all four. What does that tell you about`
              + ` the sheet?`,
            a: `That it checks the cache against itself: the total equals the sum`
              + ` of the stored weights, and is within the budget. It cannot`
              + ` check the weigher against the world. A weight is a claim the`
              + ` caller makes, and the budget is only as true as that claim.` })
          + say(`The cache weighs a value once, when it is written, and trusts`
            + ` the answer. A value that grows afterwards, or a weigher that says`
            + ` zero, takes the cache past its real budget with every invariant`
            + ` intact: here ${n('309', S, R('liar.txt'))} characters held`
            + ` against a stated weight of nine.`,
          { from: 'measured', stage: S, run: R('liar.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 9
    {
      id: 'sheet', kind: 'result', covers: ['K06', 'F08'],
      short: 'Store, then weigh: the wrong version, and the sheet',
      nofig: 'a wrong version beside the fixed one and the runs of both; the two'
        + ' phases it gets backwards are drawn above',
      question: 'What does the obvious version do when it has to refuse?',
      parts: [
        { part: 'wrong', title: 'The version most people write first',
          html:
          p(`There is a shorter way to write this stage, and it is the one most`
            + ` people write: store the value, add its weight, then evict until`
            + ` the total is back under the budget. It reads well. It is also`
            + ` what the earlier prep's cache did for an update, and it is kept`
            + ` there as an exhibit:`
            + ` ${c3('u22', 'weight', 'capacity in bytes, and the put of a held key that stored first')}.`
            + ` Here is the same idea on this cache, in the lab. The decide`
            + ` block is gone from the top, and a loop is added at the bottom:`)
          + diffBench({
            broken: { stage: S, file: 'lab/u06/wrong/Cache.java', from: 262, to: 268,
              word: 'store first', label: 'wrong: nothing is decided' },
            fixed: { stage: S, file: 'services/Cache.java', from: 264, to: 280,
              word: 'this stage', label: 'this stage: decide first' } })
          + flow(`Between those lines and the next, both versions store the value`
            + ` the same way. Then the end of the method:`)
          + diffBench({
            broken: { stage: S, file: 'lab/u06/wrong/Cache.java', from: 285, to: 304,
              word: 'store first', label: 'wrong: weigh after storing' },
            fixed: { stage: S, file: 'services/Cache.java', from: 297, to: 301,
              word: 'this stage', label: 'this stage: nothing left to do' } })
          + predict({ id: 'p-wrong',
            q: `Budget ${g(10)}; ${k('a')}, ${k('b')}, ${k('c')} of three. The`
              + ` wrong version is given ${k('big')}, eleven bytes. It throws.`
              + ` What does the cache hold when the caller catches the`
              + ` exception?`,
            keys: 'big|11|eleven|only big',
            a: `Only ${k('big')}, at a weight of eleven under a budget of ten.`
              + ` It was stored first. Then the loop evicted all three live`
              + ` entries trying to make it fit, ran out, and threw. The caller`
              + ` was told "no" and the cache did everything a "yes" would have`
              + ` done, and more.` })
          + run({ stage: S, file: R('wrong.txt'), by: 'lab/u06/drivers/WrongRun.java' })
          + p(`Both refusals of the wrong version leave the cache over its`
            + ` budget, and the sheet's new line catches both. In the second, the`
            + ` case of the earlier prep, ${k('a')} reads back as the eight-byte`
            + ` value that was "refused". The finished cache refuses the same two`
            + ` writes with every key, value and weight where it was.`)
          + check({
            q: `The wrong version could undo what it did before it throws. Why`
              + ` is that worse than deciding first?`,
            a: `Because the things it did are not all undoable. The listener has`
              + ` been told of the evictions; in a later unit a store has been`
              + ` written to. An exit that was told cannot be untold. Deciding`
              + ` first means there is nothing to undo.` }) },
        { part: 'sheet', title: 'The sheet and the oracle, grown',
          html:
          p(`The invariant sheet had "never more entries than the capacity".`
            + ` That line is now a special case, so its check is gone and one in`
            + ` bytes takes its place, ${k('I9')}: the weight the cache states is`
            + ` the sum of the weights of its live entries, and it is within the`
            + ` budget. After EVERY operation, not only at the end.`)
          + fileBench({ stage: S, file: 'lab/oracle/Invariants.java', notes: [
            { lines: '30', text: `The old count check is removed and its`
              + ` comment kept: with a weigher of one, the new check is this one.` },
            { lines: '48-58', text: `Two tests. The sum catches a path that`
              + ` forgot to add or subtract. The bound catches a write that`
              + ` stored before it knew.` },
          ] })
          + p(`The second new rule needs a before and an after, so it lives in`
            + ` the oracle: ${k('I21')}, a refused put changes nothing. The`
            + ` oracle now runs every cache with a weigher of one to four bytes`
            + ` under a budget of twenty. Around each put it takes an audit`
            + ` before and after; if the refusal counter moved, the live keys and`
            + ` weights of the two audits must be equal.`)
          + fileBench({ stage: S, file: 'lab/oracle/RandomOps.java', notes: [
            { lines: '127', text: `Every cache the oracle builds is weighed, so`
              + ` every earlier rule is checked under a budget too.` },
            { lines: '134-135', text: `The before: an audit, and the refusal`
              + ` counter.` },
            { lines: '150-156', text: `The after. Not refused: the model takes`
              + ` the put. Refused: before and after must hold the same live`
              + ` entries with the same weights.` },
            { lines: '225-237', text: `"Live" leaves out entries whose deadline`
              + ` has passed: a refused put may still clear the expired, and`
              + ` that is not a change anyone can see.` },
          ] })
          + p(`Six seeds, every rule, every earlier concern still switched on.`
            + ` It made ${n('267424', S, R('oracle.txt'))} operations and`
            + ` ${n('72030', S, R('oracle.txt'))} checks of the sheet:`)
          + run({ stage: S, file: R('oracle.txt'),
            by: 'lab/oracle/RandomOps.java' })
          + check({
            q: `Under a budget of twenty with weights of one to four, how often`
              + ` does the oracle's ${k('I21')} check fire?`,
            a: `Never, on this stage: no value is heavier than the budget, and`
              + ` no rule here withholds an entry, so no put is refused. The`
              + ` check is in place for the stages that add a reason to refuse.`
              + ` What exercises a refusal today is the entry file, the wrong`
              + ` run above and the grader below. Say that plainly; a check that`
              + ` never fired is not evidence.` })
          + say(`Store-then-weigh answers "no" with the cache already changed:`
            + ` over its budget, entries evicted and their listeners told. The`
            + ` sheet's byte invariant catches it at the operation where it`
            + ` happens.`,
          { from: 'measured', stage: S, run: R('wrong.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 10
    {
      id: 'names', kind: 'result', covers: ['K06'],
      short: 'Patterns and principles',
      nofig: 'a table of names against code already drawn above',
      question: 'Which patterns and principles does this stage use?',
      parts: [
        p(`"Which patterns did you use, and why?" Each name below has code behind`
          + ` it in this stage, and each was built before it was named.`),
        table(['name', 'where in the code', 'the line to say', 'what it bought here',
          'where it would be wrong'], [
          [`Strategy`,
            `${k('Weigher')}; ${k('Cache.weigher')}`,
            `"What an entry costs is a strategy the caller hands in; the cache`
            + ` only adds the numbers up."`,
            `bytes, characters or a count are one lambda each; the cache changed`
            + ` by the lines marked above and no rule file changed`,
            `if every entry costs the same. Then it is a count, and unit one was`
            + ` right to have no weigher`],
          [`Null object, as a neutral default`,
            `${k('(key, value) -> 1')} in ${k('CacheBuilder')}; ${k('Node.weight = 1')}`,
            `"With no weigher there is still a weigher: one that says one. So`
            + ` there is a single code path, and the count is a special case of`
            + ` it."`,
            `no ${k('if (weigher == null)')} anywhere, and`
            + ` ${n('20000', S, R('interactions.txt'))} operations matched unit`
            + ` five's cache with ${n('0', S, R('interactions.txt'))}`
            + ` differences`,
            `when "absent" must be told apart from "present and trivial". The`
            + ` listener is like that: no listener means no events are queued at`
            + ` all, so it stays a null test`],
          [`Command-query separation`,
            `${k('selectVictims')} against the loop under it in ${k('write')}`,
            `"The method that answers changes nothing, and the code that changes`
            + ` things asks no more questions."`,
            `a refused put left the cache as it was, where the loop of step 4`
            + ` had already evicted ${n('2', S, R('s4.txt'))}`,
            `where asking and acting must be one step and no lock joins them.`
            + ` Here the lock is held across both, so separating them is safe`],
          [`All or nothing (the strong guarantee)`,
            `the single ${k('if (victims == null)')} in ${k('write')}`,
            `"Every reason to refuse is checked before the first change, so a`
            + ` failed write has no effects to undo."`,
            `the wrong version threw with the cache at eleven of ten; this one`
            + ` refuses at nine of ten`,
            `when deciding costs as much as doing and failure is very rare; then`
            + ` do, and undo on failure. It needs every step to be undoable, and a`
            + ` listener that was told is not`],
          [`Open/closed principle`,
            `${k('Cache')} against the caller's weigher`,
            `"A new unit of capacity is a new lambda. The cache is closed to`
            + ` edits for it."`,
            `the oracle, the entry file and the lab use four different weighers`
            + ` on the same class`,
            `claimed for this stage as a whole: adding the seam did edit the`
            + ` cache, the node and ${k('CacheBuilder')}. It is closed from here on`],
          [`Single responsibility`,
            `${k('newNode')} weighs, ${k('selectVictims')} decides, ${k('exit')}`
            + ` removes`,
            `"Each of the three has one reason to change: how a cost is found,`
            + ` who leaves, what leaving means."`,
            `the resize rep below needs no new eviction code: it calls the last`
            + ` two`,
            `taken as "one method per line". ${k('write')} still does several`
            + ` things in a fixed order, and splitting it further would hide the`
            + ` order, which is the point`],
        ]),
        p(`Three names an interviewer may offer that this code does NOT have.`
          + ` Decorator: the budget is not a wrapper around a cache that counts;`
          + ` it is in the one cache, which is the rule of this whole build.`
          + ` Template method: ${k('write')} has a fixed order of steps, but no`
          + ` subclass fills any of them in. Transaction: decide-then-mutate`
          + ` gives all-or-nothing for one write; it has no log and no rollback,`
          + ` and several writes are not made one.`),
      ],
    },

    // ------------------------------------------------------------------ 11
    {
      id: 'rebuild', kind: 'practice', covers: ['K06', 'V6.02', 'V6.03', 'S5'],
      short: 'Rebuild it, then resize it live',
      nofig: 'two drills: the reader produces the code, so nothing is drawn for them',
      question: 'Can you put the budget into your own cache, and change it while it runs?',
      parts: [
        ladder([
          { name: 'Read', text: ' the five steps above, each with its run.' },
          { name: 'Fill in', text: ' the lines of the write path that carry the'
            + ' weight and the decision.' },
          { name: 'Cold', text: ' the budget from unit five\'s stage; then a'
            + ' resize in ten minutes.' },
        ]),
        p(`First the lines that carry the unit. Ten are blank: the need, the`
          + ` refusal, the loop that lets the victims go, the three places the`
          + ` total moves, and four lines of ${k('selectVictims')}.`),
        completion({ stage: S, file: 'services/Cache.java', from: 264, to: 319,
          blank: [270, 273, 277, 278, 288, 289, 296, 309, 313, 316],
          hint: 'Above the if, only read. In the walk: skip yourself, add what the'
            + ' candidate would free, stop when it is enough.' }),
        p(`Then the rebuild. A follow-up reaches this stage; a round does not`
          + ` open here. So you start from unit five's stage, not from an empty`
          + ` folder: copy ${k('prep/code/stages/stage-05-exits')} (its`
          + ` ${k('models/')}, ${k('services/')}, ${k('strategies/')} and`
          + ` ${k('Main.java')}) into ${k('prep/drills/u06')} and grow it. The`
          + ` path is the one you read:`),
        steps([
          `${k('strategies/Weigher')}: say who knows the cost, then type the one`
            + ` method.`,
          `${k('Node.weight')}, starting at one. In ${k('CacheBuilder')}: the`
            + ` field with its default, and the method.`,
          `In the cache: the weigher, the total. Weigh in ${k('newNode')}. Say`
            + ` why there.`,
          `The total follows the entry: insert, update, ${k('exit')}. Add`
            + ` ${k('weight')} and ${k('weights')} to the audit.`,
          `${k('CacheStats.rejected')}, and its line in ${k('copy')}.`,
          `${k('selectVictims(need, self)')}. Say its cost and what`
            + ` ${k('null')} means before typing it.`,
          `The decide block in ${k('write')}. Say aloud: above this ${k('if')}`
            + ` nothing writes.`,
          `Run ${k('Main')}: it must print what it printed.`,
        ]),
        cold({
          minutes: 15, stage: S, grader: 'lab/u06/drill/grade.sh',
          prompt: `Starting from a copy of unit five's stage in`
            + ` ${k('prep/drills/u06')}: make the capacity a budget in whatever`
            + ` a weigher returns, with a put that changes nothing when it is`
            + ` refused. No notes, no page.`,
          print: [
            'You have the cache of unit five: one lock, expiry, a listener told of'
              + ' every exit.',
            'CacheBuilder.weigher(w) takes a function from a key and a value to'
              + ' an int. With it, capacity(n) is a budget in that unit.',
            'With no weigher nothing changes: new Cache(n) holds n entries.',
            'One put may evict several entries, coldest first; each is told to'
              + ' the listener once.',
            'A value heavier than the whole budget is refused. An update that'
              + ' grows never evicts its own entry.',
            'A refused put changes nothing: no entry leaves, no listener is told,'
              + ' the old value of the key stays. stats().rejected counts it.',
            'The expired give their room back before a live entry is evicted.',
            'The weigher is the caller\'s code: it never runs under the lock.',
          ],
        }),
        p(`Run the grader from this stage's folder,`
          + ` ${k('prep/code/stages/stage-06-bytes')}. It reads your folder`
          + ` through ${k('CacheBuilder')}, ${k('put')}, ${k('get')}, ${k('peek')},`
          + ` ${k('keys')}, ${k('stats')} and what the listener hears. It never`
          + ` reads a weight out of your cache: it knows the weigher it handed`
          + ` in and adds up for itself. This is what it prints for the finished`
          + ` files of this stage:`),
        run({ stage: S, file: R('grade-reference.txt'),
          by: 'lab/u06/drill/grade.sh' }),
        p(`It cannot see WHERE your weigher runs; a weigher called under the`
          + ` lock passes it. And checks seven and eight use a stand-in rule of`
          + ` the grader's own that keeps one key back, the same trick as the`
          + ` lab's. A cache that evicts as it goes fails exactly those two.`),
        { part: 'absorb', title: 'Ten minutes: change the budget while it runs',
          html:
          p(`The round's version of this unit is one sentence, late, with the`
            + ` clock running: "can I resize it at run time?". Growing is`
            + ` nothing. Shrinking is the question: the cache may suddenly hold`
            + ` more than it is allowed. Do it on your rebuilt stage, or on a`
            + ` copy of this stage's files. For more follow-ups of this kind,`
            + ` thrown one after another, see`
            + ` ${c3('u45', 'pivot', 'the pivot you did not see coming')}.`)
          + say(`A cache whose entries each have a size is asked for in the`
            + ` newer question-bank rows, an Amazon round among them; changing a`
            + ` limit on a running cache is a follow-up asked of every design.`,
          { from: 'sourced', source: 'research/DELTA.md' })
          + cold({
            minutes: 10, stage: S, grader: 'lab/u06/drill/absorb.sh',
            prompt: `Add ${k('resize(n)')} to the cache in`
              + ` ${k('prep/drills/u06')}: the budget becomes ${k('n')} on a live`
              + ` cache. Say aloud, before you type, which existing methods you`
              + ` will call and which lines you will not touch.`,
            print: [
              'cache.resize(n) changes the budget of a live cache.',
              'If the cache now holds more than n, the coldest entries leave'
                + ' until it fits.',
              'Every one of those exits is told to the listener, once, as an'
                + ' eviction.',
              'From then on n is the budget: later puts are held to it.',
              'resize(0) or less is refused, as it is at construction, and'
                + ' changes nothing.',
              'It is one more operation on a cache other threads are using.',
            ],
          })
          + p(`Before you start, the grader says this about the stage as it`
            + ` stands, with no such method in it. The last line is the lab's`
            + ` own: it records that the grader did refuse.`)
          + run({ stage: S, file: R('absorb-before.txt'),
            by: 'lab/u06/drill/absorb.sh' })
          + p(`And this about a reference answer, which is in the stage's lab`
            + ` and not on this page:`)
          + run({ stage: S, file: R('absorb-reference.txt'),
            by: 'lab/u06/drill/absorb.sh' })
          + check({
            q: `AFTER your attempt: did you write a new loop that evicts? And`
              + ` what should a resize do if it cannot be met?`,
            a: `You should not have needed one. A shrink is one more operation`
              + ` that needs room: set the new budget, ask`
              + ` ${k('selectVictims')} for a need of zero with nobody excluded,`
              + ` and let the list go through ${k('exit')}, under the lock, with`
              + ` the events delivered after it. If the answer is ${k('null')},`
              + ` put the old budget back and refuse: a refused resize changes`
              + ` nothing either. In this stage that cannot happen; with entries`
              + ` that may not be evicted it can, and the reference answer`
              + ` already handles it. The field ${k('capacity')} was never`
              + ` ${k('final')} for this reason.` }) },
      ],
    },
  ],

  card: {
    one: 'A write first decides everything that could refuse it, reading only, and'
      + ' only then changes anything. The capacity is a budget in whatever the'
      + ' caller\'s weigher returns; with no weigher it returns one.',
    say: '"The weigher is the caller\'s function and runs outside the lock; the'
      + ' weight is kept on the node and summed in the cache. A put asks'
      + ' selectVictims who would have to leave, and if the answer is nobody can,'
      + ' it is refused with the cache exactly as it was."',
    carries: 'Decide, then mutate. Every later reason to refuse a write joins the'
      + ' decide block; nothing after the one if may fail.',
    reverses: 'Units one to five evicted exactly one entry for a new key into a'
      + ' full cache. Now it is as many as the weight needs, or none and a refusal.',
  },
};
