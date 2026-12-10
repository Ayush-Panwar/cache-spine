'use strict';
// Unit 5: every exit told once. The cache of stage four removes an entry by hand in
// three places and tells nobody. Eight steps grow one way out, a listener called
// after the lock, the other ways to leave, and counters that add up. Each name
// arrives at the step whose run needed it; the stage's files come last.

const {
  c3, t, k, n, g, p, ul, steps, table, fileBench, flow, diffBench, run, stepper,
  predict, check, say, defend, decisions, figure, completion, cold, ladder,
  pointedAt,
} = require('../dsl');

const S = 'stage-05-exits';
const R = name => 'lab/u05/runs/' + name;
const STEP = (no, file) => `lab/u05/steps/s${no}/${file || 'Cache.java'}`;
const stepRun = (no, opts) => run({ stage: S, file: R(`s${no}.txt`),
  by: STEP(no, 'Run.java'), ...(opts || {}) });
const side = (a, af, at, b, bf, bt, la, lb) => diffBench({
  broken: { stage: S, file: a, from: af, to: at, word: 'before', label: la },
  fixed: { stage: S, file: b, from: bf, to: bt, word: 'after', label: lb } });

const SVG_G = '<g font-family="IBM Plex Sans, sans-serif" font-size="13"'
  + ' fill="currentColor">';
const MONO = 'font-family="IBM Plex Mono, monospace"';
const ARROW = id => `<defs><marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5"
 markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z"
 fill="currentColor"/></marker></defs>`;
const box = (x, y, w, h, extra) => `<rect x="${x}" y="${y}" width="${w}" height="${h}"
 rx="6" fill="none" stroke="currentColor" ${extra || ''}/>`;
const line = (x1, y1, x2, y2, id, extra) => `<line x1="${x1}" y1="${y1}" x2="${x2}"
 y2="${y2}" stroke="currentColor" marker-end="url(#${id})" ${extra || ''}/>`;

// ---------------------------------------------------------------- the drawings

const figBefore = figure({
  caption: 'The cache of the previous stage. An entry can leave from three methods.'
    + ' Each one takes it out of the map and tells the rule, by hand, and that is'
    + ' all. Nothing outside the cache hears of it.',
  svg: `<svg viewBox="0 0 840 250" role="img" aria-label="Three boxes on the left:
 find, where an expired entry is met on a read; write, where the rule's victim is
 evicted; expireDue, where a sweep clears the expired. Each has an arrow to a box in
 the middle that reads map.remove and policy.onRemove, written three times. On the
 right a box, the caller, with the words hears nothing.">${ARROW('u5a')}${SVG_G}
${[['find()', 'an expired entry, met on a read'],
    ['write()', 'the victim the rule chose'],
    ['expireDue()', 'the expired, cleared by a sweep']].map(([name, why], i) =>
    box(20, 24 + i * 72, 250, 54)
    + `<text x="34" y="${46 + i * 72}" ${MONO} font-weight="600">${name}</text>
<text x="34" y="${66 + i * 72}" font-size="12" opacity="0.75">${why}</text>`
    + line(274, 51 + i * 72, 356, 51 + i * 72, 'u5a')
    + box(360, 24 + i * 72, 230, 54, 'stroke-dasharray="5 4"')
    + `<text x="374" y="${46 + i * 72}" ${MONO} font-size="12">map.remove(key)</text>
<text x="374" y="${66 + i * 72}" ${MONO} font-size="12">policy.onRemove(node)</text>`)
    .join('')}
${box(680, 96, 140, 54)}
<text x="694" y="118" font-weight="600">the caller</text>
<text x="694" y="138" font-size="12" style="fill: var(--cold)">hears nothing</text>
<text x="360" y="244" font-size="12" style="fill: var(--hot)">the same two lines,
 written three times</text>
</g></svg>`,
});

const figAfter = figure({
  caption: 'One operation on the finished cache, left to right. While the lock is'
    + ' held the cache only writes the event down. The listener is called after the'
    + ' lock is released, on the same thread, from a batch taken off the queue.',
  svg: `<svg viewBox="0 0 860 230" role="img" aria-label="A timeline. First a wide
 bracket labelled the lock is held, containing three boxes: decide and change, exit
 and tell, the event is added to the queue. Then a mark, unlock. Then a bracket
 labelled the lock is free, containing two boxes: take the batch, and call the
 listener for each event.">${ARROW('u5b')}${SVG_G}
<line x1="20" y1="40" x2="520" y2="40" stroke="currentColor" stroke-width="3"
 style="stroke: var(--hot)"/>
<text x="20" y="28" font-size="12" style="fill: var(--hot)">the lock is held</text>
<line x1="560" y1="40" x2="840" y2="40" stroke="currentColor" stroke-width="3"
 stroke-dasharray="6 5"/>
<text x="560" y="28" font-size="12" opacity="0.75">the lock is free</text>
${box(20, 70, 150, 70)}
<text x="32" y="96" font-size="12">look up, decide,</text>
<text x="32" y="114" font-size="12">change the map</text>
${line(174, 105, 196, 105, 'u5b')}
${box(200, 70, 150, 70)}
<text x="212" y="96" ${MONO} font-size="12">exit(node, cause)</text>
<text x="212" y="116" ${MONO} font-size="12">tell(node, cause)</text>
${line(354, 105, 376, 105, 'u5b')}
${box(380, 70, 140, 70, 'stroke-dasharray="5 4"')}
<text x="392" y="96" ${MONO} font-size="12">events.add(...)</text>
<text x="392" y="116" font-size="12" opacity="0.75">a note, no call</text>
<text x="528" y="110" ${MONO} font-size="12">unlock</text>
${line(540, 122, 540, 160, 'u5b')}
${box(560, 70, 130, 70)}
<text x="572" y="96" ${MONO} font-size="12">afterUnlock()</text>
<text x="572" y="116" font-size="12" opacity="0.75">take the batch</text>
${line(694, 105, 716, 105, 'u5b')}
${box(720, 70, 120, 70)}
<text x="732" y="96" ${MONO} font-size="12">onRemoval</text>
<text x="732" y="116" font-size="12" opacity="0.75">once per event</text>
<text x="560" y="180" font-size="12">here the listener may read or write the</text>
<text x="560" y="198" font-size="12">cache, wait on a lock of its own, or throw</text>
<text x="20" y="180" font-size="12">nothing the caller wrote runs here,</text>
<text x="20" y="198" font-size="12">except the eviction rule</text>
</g></svg>`,
});

const figFunnel = figure({
  caption: 'The five causes and the one way out. Four of them are an entry leaving:'
    + ' they go through exit, which removes and then tells. A replaced value is not'
    + ' an entry leaving, so it goes straight to tell. Counting and queueing happen'
    + ' in one place for all five.',
  svg: `<svg viewBox="0 0 860 300" role="img" aria-label="Five boxes on the left, one
 per cause: EVICTED from write, EXPIRED from find and expireDue, REMOVED from erase,
 CLEARED from clear, REPLACED from write. The first four have arrows to a box exit,
 which holds map.remove and policy.onRemove. exit has an arrow to a box tell. REPLACED
 has an arrow straight to tell. tell has two arrows: to the counters and to the queue
 of events.">${ARROW('u5c')}${SVG_G}
${[['EVICTED', 'write(): no room'], ['EXPIRED', 'find(), expireDue()'],
    ['REMOVED', 'erase(): remove(key)'], ['CLEARED', 'clear()']].map(([c, w], i) =>
    box(20, 20 + i * 52, 230, 40)
    + `<text x="32" y="${45 + i * 52}" ${MONO} font-size="12">${c}</text>
<text x="118" y="${45 + i * 52}" font-size="12" opacity="0.75">${w}</text>`
    + line(254, 40 + i * 52, 336, 118, 'u5c')).join('')}
${box(20, 240, 230, 40, 'stroke-dasharray="5 4"')}
<text x="32" y="265" ${MONO} font-size="12">REPLACED</text>
<text x="118" y="265" font-size="12" opacity="0.75">write(): an update</text>
${box(340, 80, 190, 76)}
<text x="354" y="104" ${MONO} font-weight="600">exit(node, cause)</text>
<text x="354" y="124" ${MONO} font-size="12">map.remove</text>
<text x="354" y="142" ${MONO} font-size="12">policy.onRemove</text>
${line(435, 160, 435, 216, 'u5c')}
${box(340, 220, 190, 60)}
<text x="354" y="244" ${MONO} font-weight="600">tell(node, cause)</text>
<text x="354" y="264" font-size="12" opacity="0.75">count it, write it down</text>
${line(254, 260, 336, 260, 'u5c', 'stroke-dasharray="4 3"')}
${line(534, 236, 636, 200, 'u5c')}
${line(534, 262, 636, 262, 'u5c')}
${box(640, 170, 200, 44)}
<text x="654" y="197" ${MONO} font-size="12">stats.exit(cause)</text>
${box(640, 240, 200, 44)}
<text x="654" y="267" ${MONO} font-size="12">events.add(event)</text>
<text x="640" y="150" font-size="12" style="fill: var(--hot)">one line each, for
 every cause</text>
</g></svg>`,
});

// ---------------------------------------------------------------- the page

module.exports = {
  repMinutes: 35,
  lede: `You hold the cache of unit four: a rule, expiry, one lock. An entry can
leave it in three ways and nobody outside is told. An interviewer now says "tell me
when an entry is evicted", then "how many were evicted?", then "what is the hit
rate?". Eight small steps grow one way out for every entry, a listener that is never
called under the lock, the missing ways to leave, and counters that add up. Every
step is a program that was run, every name arrives at the step that needed it, and
the stage's files come last.`,

  sections: [
    // ------------------------------------------------------------------ 1
    {
      id: 'silent', kind: 'mechanism', covers: ['K05', 'V5.01', 'F07'],
      short: 'An entry leaves and nobody is told',
      question: 'Who finds out that an entry left, and how many places would have'
        + ' to say so?',
      parts: [
        p(`A cache lets go of entries. That is its job. But the caller often needs`
          + ` to know: the value held an open file that must be closed, or a copy`
          + ` must be written somewhere before it is lost, or a count must go up.`
          + ` The thing that is told is a ${t('removal listener')}: a piece of the`
          + ` caller's code that the cache calls when an entry leaves.`),
        figBefore,
        { part: 'step1', title: 'Step 1: a listener, called where an entry is evicted',
          html:
          p(`Start from the cache as unit four left it. One run makes entries`
            + ` leave in each of the three ways it has, at capacity ${g(2)}: two`
            + ` are evicted, one has expired when it is read, one has expired`
            + ` and is cleared by a sweep.`)
          + predict({ id: 'p-s1a',
            q: `Five new keys are stored and one is still held at the end. How`
              + ` many entries left, and how many of those did the caller hear`
              + ` about?`,
            keys: 'four|4|none|zero|0',
            a: `Four left. The caller heard of none. The cache has no way to say`
              + ` so: ${k('get')} returning ${k('null')} is the only sign, and it`
              + ` cannot tell "evicted" from "never stored".` })
          + p(`The request is "tell me on eviction". The smallest thing that`
            + ` serves it is an interface with one method, and a small object to`
            + ` hand it:`)
          + fileBench({ stage: S, file: STEP(1, 'RemovalListener.java'), notes: [
            { lines: '4-6', text: `One method, so the caller can pass a lambda.` },
          ] })
          + flow(`What it is handed. A copy of the key and the value, not the`
            + ` node: the node is the cache's own, and its links must never be`
            + ` seen outside.`)
          + fileBench({ stage: S, file: STEP(1, 'RemovalEvent.java'), notes: [
            { lines: '10-13', text: `Copied out of the node when the event is`
              + ` made.` },
          ] })
          + flow(`The listener is handed in where every other option is: one`
            + ` field and one method on ${k('CacheBuilder')}, and no listener is`
            + ` the default. Then the cache calls it at the place the request`
            + ` named, the eviction in ${k('write')}:`)
          + side(STEP(0), 226, 228, STEP(1), 228, 233,
            'unit four: the victim leaves', 'step 1: and the listener is called')
          + p(`The same operations, on both caches:`)
          + stepRun(1)
          + p(`It works for what was asked: both evictions were heard. And`
            + ` ${n('4', S, R('s1.txt'))} entries left while`
            + ` ${n('2', S, R('s1.txt'))} were told. The two that expired left`
            + ` from other methods, where no call was added.`)
          + check({
            q: `The run counted the places in ${k('Cache.java')} that take an`
              + ` entry out of the map. Why is that number the real problem, and`
              + ` not the missing call?`,
            a: `Because the fix "add the call in the other two places" works`
              + ` today and fails at the next way to leave. Every new exit is a`
              + ` new place that must remember every duty: the map, the rule,`
              + ` the listener, and soon a counter. A duty forgotten in one`
              + ` place is an exit that is never told.` }) },

        { part: 'step2', title: 'Step 2: one way out, and the cause',
          html:
          p(`Three places remove an entry by hand. Each does the same two things,`
            + ` and one of them even does them in the other order. Move them`
            + ` into one private method and call it from all three. The listener`
            + ` is then called in one place, and no exit can miss it.`)
          + predict({ id: 'p-s2a',
            q: `The listener now hears of an expired entry as well as an evicted`
              + ` one. What must the event carry that step 1's event did not?`,
            keys: 'cause|why|reason',
            a: `Why it left. A caller that keeps a second copy treats the two`
              + ` differently: an evicted value is still good, an expired one is`
              + ` not. So the method takes a cause, and the event carries it.` })
          + fileBench({ stage: S, file: STEP(2, 'RemovalCause.java'), notes: [
            { lines: '5-6', text: `Two causes, because the cache has two ways to`
              + ` leave so far. More arrive in step 4.` },
          ] })
          + flow(`The method itself. It is the ${t('funnel')}: the one place an`
            + ` entry leaves through, whatever the cause.`)
          + side(STEP(1), 250, 251, STEP(2), 253, 259,
            'step 1: nothing here', 'step 2: exit(node, cause)')
          + flow(`And the three places that removed by hand, each now one call.`
            + ` First the end of ${k('find')}, the read that meets an expired`
            + ` entry:`)
          + side(STEP(1), 109, 112, STEP(2), 109, 111, 'step 1: the end of find',
            'step 2: the end of find')
          + flow(`The eviction, where step 1's listener call goes away again:`)
          + side(STEP(1), 228, 233, STEP(2), 227, 228, 'step 1: the eviction',
            'step 2: the eviction')
          + flow(`And the sweep:`)
          + side(STEP(1), 275, 282, STEP(2), 284, 290, 'step 1: the sweep',
            'step 2: the sweep')
          + predict({ id: 'p-s2b',
            q: `The same operations as step 1. Write the four events the`
              + ` listener hears, in order, each with its cause.`,
            keys: 'EVICTED|EXPIRED',
            a: `${k('EVICTED a=1')}, ${k('EVICTED b=2')}, ${k('EXPIRED t=9')},`
              + ` ${k('EXPIRED u=9')}. The two expiries reach the listener from`
              + ` two different methods through the same one line.` })
          + stepRun(2)
          + p(`${n('4', S, R('s2.txt'))} left and ${n('4', S, R('s2.txt'))} were`
            + ` told. ${n('1', S, R('s2.txt'))} place takes an entry out of the`
            + ` map, and ${n('3', S, R('s2.txt'))} places call it.`)
          + predict({ id: 'p-s2c',
            q: `${k('exit')} is ${k('private')}. Who may call it, and with the`
              + ` lock in what state?`,
            keys: 'cache|lock|held|inside',
            a: `Only the cache's own methods, and only while they hold the lock.`
              + ` It changes the map and the rule's order, the two things the`
              + ` lock guards.` })
          + say(`Every entry that leaves goes through one private method, exit`
            + ` with the node and the cause. On the same run that told`
            + ` ${n('2', S, R('s1.txt'))} of four exits before, it told`
            + ` ${n('4', S, R('s2.txt'))}, from ${n('1', S, R('s2.txt'))} place.`,
          { from: 'measured', stage: S, run: R('s2.txt') })
          + p(`The earlier prep built the same idea on a cache of its own, with`
            + ` more kinds of listener:`
            + ` ${c3('u24', 'notify', 'listeners, causes and counters')}.`) },
      ],
    },

    // ------------------------------------------------------------------ 2
    {
      id: 'afterlock', kind: 'mechanism', covers: ['K05', 'V5.02', 'F06'],
      short: 'The listener, after the lock',
      question: 'What goes wrong when the cache calls the listener while it holds'
        + ' its lock?',
      parts: [
        p(`Step 2 calls the listener from inside ${k('exit')}, and ${k('exit')}`
          + ` runs under the lock. So the caller's code runs while the cache is in`
          + ` the middle of an operation, holding the one lock every other thread`
          + ` is waiting for. Unit four set the standard: the caller's code never`
          + ` runs under the lock. Two listeners, each reasonable to write, show`
          + ` why.`),
        { part: 'step3', title: 'Step 3: write the event down, call the listener'
          + ' later',
          html:
          p(`The first listener writes to the cache it listens to: it keeps the`
            + ` key that left most recently under the name ${k('last')}. The lock`
            + ` of unit four lets the thread that holds it take it again, so`
            + ` the listener's ${k('put')} goes straight in.`)
          + predict({ id: 'p-s3a',
            q: `Capacity ${g(2)}, step 2's cache: put ${k('a')}, put ${k('b')},`
              + ` put ${k('c')}. The eviction of ${k('a')} calls the listener in`
              + ` the middle of the put of ${k('c')}. How many entries does the`
              + ` cache hold when the put returns?`,
            keys: '3|three',
            a: `Three, in a cache of two. The outer put had already checked for`
              + ` room and evicted ${k('a')}. The listener's put found one free`
              + ` place and took it. Then the outer put stored ${k('c')} without`
              + ` looking again.` })
          + p(`The second listener takes a lock of its own, as any code that`
            + ` writes to a shared ledger would. Another thread holds that lock`
            + ` and reads the cache.`)
          + predict({ id: 'p-s3b',
            q: `The writer holds the cache's lock and waits for the ledger. The`
              + ` other thread holds the ledger. What does it wait for when it`
              + ` calls ${k('size()')}?`,
            keys: 'lock|cache|deadlock|forever',
            a: `The cache's lock, which the writer holds. Each waits for what`
              + ` the other has. Neither will ever move: a ${t('deadlock')}.` })
          + p(`Both were run. The order of the two threads is forced with`
            + ` latches, and the deadlock is not guessed from a timeout: the JVM`
            + ` is asked, and it names the threads.`)
          + stepRun(3, { to: 7 })
          + p(`The cure is to split the telling in two. Under the lock the cache`
            + ` only writes down what happened: it adds the event to a list.`
            + ` After the lock is released, the same thread takes what is on the`
            + ` list and calls the listener.`)
          + figAfter
          + side(STEP(2), 253, 259, STEP(3), 260, 266,
            'step 2: called under the lock', 'step 3: written down')
          + flow(`And the two new methods that call the listener later:`)
          + side(STEP(2), 259, 260, STEP(3), 272, 290,
            'step 2: nothing here', 'step 3: afterUnlock and deliver')
          + flow(`${k('deliver')} takes the lock again, but only to copy the list`
            + ` and empty it. The calls to the listener are made from the copy,`
            + ` with the lock released. The method that released the lock calls`
            + ` ${k('afterUnlock')} as its very next line:`)
          + side(STEP(2), 73, 79, STEP(3), 74, 81, 'step 2: the end of get',
            'step 3: the line after the unlock')
          + predict({ id: 'p-s3c',
            q: `Step 3 adds that line to ${k('get')}, both ${k('put')}s,`
              + ` ${k('putIfAbsent')}, ${k('replace')}, ${k('compute')} and`
              + ` ${k('sweep')}, and not to ${k('size')}, ${k('keys')},`
              + ` ${k('setPolicy')} or ${k('audit')}. What decides?`,
            keys: 'exit|leave|event|expire|remove',
            a: `Whether the method can make an entry leave. A read can meet an`
              + ` expired entry; a write can evict or purge. ${k('size')} and`
              + ` the other three never call ${k('exit')}, so they have nothing`
              + ` to deliver.` })
          + p(`The same two listeners on this step's cache:`)
          + stepRun(3, { from: 8 })
          + check({
            q: `After the lock, the listener that writes back makes the cache`
              + ` evict again, which calls the listener again. Why does that`
              + ` end?`,
            a: `Its second call writes ${k('last')} again, and that key is now`
              + ` held, so the put is an update and nothing leaves. A listener`
              + ` that stored a NEW key on every call would go round for ever.`
              + ` After the lock that is the listener's own loop, on its own`
              + ` thread, and the cache stays correct. Under the lock it broke`
              + ` the cache.` })
          + check({
            q: `What is the price of calling the listener later?`,
            a: `The listener hears of the exit a moment after it happened. By`
              + ` then another thread may have stored the same key again. A`
              + ` listener cannot stop an exit or change it; it is told, after`
              + ` the fact. If the caller must be able to refuse, a listener is`
              + ` the wrong tool.` })
          + say(`The cache never calls the listener under its lock. An exit adds`
            + ` an event to a list under the lock, and the listener is called`
            + ` from that list after the unlock. Called under the lock, one`
            + ` listener left ${n('3', S, R('s3.txt'))} entries in a cache of`
            + ` two and another left ${n('2', S, R('s3.txt'))} threads`
            + ` deadlocked.`,
          { from: 'measured', stage: S, run: R('s3.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 3
    {
      id: 'ways', kind: 'mechanism', covers: ['K05', 'V5.01'],
      short: 'The other ways out',
      question: 'Which ways to leave does the cache still lack, and what does each'
        + ' cost now?',
      parts: [
        p(`So far an entry leaves only when the cache decides. A caller has no`
          + ` way to delete a key, or to empty the cache. And one more thing is`
          + ` lost without a word: the old value, when a put writes over it.`),
        { part: 'step4', title: 'Step 4: replaced, removed, cleared',
          html:
          predict({ id: 'p-s4a',
            q: `Step 3's cache: put ${k('a=1')}, then put ${k('a=2')}. The value`
              + ` ${k('1')} held an open file. What does the listener hear?`,
            keys: 'nothing|none|empty',
            a: `Nothing. No entry left, so ${k('exit')} was never called. The`
              + ` file is never closed.` })
          + p(`Three causes are added to the two of step 2, and with them the`
            + ` list is whole:`)
          + fileBench({ stage: S, file: 'models/RemovalCause.java', notes: [
            { lines: '8-9', text: `The odd one. The entry stays; only its old`
              + ` value goes.` },
          ] })
          + flow(`A replaced value must be told, but the entry must not be`
            + ` removed. So the telling comes out of ${k('exit')} into a method`
            + ` of its own, ${k('tell')}, which ${k('exit')} calls and the update`
            + ` path calls directly:`)
          + side(STEP(3), 260, 266, STEP(4), 297, 309, 'step 3: exit',
            'step 4: exit, and tell on its own')
          + flow(`The one new line in ${k('write')}, before the old value is`
            + ` written over:`)
          + side(STEP(3), 237, 239, STEP(4), 240, 243, 'step 3: an update',
            'step 4: the old value is told')
          + flow(`Then the two things a caller could not do. Each is a few lines,`
            + ` because the work is one call to the funnel:`)
          + side(STEP(3), 252, 253, STEP(4), 258, 266, 'step 3: nothing here',
            'step 4: remove')
          + flow(`The delete itself, under the lock. It looks the key up with`
            + ` ${k('find')}, so an expired entry counts as absent:`)
          + side(STEP(3), 253, 253, STEP(4), 272, 277, 'step 3: nothing here',
            'step 4: erase')
          + flow(`And the whole cache emptied, one exit per entry:`)
          + side(STEP(3), 253, 253, STEP(4), 279, 289, 'step 3: nothing here',
            'step 4: clear')
          + predict({ id: 'p-s4b',
            q: `${k('t')} was put to live five ticks and five ticks have passed.`
              + ` Nobody has read it. Now ${k('remove("t")')}. What does it`
              + ` return, and which cause is the listener told?`,
            keys: 'null|EXPIRED',
            a: `${k('null')}, and ${k('EXPIRED')}. ${k('erase')} looks the key`
              + ` up with ${k('find')}, and ${k('find')} sees the deadline has`
              + ` passed: the entry leaves there, as expired, and counts as`
              + ` absent. The caller did not remove a live value, so it is not`
              + ` told it did.` })
          + predict({ id: 'p-s4c',
            q: `${k('clear()')} on a cache that holds ${k('b')} and ${k('c')}.`
              + ` How many events, and why not one?`,
            keys: 'two|2|each|every',
            a: `Two, one per entry. A listener that closes files needs every`
              + ` value, not a note that "the cache was cleared".` })
          + stepRun(4)
          + figFunnel
          + decisions({
            title: 'What this step decided',
            rows: [
              ['What does remove return for a key that is not there?',
                `${k('null')}, and nothing is told`,
                `the line ${k('remove a again')} in the run above`],
              ['Is a value written over an exit?',
                `it is told, as ${k('REPLACED')}, and the entry stays`,
                `the line ${k('put a=1, put a=2')} in the run above`],
              ['Is an expired key, removed by hand, REMOVED or EXPIRED?',
                `${k('EXPIRED')}; the expiry came first`,
                `the line with ${k('remove t')} in the run above`],
              ['Does clear tell once, or once per entry?',
                `once per entry, each as ${k('CLEARED')}`,
                `the line with ${k('clear')} in the run above`],
            ],
            where: `How these are asked for in a round belongs to the rounds, not`
              + ` here. This is what the code answers when asked.` })
          + check({
            q: `${k('remove')} is two methods: the public one takes the lock and`
              + ` calls a private ${k('erase')}. Nothing in this step needs the`
              + ` split. What will?`,
            a: `Any later method that must delete a key while it ALREADY holds`
              + ` the lock. It calls ${k('erase')}; it must not call`
              + ` ${k('remove')}, which would deliver events in the middle of`
              + ` the outer operation. No run in this stage reaches that; the`
              + ` split is kept because the finished cache has it.` }) },

        { part: 'step5', title: 'Step 5: a read that is not a use',
          html:
          p(`A caller who closes files on eviction wants to ask "is ${k('a')}`
            + ` still cached?". The only question step 4's cache answers is`
            + ` ${k('get')}, and a ${k('get')} is a use.`)
          + predict({ id: 'p-s5a',
            q: `Capacity ${g(2)}, least recently used: put ${k('a')}, put`
              + ` ${k('b')}, then ${k('get("a") != null')} as the question, then`
              + ` put ${k('c')}. Which entry is evicted?`,
            keys: 'b',
            a: `${k('b')}. The question itself saved ${k('a')}. Asking changed`
              + ` the answer to "who leaves next".` })
          + side(STEP(4), 84, 85, STEP(5), 86, 107, 'step 4: nothing here',
            'step 5: peek and containsKey')
          + p(`Both go through ${k('find')}, so neither returns an expired`
            + ` value. Neither calls the rule, so neither is a use.`)
          + stepRun(5)
          + check({
            q: `${k('peek')} changes no order. Why does it still end with`
              + ` ${k('afterUnlock()')}?`,
            a: `Because ${k('find')} can make an entry leave: the last line of`
              + ` the run is a peek at an expired entry, and the listener hears`
              + ` ${k('EXPIRED')}. Any method that can reach ${k('exit')} must`
              + ` deliver.` })
          + say(`Remove, clear and a replaced value all go through the same`
            + ` funnel, so each new way out was one call. Peek and containsKey`
            + ` answer without being a use: asked with get, the run evicted b;`
            + ` asked with containsKey, it evicted a.`,
          { from: 'measured', stage: S, run: R('s5.txt') })
          + p(`More on reads that are not a use, and what each costs:`
            + ` ${c3('u23', 'api', 'the rest of the API, and what a probe costs')}.`) },
      ],
    },

    // ------------------------------------------------------------------ 4
    {
      id: 'counters', kind: 'mechanism', covers: ['K05', 'V5.03'],
      short: 'Counters that add up',
      nofig: 'the section is a table of counts printed by a run, one row per'
        + ' operation; the funnel they are counted in is drawn in the section'
        + ' above',
      question: 'What is the hit rate, how many entries left, and how do you know'
        + ' the counts are right?',
      parts: [
        { part: 'step6', title: 'Step 6: count in the one place',
          html:
          p(`The ${t('hit rate')} of a cache is its hits divided by all its`
            + ` gets. "What is it?" and "how many were evicted?" are the next`
            + ` two questions, and step 5's cache can answer neither. Counting hits and`
            + ` misses is two lines in ${k('get')}. Counting exits would have`
            + ` been one line in each of five places; with the funnel it is one`
            + ` line.`)
          + fileBench({ stage: S, file: STEP(6, 'CacheStats.java'), notes: [
            { lines: '8-11', text: `Plain public counts. The cache writes them`
              + ` under its lock.` },
            { lines: '15-21', text: `One count per cause.` },
            { lines: '26-32', text: `Entries that left. ${k('REPLACED')} is`
              + ` left out: the entry stayed.` },
            { lines: '39-46', text: `The cache hands out a copy, so a caller`
              + ` never reads a count while it is being changed.` },
          ] })
          + flow(`The one line that counts every exit, for every cause:`)
          + side(STEP(5), 330, 332, STEP(6), 334, 337, 'step 5: tell',
            'step 6: tell counts it')
          + flow(`And the two lines at the end of ${k('get')}:`)
          + side(STEP(5), 77, 84, STEP(6), 78, 87, 'step 5: the end of get',
            'step 6: a hit or a miss')
          + p(`One more line counts a new key in ${k('write')}, and a`
            + ` ${k('stats()')} method hands out the copy. Now the counts can`
            + ` check each other. Every key ever stored is either still held or`
            + ` has left:`)
          + p(`<b>inserts = live + left</b>`)
          + predict({ id: 'p-s6a',
            q: `Capacity ${g(2)}: put ${k('a')}, put ${k('b')}, put ${k('c')}.`
              + ` Fill in inserts, live and left.`,
            keys: '3|2|1',
            a: `Three inserts, two live, one left: ${k('a')} was evicted.` })
          + predict({ id: 'p-s6b',
            q: `Then put ${k('b')} again with a new value. Which of the three`
              + ` numbers changes?`,
            keys: 'none|nothing|no',
            a: `None. It is not a new key, so inserts stays. The entry stays,`
              + ` so live and left stay. Only the count of ${k('REPLACED')}`
              + ` goes up.` })
          + predict({ id: 'p-s6c',
            q: `An entry passes its deadline and nobody reads it. Before any`
              + ` sweep, is it counted as live or as left?`,
            keys: 'live|held|still',
            a: `Live. It is still in the map and nothing has been told. It`
              + ` moves from live to left at the moment it goes through the`
              + ` funnel, and not before.` })
          + stepRun(6)
          + p(`The sum held after each of the ten operations. The line above`
            + ` the verdict shows what the sum is for: count a replaced value as an`
            + ` entry leaving and it stops adding up. The hit rate is`
            + ` ${n('0.75', S, R('s6.txt'))}: three hits of four gets.`)
          + check({
            q: `${k('peek')} and ${k('containsKey')} do not count a hit or a`
              + ` miss. Why not?`,
            a: `The hit rate is asked in order to judge the cache: is it the`
              + ` right size, is the rule right. A probe that is not a use says`
              + ` nothing about either, and counting it would move the rate.` })
          + say(`Hits and misses are counted in get, exits in the one method`
            + ` every exit passes, by cause. The counts check each other:`
            + ` inserts equals live plus left, and on the run it held after`
            + ` each of ${n('10', S, R('s6.txt'))} operations.`,
          { from: 'measured', stage: S, run: R('s6.txt') })
          + say(`A statistics command, with a total count of evictions, is asked`
            + ` for in the newer question-bank rows; so is the question "misses`
            + ` exceed hits: is it the size or the eviction rule?".`,
          { from: 'sourced', source: 'research/DELTA.md' }) },
      ],
    },

    // ------------------------------------------------------------------ 5
    {
      id: 'awkward', kind: 'mechanism', covers: ['K05', 'S2', 'F06', 'F07'],
      short: 'A listener that throws, and a nested call',
      nofig: 'two runs, each a before and an after of a few lines; the timeline'
        + ' they both act on is drawn under "The listener, after the lock"',
      question: 'What if the listener fails, and what if the unlock was not the'
        + ' last one?',
      parts: [
        p(`The listener is the caller's code, and "what if the dependency`
          + ` throws?" is asked of every design. After the lock the cache itself`
          + ` is safe. Two things are still wrong.`),
        { part: 'step7', title: 'Step 7: a listener that throws',
          html:
          predict({ id: 'p-s7a',
            q: `Step 6's cache. Three entries expire and one sweep clears all`
              + ` three, so one batch holds three events. The listener throws on`
              + ` the first. Where does the exception come out, and what happens`
              + ` to the other two events?`,
            keys: 'sweep|caller|lost|never',
            a: `It comes out of ${k('sweep')}, in the caller's thread, although`
              + ` the sweep did its work. The loop over the batch ends there, so`
              + ` the other two events are never delivered. They had already`
              + ` been taken off the queue.` })
          + side(STEP(6), 347, 361, STEP(7), 348, 374, 'step 6: deliver',
            'step 7: each call caught and counted')
          + p(`Each call gets its own ${k('try')}. A failure is counted, and the`
            + ` loop goes on. The count is written under the lock afterwards,`
            + ` like every other counter, into a new field of`
            + ` ${k('CacheStats')}, ${k('listenerFailures')}.`)
          + stepRun(7)
          + predict({ id: 'p-s7b',
            q: `The cache swallows the listener's exception. What would you say`
              + ` to "you are hiding errors"?`,
            keys: 'count|counted|stats|log',
            a: `It is counted, and the count is in ${k('stats()')}. The`
              + ` operation that happened to deliver did not fail, so it must`
              + ` not throw; and it may not even be the operation that caused`
              + ` the exit. A real system would also log the exception. This`
              + ` cache has no logger, so it counts.` })
          + check({
            q: `Only ${k('RuntimeException')} is caught. What still gets out?`,
            a: `An ${k('Error')}, such as running out of memory. That is not`
              + ` the listener misbehaving; nothing sensible can go on after it,`
              + ` so it is left to end the operation.` }) },

        { part: 'step8', title: 'Step 8: an unlock that is not the last one',
          html:
          p(`${k('afterUnlock')} delivers "straight after the lock is released".`
            + ` But the lock can be taken twice by one thread. If a public`
            + ` method is called while the thread already holds the lock, the`
            + ` inner unlock releases nothing, and step 7's inner`
            + ` ${k('afterUnlock')} would call the listener under the lock`
            + ` again.`)
          + p(`No code in this stage does that by itself. The lab forces it`
            + ` with the one piece of caller's code that does run under the`
            + ` lock, the eviction rule: a rule that calls ${k('containsKey')}`
            + ` when it is told of an insert.`)
          + predict({ id: 'p-s8a',
            q: `Capacity ${g(1)}, step 7's cache: put ${k('a')}, put ${k('b')}.`
              + ` The listener is called from inside the put of ${k('b')},`
              + ` before the new key is counted. It reads the counters. What`
              + ` does it see for inserts, live and left?`,
            keys: '1|one',
            a: `One, one and one. ${k('a')} has left, ${k('b')} is in the map,`
              + ` and the insert of ${k('b')} is not counted yet. One is not`
              + ` one plus one: the listener saw the cache half way through.` })
          + side(STEP(7), 344, 346, STEP(8), 344, 347, 'step 7: afterUnlock',
            'step 8: only when the lock is really free')
          + stepRun(8)
          + p(`With the guard the inner call returns without delivering. The`
            + ` event stays on the queue until the outer put unlocks, and the`
            + ` listener sees a finished put.`)
          + predict({ id: 'p-s8b',
            q: `The inner call skipped the delivery. Who delivers that event?`,
            keys: 'outer|put|last|next',
            a: `The outer method, at its own ${k('afterUnlock()')}. Every`
              + ` public method that can cause an exit ends with that line, so`
              + ` the outermost one always delivers.` })
          + say(`A listener that throws is caught and counted, one call at a`
            + ` time. Uncaught, one failure made the sweep throw and`
            + ` ${n('2', S, R('s7.txt'))} of three exits were never told.`
            + ` Caught, all three calls were made and`
            + ` ${n('1', S, R('s7.txt'))} failure was counted.`,
          { from: 'measured', stage: S, run: R('s7.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 6
    {
      id: 'unread', kind: 'mechanism', covers: ['K05', 'V5.02', 'F07'],
      short: 'Told by whom, and when',
      question: 'An entry expires and nobody reads it. Who tells the listener, and'
        + ' when?',
      parts: [
        p(`Step through the finished cache. Capacity ${g(2)}, nine operations,`
          + ` one of each cause. The boxes are the entries; under them is`
          + ` everything the listener has heard so far.`),
        stepper({
          id: 'st-exits',
          caption: 'Capacity two, nine operations, five causes.',
          tracks: [{ label: 'the finished cache', stage: S, rec: R('trace.json'),
            by: 'lab/u05/drivers/Trace.java' }],
          predicts: {
            2: { about: 'put c', keys: 'a|EVICTED',
              q: 'The cache is full. What is the listener told?',
              a: 'EVICTED a=1. a is the least recently used.' },
            3: { about: 'put b=20', keys: 'REPLACED|2|nothing leaves',
              q: 'b is already held. Does anything leave, and what is told?',
              a: 'No entry leaves. The old value is told: REPLACED b=2. And b'
                + ' moves to the hot end, because an update is a use.' },
            6: { about: '5 ticks pass', keys: 'nothing|none|no',
              q: 't was put to live 5 ticks. The 5 ticks pass and nothing else'
                + ' happens. What is the listener told now?',
              a: 'Nothing. Time passing runs no code. t is past its deadline'
                + ' and still held.' },
            7: { about: 'sweep', keys: 'EXPIRED|t',
              q: 'Now the caller calls sweep. What is told, and on which'
                + ' thread?',
              a: 'EXPIRED t=9, on the thread that called sweep.' },
            8: { about: 'clear', keys: 'one|1|c|CLEARED',
              q: 'How many events does clear cause here?',
              a: 'One: CLEARED c=3. c is the only entry left.' },
          },
        }),
        p(`Frame seven is the one to hold on to. A deadline passing is not an`
          + ` event. Nothing in the cache runs when the clock moves, so an`
          + ` expired entry is told when some operation next meets it. One of`
          + ` those may come from the ${t('sweeper')}, the background thread of`
          + ` unit four that calls ${k('sweep')} every few milliseconds. Four`
          + ` caches, the same expired entry, and four different next things:`),
        predict({ id: 'p-unread',
          q: `After the deadline, the caller puts a DIFFERENT key, ${k('x')}.`
            + ` Is the expiry of ${k('t')} told, and why?`,
          keys: 'yes|purge|expireDue|write',
          a: `Yes. Every write first clears a few due deadlines`
            + ` (${k('expireDue')} at the top of ${k('write')}), and that goes`
            + ` through the funnel like any other exit.` }),
        run({ stage: S, file: R('unread.txt'), by: 'lab/u05/drivers/Unread.java' }),
        check({
          q: `In the last case the listener ran on the thread named`
            + ` ${k('cache-sweeper')}. What does that mean for the code inside`
            + ` a listener?`,
          a: `It must be safe to run on any thread: the caller's, another`
            + ` caller's, or the sweeper's. A listener that touches its own`
            + ` shared state needs its own lock. That is safe now, because it`
            + ` is never called under the cache's lock.` }),
        check({
          q: `Until something meets the expired entry, ${k('size()')} still`
            + ` counts it. Is that a bug?`,
          a: `It is the trade unit three made: expiry is checked when an entry`
            + ` is met, so reads are never wrong, and the memory comes back a`
            + ` little late. The sweeper bounds how late. The counters say the`
            + ` same thing: the entry is live until it is told.` }),
        say(`An expiry is told by the next operation that meets the entry: a`
          + ` read of it, any write, or a sweep. So the listener runs on`
          + ` whichever thread did that. On four runs it was the caller's`
          + ` thread ${n('3', S, R('unread.txt'))} times and the sweeper's`
          + ` once.`,
        { from: 'measured', stage: S, run: R('unread.txt') }),
      ],
    },

    // ------------------------------------------------------------------ 7
    {
      id: 'result', kind: 'result', covers: ['K05', 'V5.01', 'V5.02', 'V5.03'],
      short: 'The stage\'s files',
      nofig: 'the section is the finished files themselves, each shown whole with'
        + ' its notes; the drawings of what they hold are in the steps above',
      question: 'What do you hand over?',
      parts: [
        p(`Step 8 is the product. In the folders a reviewer expects it is three`
          + ` new models, one new interface in ${k('strategies/')}, one new entry`
          + ` file, and changes to ${k('Audit')}, ${k('CacheBuilder')},`
          + ` ${k('Cache')} and ${k('Main')}. Typed in this order: the cause, the`
          + ` event, the counters, the listener, the cache's builder, the cache,`
          + ` the entry files. Nothing in them is new; each line came out of a`
          + ` step above.`),
        run({ stage: S, file: R('same.txt'), by: 'lab/u05/run-all.sh' }),
        defend({
          lead: ` Seven things have been decided. Say each one aloud, with its`
            + ` reason, as you would to someone who asked "why?":`,
          items: [
            `Why every exit goes through one private method.`,
            `Why the event is a copy and not the node.`,
            `Why the listener is called after the lock, from a batch.`,
            `Why a replaced value is told and is not counted as an entry`
              + ` leaving.`,
            `Why ${k('clear')} tells once per entry.`,
            `Why ${k('peek')} and ${k('containsKey')} count neither a use nor a`
              + ` hit.`,
            `Why a listener's exception is caught and counted.`,
          ],
        }),
        fileBench({ stage: S, file: 'models/RemovalCause.java', notes: [
          { lines: '5-10', text: `Step 2 and step 4. Five causes; four are an entry`
            + ` leaving.` },
        ] }),
        flow(`The event carries the cause, so it is typed second.`),
        fileBench({ stage: S, file: 'models/RemovalEvent.java', notes: [
          { lines: '9-13', text: `Step 1 and step 2. A copy, made under the lock,`
            + ` read after it.` },
        ] }),
        flow(`The counters, with the field step 7 added.`),
        fileBench({ stage: S, file: 'models/CacheStats.java', notes: [
          { lines: '11-11', text: `Step 7.` },
          { lines: '26-32', text: `Step 6: the right-hand side of the sum.` },
          { lines: '39-47', text: `A copy costs one pass over five causes.` },
        ] }),
        flow(`The sheet's view of the inside grows by two fields, so the sheet`
          + ` can read the counters and see whether any event is still waiting.`),
        fileBench({ stage: S, file: 'models/Audit.java', notes: [
          { lines: '22-24', text: `Read by the sheet and the oracle further`
            + ` down.` },
        ] }),
        flow(`The models are ready. The interface the caller implements:`),
        fileBench({ stage: S, file: 'strategies/RemovalListener.java', notes: [
          { lines: '5-8', text: `The promise in the comment is the whole of`
            + ` step 3 and step 8.` },
        ] }),
        flow(`The cache's builder takes it, with no listener as the default.`),
        fileBench({ stage: S, file: 'services/CacheBuilder.java', notes: [
          { lines: '26-26', text: `Step 1. Nothing set means nobody is told and`
            + ` nothing is queued.` },
          { lines: '81-84', text: `Step 1.` },
        ] }),
        flow(`Then the cache. Say each method's cost before you type it:`),
        table(['the method', 'its cost', 'why'], [
          [k('exit'), 'constant', 'one map removal, one unlink in the rule, one'
            + ' call to tell'],
          [k('tell'), 'constant', 'one count, one event added to a list'],
          [k('afterUnlock'), 'constant when nothing is queued',
            'one check of the lock, one look at the list'],
          [k('deliver'), 'linear in the batch', 'one copy of the queue, then'
            + ' one call per event; the listener\'s own cost is the caller\'s'],
          [`${k('remove')}, ${k('peek')}, ${k('containsKey')}`, 'constant',
            'one lookup; at most one exit'],
          [k('clear'), 'linear in the size', 'one exit and one event per'
            + ' entry; the copy of the values is so the map can change while'
            + ' it is walked'],
          [k('stats'), 'constant', 'a copy of four numbers and five counts'],
        ]),
        p(`Its changed lines are marked from the recorded diff against unit`
          + ` four's stage; click a changed line to see what stood there.`),
        fileBench({ stage: S, file: 'services/Cache.java', notes: [
          { lines: '42-44', text: `Step 6's counters, step 1's listener, step`
            + ` 3's queue.` },
          { lines: '62-62', text: `Step 1.` },
          { lines: '79-85', text: `Step 6 counts the hit and the miss. Step 3`
            + ` added the line after the unlock; it is the same line in every`
            + ` method that can make an entry leave.` },
          { lines: '90-111', text: `Step 5. Through ${k('find')}, never through`
            + ` the rule.` },
          { lines: '141-141', text: `Step 2: the first of the three removals`
            + ` written by hand.` },
          { lines: '264-264', text: `Step 2: the second. The cause is the only`
            + ` thing the call site knows that the funnel does not.` },
          { lines: '268-268', text: `Step 4: told, not removed.` },
          { lines: '280-280', text: `Step 6: a new key, counted once.` },
          { lines: '286-317', text: `Step 4. ${k('erase')} is the part that`
            + ` runs under a lock already held.` },
          { lines: '321-329', text: `Step 2. The map, the rule, then the`
            + ` telling: always these three, always in this order.` },
          { lines: '331-338', text: `Step 4 took it out of ${k('exit')}; step 6`
            + ` added the count. One line here is a duty for every cause.` },
          { lines: '340-347', text: `Step 3, and step 8's guard.` },
          { lines: '349-375', text: `Step 3: the batch is taken under the lock`
            + ` and used outside it. Step 7: each call caught.` },
          { lines: '406-406', text: `Step 2: the third.` },
          { lines: '455-462', text: `Step 6. No ${k('afterUnlock')}: it cannot`
            + ` make an entry leave.` },
          { lines: '477-478', text: `For the sheet.` },
        ] }),
        pointedAt(S, [
          'RulesMain.java', 'ExpiryMain.java', 'ThreadsMain.java',
          'models/Node.java', 'models/NodeList.java', 'models/Clock.java',
          'models/ManualClock.java', 'models/ExpiryHeap.java',
          'strategies/EvictionPolicy.java', 'strategies/LruPolicy.java',
          'strategies/FifoPolicy.java', 'strategies/LfuPolicy.java',
          'strategies/ClockPolicy.java', 'strategies/Policies.java',
          'strategies/ExpiryPolicy.java', 'strategies/ExpireAfterWrite.java',
          'strategies/ExpireAfterAccess.java',
        ].map(file => ({ file, why: 'as unit four left it, byte for byte' }))),
        flow(`This concern's own entry file. It is the demo you would run for`
          + ` an interviewer: five causes, two probes, the counters, and the two`
          + ` awkward listeners.`),
        fileBench({ stage: S, file: 'ExitsMain.java', notes: [
          { lines: '20-34', text: `One line per cause.` },
          { lines: '51-60', text: `A listener that reads the cache back. It`
            + ` can, because it is not under the lock.` },
          { lines: '63-73', text: `A listener that throws. The put returns.` },
        ] }),
        flow(`Run it and it prints one line for each of those, and the sum of the`
          + ` counters near the end:`),
        run({ stage: S, file: R('exits.txt'), by: 'ExitsMain.java' }),
        flow(`${k('Main')} gains one requirement and four lines of ledger. Its`
          + ` demo is the core demo and does not change.`),
        fileBench({ stage: S, file: 'Main.java', notes: [
          { lines: '20-21', text: `Requirement nine.` },
          { lines: '33-35', text: `Three models, added by this stage.` },
          { lines: '44-44', text: `One interface.` },
        ] }),
        flow(`It prints what it printed in stage 1:`),
        run({ stage: S, file: R('main.txt'), by: 'Main.java' }),
        p(`And the entry files of the three earlier concerns were run on this`
          + ` stage. No listener is set in any of them, so nothing is queued and`
          + ` nothing is told:`),
        run({ stage: S, file: R('tower.txt'), by: 'lab/u05/run-all.sh' }),
      ],
    },

    // ------------------------------------------------------------------ 8
    {
      id: 'sheet', kind: 'result', covers: ['K05', 'F07', 'V5.03'],
      short: 'The sheet, grown',
      nofig: 'the section is two runs and the files that made them; the state'
        + ' they talk about is the one the stepper above already draws',
      question: 'What can still go wrong in the telling, and what catches it?',
      parts: [
        p(`This stage adds two lines to the sheet. ${k('I7')}: every exit is told`
          + ` exactly once. ${k('I8')}: inserts equals live plus left. The second`
          + ` is read off the counters. The first needs someone outside the`
          + ` cache to listen and count, which is what the oracle does.`),
        { part: 'wrong', title: 'A wrong version: no batch',
          html:
          p(`A mistake that is easy to make in step 3. The listener is called`
            + ` after the lock, as it should be. But ${k('deliver')} walks the`
            + ` queue itself and empties it at the end, without first taking a`
            + ` copy under the lock. With one thread it passes every run on`
            + ` this page.`)
          + side('lab/u05/wrong/Cache.java', 349, 367, 'services/Cache.java', 349,
            375, 'wrong: the queue is walked in place', 'the finished deliver')
          + predict({ id: 'p-wrong',
            q: `A writer evicts ${k('a')} and its listener call is slow. While`
              + ` it waits, a second thread does a ${k('get')} that misses, and`
              + ` on its way out delivers too. What does the second thread`
              + ` find on the queue?`,
            keys: 'same|a|again|twice|still',
            a: `The same event. The writer has not emptied the queue yet; it is`
              + ` still inside its loop. So the eviction of ${k('a')} is told a`
              + ` second time. Then the second thread empties the list the`
              + ` writer is walking.` })
          + run({ stage: S, file: R('wrong.txt'),
            by: 'lab/u05/drivers/WrongRun.java' })
          + p(`One exit was counted and it was told twice: ${k('I7')} broken.`
            + ` And the writer's put threw, from a list changed under its`
            + ` loop. The finished ${k('deliver')} takes the batch under the`
            + ` lock, so each event belongs to exactly one thread.`)
          + check({
            q: `Why did this need two threads and a forced order to show, when`
              + ` the wrong version of step 2 failed on its first run?`,
            a: `The queue is only shared for the time a listener call takes.`
              + ` A fast listener hides it for months. The run does not wait`
              + ` for luck: a latch holds the first call until the second`
              + ` thread has delivered.` }) },

        { part: 'oracle', title: 'The oracle, listening',
          html:
          p(`The sheet, with its new line:`)
          + fileBench({ stage: S, file: 'lab/oracle/Invariants.java', notes: [
            { lines: '45-49', text: `${k('I8')}, read from the copy of the`
              + ` counters in the audit.` },
          ] })
          + flow(`The oracle grows more. Its second run builds the cache with a`
            + ` listener that counts what it hears by cause, adds remove, peek`
            + ` and clear to the random operations, and after every operation`
            + ` compares what was heard with what was counted:`)
          + fileBench({ stage: S, file: 'lab/oracle/RandomOps.java', notes: [
            { lines: '121-124', text: `New: the oracle is the listener.` },
            { lines: '175-192', text: `New: the three new operations, mirrored`
              + ` in the model.` },
            { lines: '195-208', text: `${k('I7')}. Told equals counted, cause`
              + ` by cause, and nothing is left on the queue.` },
            { lines: '224-225', text: `New, in the run with many threads: a`
              + ` listener that only counts.` },
            { lines: '251-258', text: `${k('I7')} once the threads have`
              + ` stopped.` },
          ] })
          + flow(`Six seeds, on every run:`)
          + run({ stage: S, file: R('oracle.txt'),
            by: 'lab/oracle/RandomOps.java' })
          + p(`What this does not show: that the CAUSE is right. The oracle`
            + ` compares what was told with what the cache counted, and both`
            + ` come from the same line of ${k('tell')}. An eviction told as`
            + ` ${k('EXPIRED')} would pass. The causes are checked on small`
            + ` cases by step 4's run and by the grader below.`) },
      ],
    },

    // ------------------------------------------------------------------ 9
    {
      id: 'names', kind: 'result', covers: ['K05'],
      short: 'Patterns and principles',
      nofig: 'a table of names against code already drawn above',
      question: 'Which patterns and principles does this stage use?',
      parts: [
        p(`"Which patterns did you use, and why?" Each name below has code behind`
          + ` it in this stage, and each was built before it was named.`),
        table(['name', 'where in the code', 'the line to say', 'what it bought here',
          'where it would be wrong'], [
          [t('observer', 'Observer'),
            `${k('RemovalListener')}; ${k('Cache.tell')} and`
            + ` ${k('Cache.deliver')}`,
            `"The cache announces that an entry left and does not know who`
            + ` listens. The listener is told after the lock, so it can do`
            + ` anything."`,
            `${n('4', S, R('s2.txt'))} of four exits told with no caller code`
            + ` inside the cache`,
            `when the caller must be able to refuse or change what happens. An`
            + ` observer is told after the fact`],
          [`One exit point (don't repeat yourself)`,
            `${k('Cache.exit')}`,
            `"Every entry leaves through one private method, so a duty added`
            + ` there holds for every cause."`,
            `${n('3', S, R('s1.txt'))} places that removed by hand became`
            + ` ${n('1', S, R('s2.txt'))}, and counting exits was one line`,
            `when the ways out truly differ in what must happen. Then one`
            + ` method fills with ${k('if')}s on the cause`],
          [`Single responsibility`,
            `${k('exit')} removes, ${k('tell')} records, ${k('deliver')} calls`,
            `"Removing, recording and notifying are three methods because they`
            + ` run at three different moments."`,
            `step 4 could tell a replaced value without removing anything`,
            `split further for its own sake: a class for the queue alone would`
            + ` be one list and two lines`],
          [`Encapsulation`,
            `${k('RemovalEvent')} is a copy; ${k('stats()')} returns a copy;`
            + ` ${k('exit')} is private`,
            `"Nothing the cache hands out is a live part of the cache."`,
            `the listener is called after the lock, when the node already holds`
            + ` the new value; the stepper's recording still reads`
            + ` ${k('REPLACED b=2')}, the value that left`,
            `when the copy is the cost: a value of many megabytes, copied per`
            + ` event. Here the event copies two references`],
          [`Interface segregation`,
            `${k('RemovalListener')}: one method`,
            `"The listener has one method, so a caller passes a lambda and`
            + ` implements nothing it does not need."`,
            `every listener in the runs is one lambda`,
            `when callers want only one cause and must filter by hand. Then a`
            + ` method per cause, or a filter, earns its place`],
          [`Builder`,
            `${k('CacheBuilder.listener')}`,
            `"A new option is one field and one method, with a default that`
            + ` changes nothing."`,
            `${n('3', S, R('tower.txt'))} earlier entry files print what they`
            + ` printed, with no change to them`,
            `for a class with two options. Unit one had a constructor and was`
            + ` right`],
        ]),
        p(`Three names an interviewer may offer that this code does NOT have.`
          + ` Publish and subscribe: there are no topics and no list of`
          + ` subscribers; there is one listener. An event bus or a queue with`
          + ` its own thread: the events are delivered on the thread of the`
          + ` operation, straight after its unlock. Chain of responsibility: the`
          + ` listener cannot stop the event or pass it on.`),
      ],
    },

    // ------------------------------------------------------------------ 10
    {
      id: 'rebuild', kind: 'practice', covers: ['K05', 'V5.01', 'V5.02', 'V5.03'],
      short: 'Rebuild it, then absorb a question',
      nofig: 'two drills: the reader produces the code, so nothing is drawn for'
        + ' them',
      question: 'Can you grow the funnel on your own cache, and answer "size or'
        + ' policy?" with it?',
      parts: [
        ladder([
          { name: 'Read', text: ' the eight steps above, each with its run.' },
          { name: 'Fill in', text: ' the seven lines of the three small methods'
            + ' every exit passes.' },
          { name: 'Cold', text: ' the whole stage from unit four\'s; then one'
            + ' question nobody told you about, in ten minutes.' },
        ]),
        p(`First the lines that carry the unit. Seven are blank.`),
        completion({ stage: S, file: 'services/Cache.java', from: 321, to: 347,
          blank: [326, 327, 328, 336, 337, 345, 346],
          hint: 'Remove, tell the rule, tell. Count, write down. Free? Deliver.' }),
        p(`Then the rebuild. A follow-up reaches this stage; a round does not`
          + ` open here. So you start from unit four's stage: copy its`
          + ` ${k('models/')}, ${k('services/')}, ${k('strategies/')} and`
          + ` ${k('Main.java')} into ${k('prep/drills/u05')} and grow it. The`
          + ` path is the one you read:`),
        steps([
          `${k('RemovalListener')}, ${k('RemovalEvent')}, the field and the`
            + ` method on ${k('CacheBuilder')}.`,
          `${k('RemovalCause')}; ${k('exit(node, cause)')}; the three removals`
            + ` become three calls.`,
          `The list of events; ${k('afterUnlock')} and ${k('deliver')} with the`
            + ` batch; the line after each unlock that can follow an exit.`,
          `${k('tell')}; ${k('REPLACED')}; ${k('remove')} over ${k('erase')};`
            + ` ${k('clear')}.`,
          `${k('peek')}, ${k('containsKey')}.`,
          `${k('CacheStats')}; the four counting lines; ${k('stats()')}. Say the`
            + ` sum aloud.`,
          `The ${k('try')} around each call; ${k('listenerFailures')}.`,
          `The guard in ${k('afterUnlock')}.`,
        ]),
        cold({
          minutes: 25, stage: S, grader: 'lab/u05/drill/grade.sh',
          prompt: `Starting from a copy of unit four's stage in`
            + ` ${k('prep/drills/u05')}: every exit told once, with its cause,`
            + ` after the lock; remove, peek, containsKey, clear; counters that`
            + ` add up. No notes, no page.`,
          print: [
            'You have a working cache: a rule, expiry, one lock.',
            'A caller can hand CacheBuilder a listener. It is told once for'
              + ' every entry that leaves, with the key, the value and the'
              + ' cause: EVICTED, EXPIRED, REMOVED, CLEARED. A value written'
              + ' over is told as REPLACED.',
            'The listener is never called while the cache holds its lock. It'
              + ' may call the cache back, and it then sees the operation'
              + ' finished.',
            'A listener that throws does not make the operation fail. The'
              + ' failure is counted in stats().listenerFailures, and the other'
              + ' events are still told.',
            'remove(key) returns the old value, or null. An expired key gives'
              + ' null and is told EXPIRED.',
            'peek(key) and containsKey(key) answer without being a use and'
              + ' without counting a hit or a miss. clear() empties the cache.',
            'stats() returns hits, misses, inserts, exits(cause), left() and'
              + ' hitRate(). inserts = live + left, always.',
            'With no listener set, the cache behaves as it did.',
          ],
        }),
        p(`Run the grader from this stage's folder,`
          + ` ${k('prep/code/stages/stage-05-exits')}. It reads your folder`
          + ` through the cache's builder, the public methods and the listener`
          + ` only. This is what it prints for the finished files of this`
          + ` stage:`),
        run({ stage: S, file: R('grade-reference.txt'),
          by: 'lab/u05/drill/grade.sh' }),
        p(`It cannot see HOW you tell after the lock. A cache that hands every`
          + ` event to a thread of its own would pass check eight and be a`
          + ` different design. And its check of "not under the lock" waits a`
          + ` few seconds before it gives up on a cache that fails it.`),
        { part: 'absorb', title: 'Ten minutes: misses exceed hits. Size, or the rule?',
          html:
          p(`The round's version of this unit is one question, late, with the`
            + ` clock running: "the cache misses more than it hits. Is it too`
            + ` small, or is the eviction rule wrong? How would you find out?"`
            + ` The counters say that it misses. They do not say why. One`
            + ` small class can: a listener that remembers the KEYS of entries`
            + ` that were evicted, and no values. A miss on a remembered key`
            + ` is called a ${t('ghost', 'ghost hit')}: a miss a bigger cache would have`
            + ` served.`)
          + say(`"Misses exceed hits: the size or the policy, and what diagnosis`
            + ` would you run" is a question in the newer question-bank rows,`
            + ` from a senior round.`,
          { from: 'sourced', source: 'research/DELTA.md' })
          + cold({
            minutes: 10, stage: S, grader: 'lab/u05/drill/absorb.sh',
            prompt: `Add ${k('strategies/GhostKeys.java')} to the stage in`
              + ` ${k('prep/drills/u05')}, or to a copy of this stage's files.`
              + ` Say aloud, before you type, which files you will touch and`
              + ` which you will not.`,
            print: [
              'strategies.GhostKeys<K, V> implements RemovalListener<K, V>.'
                + ' new GhostKeys<>(limit).',
              'It remembers the key of every EVICTED entry, and of no other'
                + ' cause. At most `limit` keys; the oldest is forgotten first.',
              'boolean missed(key): the caller calls it for every get that'
                + ' returned null. True if the key is remembered; the key is'
                + ' then forgotten, and counted.',
              'long ghostHits(): how many times missed returned true.',
              'String verdict(long misses): "SIZE" when at least half of the'
                + ' misses were ghost hits, otherwise "NOT SIZE".',
              'The cache calls a listener from any thread.',
              'Do not change the cache.',
            ],
          })
          + p(`Before you start, the grader says this about the stage as it`
            + ` stands, with no such class in it. The last line is the lab's`
            + ` own: it records that the grader did refuse.`)
          + run({ stage: S, file: R('absorb-before.txt'),
            by: 'lab/u05/drill/absorb.sh' })
          + p(`And this about a reference answer, which is in the stage's lab`
            + ` and not on this page:`)
          + run({ stage: S, file: R('absorb-reference.txt'),
            by: 'lab/u05/drill/absorb.sh' })
          + check({
            q: `AFTER your attempt: which files did you touch? And what can the`
              + ` verdict ${k('NOT SIZE')} not tell you?`,
            a: `One new file. Not the cache, not the models: the listener and`
              + ` the counters were the whole seam. ${k('NOT SIZE')} only rules`
              + ` the size out, up to ${k('limit')} more entries. The keys may`
              + ` be new every time, and then no cache helps. Or the rule may`
              + ` be evicting the wrong entries; to learn that you replay the`
              + ` same reads under another rule and compare the counters. And`
              + ` "a bigger cache would have served it" is exact only for`
              + ` least recently used, where a bigger cache always holds`
              + ` everything a smaller one does. The cut-off of one half is this`
              + ` preparation's own choice, not a standard one. Say those limits`
              + ` aloud.` })
          + p(`Measuring one rule against another on the same reads is done in`
            + ` the earlier prep:`
            + ` ${c3('u09', 'harness', 'measuring one rule against another')}.`) },
      ],
    },
  ],

  card: {
    one: 'Every entry leaves through exit(node, cause). It removes, tells the rule,'
      + ' and tell counts the exit and writes the event down. The listener is'
      + ' called from a batch, after the lock.',
    say: '"Every exit goes through one private method, so each is counted and told'
      + ' exactly once, with its cause. The event is queued under the lock and the'
      + ' listener is called after it, so it can call the cache back, block or'
      + ' throw without harming the cache. The counters check each other: inserts'
      + ' equals live plus left."',
    carries: 'Every later way to leave is one call to exit. Every later duty for'
      + ' an exit is one line in tell. Every later thing that must not run under'
      + ' the lock goes into afterUnlock.',
    reverses: 'Unit four\'s cache removed an entry wherever it happened to be'
      + ' standing. No method does that any more: the three hand-written removals'
      + ' are gone.',
  },
};
