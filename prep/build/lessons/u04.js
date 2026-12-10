'use strict';
// Unit 4: stage 3's cache made safe for threads, in five steps. Nothing is shown
// finished first: the lock, the private write path, putIfAbsent, replace, compute and
// the sweeper each arrive at the step whose run needed them. Every schedule is FORCED
// (lab/u04/steps/Gate.java), never raced. The stage's files come last, as the result.

const {
  c3, t, k, n, g, p, ul, steps, table, fileBench, flow, pointedAt, diffBench, run, stepper,
  predict, check, say, defend, decisions, figure, completion, cold, ladder,
} = require('../dsl');

const S = 'stage-04-threads';
const R = name => 'lab/u04/runs/' + name;
const N = (value, file) => n(value, S, R(file));
const STEP = (no, file) => `lab/u04/steps/s${no}/${file || 'Cache.java'}`;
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
const act = (x, y, w, label, extra) => box(x, y, w, 36, extra)
  + `<text x="${x + 10}" y="${y + 23}" font-size="12">${label}</text>`;
const lane = (y, name) => `<text x="16" y="${y + 23}" ${MONO} font-weight="600">${name}</text>
<line x1="60" y1="${y + 18}" x2="850" y2="${y + 18}" stroke="currentColor" opacity="0.2"/>`;

// ---------------------------------------------------------------- the drawings

const figRace = figure({
  caption: 'Schedule one, on stage 3\'s cache. Time runs left to right. Each thread'
    + ' counts, then stores. A is stopped between its two halves, and B does both of'
    + ' its halves inside the gap.',
  svg: `<svg viewBox="0 0 860 230" role="img" aria-label="Two rows, thread A and
 thread B. A counts two entries of three and is then stopped. In the gap B counts two
 of three and stores d. Then A stores c. Under the rows, the map goes from a b, to a b
 d, to a b c d: four entries in a cache of three.">${ARROW('u4a')}${SVG_G}
${lane(30, 'A')}${lane(100, 'B')}
${act(80, 30, 190, 'counts: 2 of 3, room')}
<text x="290" y="53" font-size="12" style="fill: var(--cold)">stopped here</text>
${act(640, 30, 110, 'stores c')}
${act(300, 100, 190, 'counts: 2 of 3, room')}
${act(506, 100, 110, 'stores d')}
<text x="16" y="186" font-size="12" opacity="0.75">the map</text>
<text x="80" y="186" ${MONO}>a b</text>
<text x="506" y="186" ${MONO}>a b d</text>
<text x="640" y="186" ${MONO} style="fill: var(--hot)">a b c d</text>
<text x="640" y="208" font-size="12" style="fill: var(--hot)">four, in a cache of three</text>
<line x1="561" y1="140" x2="561" y2="170" stroke="currentColor" marker-end="url(#u4a)"/>
<line x1="695" y1="70" x2="695" y2="170" stroke="currentColor" marker-end="url(#u4a)"/>
</g></svg>`,
});

const figLock = figure({
  caption: 'One lock, inside the cache. Everything the public methods read or write'
    + ' sits behind it. One thread is inside; every other caller is parked at the'
    + ' first line of the method it called. The private methods take no lock: they'
    + ' are only ever called by a method that holds it.',
  svg: `<svg viewBox="0 0 860 280" role="img" aria-label="On the left three threads.
 One has an arrow into a box labelled Cache; two are labelled waiting. Inside the Cache
 box a dashed box labelled guarded by the lock holds the map, the rule's order, the
 expiry heap, the capacity and the rule. Below it the private methods find, write and
 expireDue.">${ARROW('u4b')}${SVG_G}
${box(280, 20, 560, 240)}
<text x="296" y="46" ${MONO} font-weight="600">Cache</text>
<text x="380" y="46" font-size="12" opacity="0.75">lock: one ReentrantLock, private</text>
${box(300, 62, 520, 110, 'stroke-dasharray="5 4"')}
<text x="316" y="84" font-size="12" style="fill: var(--hot)">guarded by the lock</text>
${['the map', 'the rule\'s order', 'the expiry heap', 'capacity, rule'].map((label, i) =>
    box(316 + i * 124, 100, 112, 50) + `<text x="${326 + i * 124}" y="130"
 font-size="12">${label}</text>`).join('')}
<text x="316" y="204" font-size="12" opacity="0.75">private, no lock of their own:</text>
<text x="316" y="228" ${MONO} font-size="12">find   write   expireDue   newNode</text>
${box(20, 50, 130, 36)}<text x="32" y="73" font-size="12">thread 1: put</text>
<line x1="154" y1="68" x2="276" y2="68" stroke="currentColor" marker-end="url(#u4b)"/>
<text x="166" y="58" font-size="11" style="fill: var(--hot)">holds the lock</text>
${box(20, 120, 130, 36, 'stroke-dasharray="5 4"')}
<text x="32" y="143" font-size="12">thread 2: get</text>
${box(20, 180, 130, 36, 'stroke-dasharray="5 4"')}
<text x="32" y="203" font-size="12">thread 3: size</text>
<text x="166" y="143" font-size="11" style="fill: var(--cold)">waiting at lock()</text>
<text x="166" y="203" font-size="11" style="fill: var(--cold)">waiting at lock()</text>
</g></svg>`,
});

const figCompute = figure({
  caption: 'One call of compute. The lock is held twice, briefly, and never while the'
    + ' caller\'s function runs. The second hold asks one question before it stores:'
    + ' is the value still the one the function was given?',
  svg: `<svg viewBox="0 0 860 220" role="img" aria-label="Left to right: a box, lock,
 read the value, unlock. Then a dashed box, the caller's function, no lock held. Then
 a box, lock, is the value the one I read. From it an arrow labelled yes to a box,
 write, unlock, return; and an arrow labelled no, somebody wrote, going back to the
 first box.">${ARROW('u4c')}${SVG_G}
${box(20, 70, 170, 56)}
<text x="32" y="94" font-size="12">lock</text>
<text x="32" y="112" font-size="12">seen = the value; unlock</text>
<line x1="194" y1="98" x2="236" y2="98" stroke="currentColor" marker-end="url(#u4c)"/>
${box(240, 70, 190, 56, 'stroke-dasharray="5 4"')}
<text x="252" y="94" font-size="12" style="fill: var(--hot)">no lock held</text>
<text x="252" y="112" font-size="12">next = function(seen)</text>
<line x1="434" y1="98" x2="476" y2="98" stroke="currentColor" marker-end="url(#u4c)"/>
${box(480, 70, 170, 56)}
<text x="492" y="94" font-size="12">lock</text>
<text x="492" y="112" font-size="12">is the value still seen?</text>
<line x1="654" y1="98" x2="696" y2="98" stroke="currentColor" marker-end="url(#u4c)"/>
<text x="660" y="88" font-size="11">yes</text>
${box(700, 70, 140, 56)}
<text x="712" y="94" font-size="12">write(fresh)</text>
<text x="712" y="112" font-size="12">unlock; return</text>
<path d="M 565 130 C 565 196, 105 196, 105 132" fill="none" stroke="currentColor"
 stroke-dasharray="4 3" marker-end="url(#u4c)"/>
<text x="250" y="204" font-size="12" style="fill: var(--cold)">no: somebody wrote the
 key in between. Unlock, and start again with the new value</text>
<text x="20" y="40" font-size="12" opacity="0.75">the loop of compute, one pass</text>
</g></svg>`,
});

const figStripes = figure({
  caption: 'The branch. Each stripe is a whole cache with its own lock, so two threads'
    + ' on different stripes do not meet. Each stripe also has its own capacity, its'
    + ' own order and its own heap, and none of them can see the others.',
  svg: `<svg viewBox="0 0 860 230" role="img" aria-label="A box on the left, the key,
 with an arrow labelled hash of the key, modulo four, to one of four boxes. Each of the
 four boxes is a whole cache: its own lock, map, order, heap, and a capacity of
 eight.">${ARROW('u4d')}${SVG_G}
${box(20, 90, 110, 40)}<text x="34" y="115" ${MONO}>put(k, v)</text>
<line x1="134" y1="110" x2="216" y2="110" stroke="currentColor" marker-end="url(#u4d)"/>
<text x="136" y="98" ${MONO} font-size="11">hash % 4</text>
${[0, 1, 2, 3].map(i => box(220 + i * 158, 40, 146, 150)
    + `<text x="${232 + i * 158}" y="64" ${MONO} font-weight="600">stripe ${i}</text>
<text x="${232 + i * 158}" y="88" font-size="12" style="fill: var(--hot)">its own lock</text>
<text x="${232 + i * 158}" y="110" font-size="12">its own map</text>
<text x="${232 + i * 158}" y="130" font-size="12">its own order</text>
<text x="${232 + i * 158}" y="150" font-size="12">its own heap</text>
<text x="${232 + i * 158}" y="172" font-size="12" style="fill: var(--cold)">capacity 8
 of the 32</text>`).join('')}
</g></svg>`,
});

// ---------------------------------------------------------------- the page

module.exports = {
  repMinutes: 30,
  lede: `You hold the cache of stage 3: a map, an eviction rule, entries that expire.
One thread uses it. The interviewer now says "make it thread-safe", the most common
follow-up there is. Five steps do it. Each starts with a program that breaks the cache
you have on a schedule that is forced, not hoped for; then comes the one piece that
fixes it, named at that moment; then the same program again. The stage's files come
last. From this unit on, every stage is written to hold the lock.`,

  sections: [
    // ------------------------------------------------------------------ 1
    {
      id: 'bare', kind: 'mechanism', covers: ['K04', 'V4.01'],
      short: 'Two threads, no lock',
      question: 'What exactly goes wrong when two threads use stage 3\'s cache?',
      parts: [
        p(`A ${t('thread')} is one sequence of steps a program is running. A program`
          + ` with two threads runs two sequences at once, and they can both hold a`
          + ` reference to the same cache. A class that stays correct when that happens`
          + ` is called ${t('thread-safe')}. Nothing in stage 3 expects it. Before`
          + ` adding anything, look at what breaks, because the fix is shaped by the`
          + ` failure.`),
        p(`The failure is hard to see by just starting two threads: most of the`
          + ` time they miss each other. So this unit never races. Its programs`
          + ` ${t('force a schedule', 'force')} one: a named thread is stopped at a`
          + ` named call in the middle of ${k('put')}, the other thread is run, and`
          + ` then the first is released. The stopping is done from outside the`
          + ` cache, through two things the cache already calls in the middle of its`
          + ` work: the eviction rule and the expiry policy. A small lab class,`
          + ` ${k('lab/u04/steps/Gate.java')}, wraps either one and stops the thread`
          + ` it is told to. The cache itself is not changed to be tested.`),
        { part: 'step1', title: 'Step 1: stage 3\'s cache, two threads, two schedules',
          html:
          p(`Here is ${k('put')} as stage 3 left it. Read it as two halves: lines`
            + ` that LOOK (is the key here, is the cache full) and lines that CHANGE`
            + ` (remove the coldest, store the new node).`)
          + diffBench({
            broken: { stage: S, file: STEP(1), from: 97, to: 121,
              label: 'stage 3, as it stands', word: 'left' },
            fixed: { stage: S, file: STEP(1), from: 97, to: 121,
              label: 'the same lines again', word: 'right' } })
          + p(`Both columns are the same file; nothing is marked because nothing`
            + ` has changed yet. Keep the left one in view for the question.`)
          + predict({ id: 'p-s1',
            q: `Capacity ${g(3)}, holding ${k('a')} and ${k('b')}. One thread, A, calls`
              + ` ${k('put(c)')} and is stopped just after it has checked whether`
              + ` the cache is full. Another thread, B, calls ${k('put(d)')} and`
              + ` runs to the end. Then A goes on. How many entries does the cache hold?`,
            keys: '4|four',
            a: `Four, in a cache of three. A checked while there were two entries,`
              + ` so it decided nobody had to leave. B checked while there were`
              + ` still two, and stored. A then stored on the strength of a count`
              + ` that was no longer true.` })
          + figRace
          + stepRun(1)
          + p(`Walk schedule one state by state.`)
          + steps([
            `The map holds ${k('a')}, ${k('b')}. Capacity ${g(3)}.`,
            `A: ${k('map.size() == capacity')} is false. A will not evict. A is`
              + ` stopped.`,
            `B: the same test, the same answer. B stores ${k('d')}. The map holds`
              + ` three.`,
            `A: released. It does not look again. It stores ${k('c')}. The map`
              + ` holds ${N('4', 's1.txt')}.`,
            `The invariant sheet is read: rule ${k('I2')}, never more entries than the`
              + ` capacity, is broken. Nothing threw. No caller was told.`,
          ])
          + predict({ id: 'p-s1b',
            q: `Schedule two. The cache is full: ${k('a')}, ${k('b')}, ${k('c')},`
              + ` with ${k('a')} the coldest. A calls ${k('put(d)')}, picks the`
              + ` node to evict, and is stopped before the rule unlinks it. B`
              + ` calls ${k('put(e)')}. Which node does B pick to evict?`,
            keys: 'a|same',
            a: `The same one, ${k('a')}. A has chosen it and changed nothing`
              + ` yet, so it is still the coldest node in the list when B asks.` })
          + predict({ id: 'p-s1c',
            q: `B unlinks ${k('a')} and stores ${k('e')}. A is released and now`
              + ` unlinks ${k('a')} too. ${k('unlink')} reads the node's`
              + ` ${k('prev')}, which the first unlink set to ${k('null')}. What`
              + ` does A's caller see?`,
            keys: 'null|exception|throw|npe|crash|error',
            a: `A ${k('NullPointerException')} out of ${k('put')}. And ${k('d')}`
              + ` is not in the cache.` })
          + p(`Schedule two is the loud one. The cache is full. A picks the`
            + ` coldest node, ${k('a')}, and is stopped before the rule unlinks it.`
            + ` B picks the same node, because it is still the coldest, unlinks it`
            + ` and stores ${k('e')}. A is released and unlinks a node that is no`
            + ` longer in the list: its ${k('prev')} is ${k('null')}, and the`
            + ` ${k('put')} of ${k('d')} ends in a ${k('NullPointerException')}.`
            + ` The value A was asked to store is nowhere.`)
          + check({
            q: `In schedule two the sheet holds at the end. Is the cache correct?`,
            a: `No. The sheet describes the inside of the cache; it cannot see`
              + ` that a caller's ${k('put')} threw and its value was dropped. A`
              + ` clean sheet after a broken call is why the oracle in this stage`
              + ` also counts every thread that threw.` })
          + say(`With nothing keeping two threads apart I can break the cache two`
            + ` ways on a forced`
            + ` schedule: two puts that leave four entries in a cache of three,`
            + ` and two puts that pick the same victim, where the second unlink`
            + ` throws.`,
          { from: 'measured', stage: S, run: R('s1.txt') })
          + p(`Both failures have one shape. A thread looked, and then acted on`
            + ` what it saw, and between the two another thread changed the thing`
            + ` it had looked at. That shape has a name,`
            + ` ${t('check-then-act')}, and the stretch of lines that must not be`
            + ` interleaved is a ${t('critical section')}. If you want to watch`
            + ` the same breakage arrive by chance, with nothing forced, that is`
            + ` ${c3('u25', 'broken', 'the unlocked cache under a real race')}.`)
          + p(`What these two runs do not show: every way it can break. They are`
            + ` two schedules out of a very large number. A reader and a writer`
            + ` tear the list just as well. Two are enough to fix the shape of the`
            + ` answer; the oracle at the end of the page is what looks wider.`) },
      ],
    },

    // ------------------------------------------------------------------ 2
    {
      id: 'lock', kind: 'mechanism', covers: ['K04', 'V4.01'],
      short: 'One lock, inside the cache',
      question: 'What is the smallest change that makes both schedules impossible?',
      parts: [
        p(`The look and the act have to be one step that no other thread can get`
          + ` into the middle of. Java's tool for that is a ${t('lock')}: an object`
          + ` that one thread at a time can hold. A thread that asks for a lock`
          + ` another thread holds stops there, and goes on when the lock is`
          + ` released. Java offers it twice: as the keyword`
          + ` ${t('synchronized')}, and as a class, ${t('ReentrantLock')}. The`
          + ` step uses the class; why is said under the run.`),
        { part: 'step2', title: 'Step 2: lock, try, finally around every public body',
          html:
          p(`One field, and three lines around the body of every public method.`
            + ` The lines inside do not change at all; they are only indented.`
            + ` Here is ${k('get')}, before and after.`)
          + diffBench({
            broken: { stage: S, file: STEP(1), from: 55, to: 66,
              label: 'step 1: no lock', word: 'step 1' },
            fixed: { stage: S, file: STEP(2), from: 58, to: 74,
              label: 'step 2: the lock around the body', word: 'step 2' } })
          + p(`Three things in those lines are easy to get wrong.`)
          + ul([
            `${k('lock.lock()')} is BEFORE the ${k('try')}. If taking the lock`
              + ` itself failed inside the ${k('try')}, the ${k('finally')} would`
              + ` release a lock this thread does not hold.`,
            `${k('lock.unlock()')} is in a ${k('finally')}. Schedule two showed a`
              + ` method ending in an exception. Without the ${k('finally')}, that`
              + ` exception would leave the lock held for ever and every later`
              + ` caller would wait for ever.`,
            `The ${k('return')} of the miss moved below the ${k('finally')}. It is`
              + ` the same miss; it simply needs no lock to return ${k('null')}.`,
          ])
          + p(`The same three lines go around ${k('size')}, ${k('keys')},`
            + ` ${k('put')}, ${k('sweep')}, ${k('setPolicy')} and ${k('audit')}.`
            + ` The private methods, ${k('find')} and ${k('expireDue')}, get`
            + ` none: they are only ever called from a public method that already`
            + ` holds the lock.`)
          + figLock
          + predict({ id: 'p-s2',
            q: `Schedule one again, on the locked cache. A is stopped in the`
              + ` middle of ${k('put(c)')}, as before. B calls ${k('put(d)')}.`
              + ` What does B do, and how many entries are there at the end?`,
            keys: 'wait|block|3|three',
            a: `B waits at ${k('lock.lock()')}; A is stopped while it holds the`
              + ` lock. When A is released it stores ${k('c')} and unlocks. Only`
              + ` then does B count, and it counts three of three: full. It`
              + ` removes the coldest and stores ${k('d')}. Three entries.` })
          + stepRun(2)
          + p(`The same two schedules, forced the same way, and in both the`
            + ` second thread is reported waiting. The last block runs eight`
            + ` threads with nothing forced and reads the sheet afterwards:`
            + ` ${N('0', 's2.txt')} threads threw and ${N('32', 's2.txt')}`
            + ` entries are held in a cache of that capacity. Step through`
            + ` schedule one on both caches; switch between them with the two`
            + ` buttons.`)
          + stepper({
            id: 'st-lock',
            caption: 'Schedule one: two new keys, room for one. With no lock, and'
              + ' with one.',
            tracks: [
              { label: 'no lock', stage: S, rec: R('trace-nolock.json'),
                by: 'lab/u04/drivers/Trace.java' },
              { label: 'one lock', stage: S, rec: R('trace-lock.json'),
                by: 'lab/u04/drivers/Trace.java' },
            ],
            predicts: {
              2: { about: 'B: put d', keys: 'store|wait|block',
                q: 'A is stopped in the middle of its put. On the cache you have'
                  + ' chosen, what happens to B\'s put?',
                a: 'No lock: B counts two of three, sees room, and stores d. One'
                  + ' lock: B waits at the first line of put, because A holds the'
                  + ' lock while it is stopped.' },
              3: { about: 'A is released', keys: 'c|store|4|four|3|three',
                q: 'A goes on from where it stopped. What does it do, and how many'
                  + ' entries are held straight after?',
                a: 'It stores c without looking again, on both caches. No lock:'
                  + ' that makes four, because d is already in. One lock: that'
                  + ' makes three, because B has stored nothing yet.' },
              4: { about: 'at the end', keys: 'a|nobody|none|no one',
                q: 'Which key, if any, has been evicted by the end?',
                a: 'No lock: none, and that is the defect: four entries, capacity'
                  + ' three. One lock: a. B counted after A had stored, found the'
                  + ' cache full, and made room first.' },
            },
          })
          + check({
            q: `${k('size()')} reads one number. Why does it take the lock?`,
            a: `Because another thread may be in the middle of changing the`
              + ` map it reads from. Java also gives no promise that a thread`
              + ` sees another thread's latest write unless both go through the`
              + ` same lock (a rule of the language, stated here and not run).`
              + ` Taking the lock is what makes the number one that was true at`
              + ` some moment.` })
          + p(`A lock used this way, with everything an object owns behind it and`
            + ` every public method taking it, is called a ${t('monitor')}. It is`
            + ` the oldest pattern for a thread-safe object, and it is what`
            + ` ${k('synchronized')} on every method would also give you. The`
            + ` explicit ${k('ReentrantLock')} is used here for one reason you can`
            + ` say in a room: the field is ${k('private')}. With`
            + ` ${k('synchronized')} methods the lock is the cache object itself,`
            + ` and any caller can write ${k('synchronized (cache)')} around slow`
            + ` code of its own and stall every other user. Nobody outside can`
            + ` take a private lock. "Reentrant" means the thread that holds it`
            + ` may take it again without waiting for itself; nothing in this`
            + ` stage does.`)
          + say(`I put one lock inside the cache and take it around every public`
            + ` method, with the unlock in a finally. Without it I can show two`
            + ` puts leaving four entries in a cache of three; with it the second`
            + ` put waits and the count is three.`,
          { from: 'measured', stage: S, run: R('s2.txt') })
          + decisions({
            title: 'What the lock has decided',
            rows: [
              ['Where is the lock?', 'Inside the cache, private. There is no way'
                + ' to get an unlocked cache, and no wrapper class.',
              `${k('lab/u04/steps/s2/Cache.java')}`],
              ['Which methods take it?', 'Every public one, the test hook'
                + ` ${k('audit')} included.`, 'the run above'],
              ['Do reads take it?', 'Yes, the same exclusive lock. Why is the'
                + ' section on reads below.', `${k('lab/u04/runs/reads.txt')}`],
              ['What if the body throws?', `The ${k('finally')} releases the lock.`,
                'the diff above'],
            ],
            where: `How these are asked for in a room, and in what order, is the`
              + ` business of the rounds unit; this page only states what the code`
              + ` decided.`,
          })
          + p(`What this is not. It is not a claim that the cache is fast with`
            + ` many threads: one lock means one thread inside at a time, and the`
            + ` section on striping counts that. And it is not yet enough for a`
            + ` caller who needs two calls to be one step. That is next. For the`
            + ` lock on its own, at length:`
            + ` ${c3('u26', 'locked', 'the first lock, built slowly')}.`) },
      ],
    },

    // ------------------------------------------------------------------ 3
    {
      id: 'atomic', kind: 'mechanism', covers: ['K04', 'V4.02', 'F05'],
      short: 'Check and act as one call',
      question: 'Every call is safe now. Why can two safe calls in a row still lose data?',
      parts: [
        p(`The lock makes each call one step. It says nothing about two calls. A`
          + ` caller who writes "store this only if nobody has stored one" as a`
          + ` ${k('get')} followed by a ${k('put')} has written step 1's failure`
          + ` again, one level up: a look, a gap, an act.`),
        { part: 'step3', title: 'Step 3: putIfAbsent and replace, over one write path',
          html:
          predict({ id: 'p-s3a',
            q: `Two threads each run ${k('if (cache.get(k) == null) cache.put(k, mine)')}`
              + ` on step 2's cache, and each is held between its ${k('get')} and`
              + ` its ${k('put')} until the other has asked too. How many of the`
              + ` two store a value?`,
            keys: '2|two|both',
            a: `Both. Each asked while the key was absent.` })
          + run({ stage: S, file: R('need-s3.txt'), by: STEP(2, 'Need.java') })
          + p(`${N('2', 'need-s3.txt')} threads each found no value and each`
            + ` stored its own. The cache did nothing wrong: four calls, each`
            + ` under the lock. The gap is in the caller's code, between its`
            + ` ${k('get')} and its ${k('put')}, where the cache's lock is not`
            + ` held. No lock the cache keeps to itself can close a gap outside`
            + ` the cache. So the look and the act have to move INSIDE, into one`
            + ` method that holds the lock across both. An operation like that,`
            + ` which no other thread can see half done, is called`
            + ` ${t('atomic')}.`)
          + p(`Write ${k('putIfAbsent')} and you meet a small problem at once. It`
            + ` must look the key up and, if it is absent, do everything`
            + ` ${k('put')} does, all in one hold of the lock. Everything`
            + ` ${k('put')} does is, at this moment, the body of a public method`
            + ` that takes the lock itself. So that body moves out into a private`
            + ` method that expects the lock to be held already, and ${k('put')}`
            + ` becomes a caller of it like any other.`)
          + diffBench({
            broken: { stage: S, file: STEP(2), from: 119, to: 150,
              label: 'step 2: put holds the whole write', word: 'step 2' },
            fixed: { stage: S, file: STEP(3), from: 119, to: 209,
              label: 'step 3: one private write path, three callers',
              word: 'step 3' } })
          + ul([
            `${k('write(fresh)')} is the old body of ${k('put')}, and it takes no`
              + ` lock: its comment says it is called under one. Exactly one line`
              + ` of the body is rewritten. Where it said`
              + ` ${k('node = new Node<>(key, value)')} it now says`
              + ` ${k('node = fresh')}.`,
            `${k('newNode')} builds the node BEFORE the lock is taken. Building a`
              + ` node touches nothing shared, so there is no reason to make other`
              + ` threads wait for it. The rule this starts is the one the whole`
              + ` stage keeps: under the lock, only what must be.`,
            `${k('putIfAbsent')} is then four lines inside the lock: find, answer`
              + ` with the value that is there, or write and answer ${k('null')}.`,
            `${k('replace')} is the mirror: find, answer ${k('false')} if nothing`
              + ` is there, or write.`,
            `${k('write')} answers ${k('true')}. In this stage it can answer`
              + ` nothing else. The shape is fixed by the design for a later`
              + ` stage, where a write can be refused; here it only lets`
              + ` ${k('replace')} end in one line.`,
          ])
          + predict({ id: 'p-s3b',
            q: `A calls ${k('putIfAbsent(k, 1)')} and is stopped in the middle of`
              + ` its write. B calls ${k('putIfAbsent(k, 2)')}. Once A is released,`
              + ` what is B answered?`,
            keys: '1|one|a\'s',
            a: `One: the value A stored. B waited for the lock, then found the`
              + ` key there and left it alone.` })
          + stepRun(3)
          + p(`Forced: A is stopped in the middle of its write and B's`
            + ` ${k('putIfAbsent')} waits; B is then answered with A's value.`
            + ` Free: of eight threads, ${N('1', 's3.txt')} stored. The arithmetic`
            + ` is the point: before, the winners could be anything from one to`
            + ` the number of threads; now it is one, by construction.`)
          + check({
            q: `${k('putIfAbsent')} could have been written as`
              + ` ${k('if (get(key) == null) put(key, value)')} inside the lock,`
              + ` since the lock is reentrant. What would differ?`,
            a: `It would be correct for threads, and wrong for the rule:`
              + ` ${k('get')} counts as a use, so a ${k('putIfAbsent')} that`
              + ` stored nothing would still promote the entry and, with expiry`
              + ` after access, renew its deadline. ${k('find')} looks without`
              + ` telling the rule. A public method calling another public method`
              + ` also takes the lock twice, which works and hides which lines`
              + ` are the critical section.` }) },
        { part: 'step4', title: 'Step 4: compute, and whose code runs under the lock',
          html:
          p(`${k('putIfAbsent')} and ${k('replace')} store a value the caller`
            + ` already has. A counter needs a new value that DEPENDS on the old`
            + ` one. The caller writes it with what exists:`)
          + run({ stage: S, file: R('need-s4.txt'), by: STEP(3, 'Need.java') })
          + p(`Two increments, and the counter says ${N('1', 'need-s4.txt')}.`
            + ` This is a ${t('lost update')}: both threads read zero, both`
            + ` stored one. The cure looks obvious: a method that takes the`
            + ` caller's function, and calls it inside the lock, between the read`
            + ` and the write. Here is that method, and beside it the one the`
            + ` stage keeps.`)
          + diffBench({
            broken: { stage: S, file: 'lab/u04/wrong/underlock/Cache.java',
              from: 177, to: 193, label: 'wrong: the function under the lock',
              word: 'wrong' },
            fixed: { stage: S, file: STEP(4), from: 175, to: 201,
              label: 'step 4: the function outside it', word: 'step 4' } })
          + predict({ id: 'p-s4',
            q: `The left version is shorter and is correct for one cache. Two`
              + ` caches, X and Y. One thread, A, calls ${k('X.compute')} with a`
              + ` function that reads Y. Another, B, calls ${k('Y.compute')} with`
              + ` a function that reads X. Both are inside their functions. What`
              + ` happens?`,
            keys: 'deadlock|dead lock|stuck|wait forever|hang',
            a: `A holds X's lock and wants Y's. B holds Y's lock and wants X's.`
              + ` Neither can go on, and neither will ever let go: a`
              + ` ${t('deadlock')}.` })
          + run({ stage: S, file: R('wrong-underlock.txt'),
            by: 'lab/u04/wrong/underlock/Run.java' })
          + p(`The last three lines are not this program's opinion. They are the`
            + ` JVM's own report: ${N('2', 'wrong-underlock.txt')} threads, each`
            + ` waiting for a lock the other holds. The function is the`
            + ` caller's code. The cache cannot know what it does: it may read`
            + ` another cache, call a service, or call this cache again. So the`
            + ` rule of this prep, from here to the last stage: the caller's`
            + ` code never runs while the lock is held.`)
          + figCompute
          + p(`With the function outside the lock, the read and the write are in`
            + ` two separate holds, and a writer can get in between. That is`
            + ` step 1's gap again, and this time it is closed without holding`
            + ` the lock across it: the second hold CHECKS. If the value is no`
            + ` longer the one the function was given, the answer is thrown away`
            + ` and the loop starts again with the new value.`)
          + stepRun(4)
          + steps([
            `A: ${k('compute(n, v -> v + 1)')}. First hold: it reads zero.`
              + ` Unlocks. It is inside the function.`,
            `M: ${k('put(n, 10)')}. The lock is free, so M does not wait. This`
              + ` is the point of the design: a slow function holds nobody up.`,
            `A: the function returns one. Second hold: the value is ten, not the`
              + ` zero A read. A stores nothing and goes round again.`,
            `A: reads ten, the function returns eleven, the value is still ten:`
              + ` it writes. The function ran ${N('2', 's4.txt')} times and the`
              + ` counter is ${N('11', 's4.txt')}. Neither write was lost.`,
          ])
          + p(`Then eight threads, two thousand increments each, nothing forced:`
            + ` ${N('16000', 's4.txt')}. The cost of each attempt is the cost of`
            + ` a ${k('put')}; it repeats only when another thread wrote that key`
            + ` in between.`)
          + p(`What this is not. It is not "the function runs exactly once":`
            + ` it ran twice above. A function passed to ${k('compute')} must be`
            + ` safe to run again, so it must not send an email or charge a`
            + ` card. And the check compares references, ${k('!=')}, not`
            + ` ${k('equals')}: if another thread stored the very same object`
            + ` back, the check does not notice. For a function of the value that`
            + ` is harmless, since the same input gives the same answer, and it`
            + ` is a weak spot to name before the interviewer does. The trade,`
            + ` both ways: under the lock is simpler and can never repeat the`
            + ` function, and it can deadlock and makes everyone wait for the`
            + ` slowest caller; outside the lock can repeat, and can do neither`
            + ` of those. The lock-order deadlock at length:`
            + ` ${c3('u28', 'deadlock', 'two locks taken in two orders')}.`)
          + say(`Compound operations go inside the cache: putIfAbsent, replace`
            + ` and compute each hold the lock across the check and the write.`
            + ` Compute runs the caller's function outside the lock and stores`
            + ` only if nobody wrote in between; I can show the version that`
            + ` runs it under the lock deadlocking two caches.`,
          { from: 'measured', stage: S, run: R('wrong-underlock.txt') })
          + decisions({
            title: 'What the compound operations have decided',
            rows: [
              [`What does ${k('putIfAbsent')} answer?`, `${k('null')} if its value`
                + ` went in; otherwise the value already there, which it leaves`
                + ` alone and does not count as used.`,
              `${k('lab/u04/runs/s3.txt')}`],
              [`Does ${k('replace')} create?`, 'No. A missing or expired key'
                + ` answers ${k('false')} and stores nothing.`,
              `${k('lab/u04/runs/s3.txt')}`],
              [`What does ${k('compute')}'s function get for a missing key?`,
                `${k('null')}. It must answer with a value; a ${k('null')} answer`
                + ` is refused like any other null value.`,
                `${k('lab/u04/drill/Grade.java')}`],
              ['May the function run more than once?', 'Yes, whenever the key was'
                + ' written in between.', `${k('lab/u04/runs/s4.txt')}`],
            ],
            where: `How to ask the interviewer which of these they want is in the`
              + ` rounds unit.`,
          }) },
      ],
    },

    // ------------------------------------------------------------------ 4
    {
      id: 'sweeper', kind: 'mechanism', covers: ['V3.04', 'F03', 'K04'],
      short: 'The sweeper, a thread of the cache\'s own',
      nofig: 'the two schedules are walked as numbered states beside their runs, and'
        + ' the broken sweep is shown beside the fixed one',
      question: 'Who clears an expired entry that nobody ever touches again?',
      parts: [
        p(`Stage 3 clears expired entries in two places: a ${k('get')} of that`
          + ` key, and the first lines of any write. Both need a caller. Now`
          + ` that the cache is safe for more than one thread, it can have a`
          + ` thread of its own to do that clearing: a ${t('sweeper')}.`),
        { part: 'step5', title: 'Step 5: startSweeper, close, and sweepEvery',
          html:
          predict({ id: 'p-s5a',
            q: `Fifty entries are put, each to live five ticks. The clock moves`
              + ` ten ticks. Nobody calls the cache again. How many entries does`
              + ` ${k('size()')} report?`,
            keys: '50|fifty|all',
            a: `Fifty. Nothing in the cache runs unless a caller calls it.` })
          + run({ stage: S, file: R('need-s5.txt'), by: STEP(4, 'Need.java') })
          + p(`All ${N('50', 'need-s5.txt')} are expired and all are still held.`
            + ` They cost memory, and they count toward the capacity. The method`
            + ` that clears them already exists: ${k('sweep(maxWork)')}, public`
            + ` since stage 3 and locked since step 2. What is missing is`
            + ` somebody to call it. So the piece is small: a thread that sleeps,`
            + ` calls ${k('sweep')}, and sleeps again, and a way to stop it.`)
          + diffBench({
            broken: { stage: S, file: STEP(4), from: 245, to: 278,
              label: 'step 4: sweep, and nobody to call it', word: 'step 4' },
            fixed: { stage: S, file: STEP(5), from: 247, to: 305,
              label: 'step 5: a thread that calls it', word: 'step 5' } })
          + ul([
            `The thread calls the SAME public ${k('sweep')} a caller could, on`
              + ` THIS cache. It has no map of its own and no second way in. A`
              + ` sweeper built beside the product, over its own copy, is the`
              + ` defect this prep exists to avoid.`,
            `${k('setDaemon(true)')}: a ${t('daemon thread')} does not keep the`
              + ` program alive. Without it, a program that forgets to call`
              + ` ${k('close')} never exits.`,
            `${k('close')} interrupts the thread. An interrupt during`
              + ` ${k('sleep')} arrives as an ${k('InterruptedException')}; the`
              + ` loop ends, and the flag is set again for anyone above who`
              + ` wants to know.`,
            `The field that holds the thread is ${t('volatile')}. It is written by`
              + ` the thread that starts the sweeper and read by whichever thread`
              + ` calls ${k('close')}, with no lock around either. The keyword`
              + ` is the small tool for exactly that: one field, written by one`
              + ` thread, to be seen by another.`,
            `${k('maxWork')} bounds one sweep, so the lock is never held for a`
              + ` whole pass over a large cache.`,
          ])
          + p(`${k('CacheBuilder')} gains the option that turns it on,`
            + ` ${k('sweepEvery(millis)')}, with the neutral default every option`
            + ` has: zero, no thread. The constructor starts the sweeper only if`
            + ` it was asked for, which is why every earlier entry file prints`
            + ` what it printed before.`)
          + stepRun(5, { to: 3 })
          + p(`${N('0', 's5.txt')} left, with no call from outside, and no thread`
            + ` of that name after ${k('close')}.`) },
        { part: 'sweepwriter', title: 'Forced: the sweep and a writer on one key',
          html:
          p(`A second thread inside the cache is a second chance to get the`
            + ` first lesson wrong. The plausible mistake: "the sweeper is my`
            + ` own thread, not a caller, so ${k('sweep')} needs no lock".`)
          + diffBench({
            broken: { stage: S, file: 'lab/u04/wrong/sweep/Cache.java',
              from: 247, to: 254, label: 'wrong: sweep takes no lock',
              word: 'wrong' },
            fixed: { stage: S, file: 'services/Cache.java', from: 247, to: 258,
              label: 'the stage', word: 'the stage' } })
          + predict({ id: 'p-sweep',
            q: `Every entry lives five ticks. ${k('k')} was put at tick zero. At`
              + ` tick three a writer calls ${k('put(k, 2)')} and is stopped`
              + ` after setting the value, before the deadline is renewed. The`
              + ` clock moves to tick six. The unlocked sweep runs. What does it`
              + ` find, and what happens to the writer?`,
            keys: 'remove|clear|expired|throw|exception|null',
            a: `It finds ${k('k')} with a deadline of tick five, in the past,`
              + ` and removes it: out of the map, out of the rule's list. The`
              + ` writer wakes up holding a node that is no longer in the list,`
              + ` asks the rule to move it, and the ${k('put')} throws.` })
          + run({ stage: S, file: R('wrong-sweep.txt'),
            by: 'lab/u04/wrong/sweep/Run.java' })
          + p(`The first schedule: the writer's ${k('put')} threw and`
            + ` ${k('get(k)')} is ${k('null')}. A value written at tick three,`
            + ` with five ticks to live, is gone at tick six. The second`
            + ` schedule, the other way round, happens to survive: its last line is ${k('get(k) = 2')}. That is worth`
            + ` noticing: an unlocked method`
            + ` does not fail on every schedule, which is why it gets through`
            + ` testing. Now the stage's ${k('sweep')}, same two schedules:`)
          + predict({ id: 'p-s5b',
            q: `The first schedule again, with ${k('sweep')} under the lock. The`
              + ` writer is stopped; the clock moves past the old deadline; the`
              + ` sweep is called. How many entries does the sweep clear in the`
              + ` end?`,
            keys: '0|zero|none|nothing|no',
            a: `None. It waits for the writer, and by the time it looks the`
              + ` deadline has been renewed.` })
          + stepRun(5, { from: 4, to: 19 })
          + steps([
            `W is stopped at tick three, holding the lock. The value is two; the`
              + ` deadline still says tick five.`,
            `Tick six. S calls ${k('sweep')} and waits at ${k('lock.lock()')}.`,
            `W is released: it renews the deadline to tick eleven and unlocks.`,
            `S gets the lock. The heap hands it the pair for tick five. It looks`
              + ` at the node: the deadline is eleven now. Not expired. It puts`
              + ` the pair back and clears nothing.`,
            `${k('get(k)')} answers two, and the sheet holds.`,
          ])
          + p(`Either order now gives the same end: ${k('k')} is held with the`
            + ` writer's value. With one lock there are only two things that can`
            + ` happen, the writer wholly first or the sweep wholly first, and`
            + ` both are right. That is what a lock buys: it turns an enormous`
            + ` number of interleavings into a short list of orders, short`
            + ` enough to check every one.`)
          + check({
            q: `The sweeper is a thread and a timer. Is anything a caller`
              + ` handed in ever run by it?`,
            a: `The clock, the expiry policy and the eviction rule are, and`
              + ` under the lock. They are the three things this design allows`
              + ` there: they must be quick and must never call the cache. From`
              + ` the next stage on a listener is told about each expiry, and`
              + ` that is the caller's code proper, so it is queued under the`
              + ` lock and delivered after it.` })
          + say(`Expired entries nobody reads are cleared by a daemon thread`
            + ` that calls the same locked sweep a caller could, a bounded`
            + ` number at a time. I can show a writer and the sweep meeting on`
            + ` one key in both orders, and the value surviving both.`,
          { from: 'measured', stage: S, run: R('s5.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 5
    {
      id: 'reads', kind: 'mechanism', covers: ['K04', 'V1.04', 'V4.03', 'F04'],
      short: 'Does a read need the lock?',
      nofig: 'the answer is a table of counts per rule taken from one run, and the'
        + ' wrong lock is shown as a diff beside the stage',
      question: 'Why not a read-write lock, so that readers do not wait for each other?',
      parts: [
        p(`The first objection to one lock is always the same: "most calls are`
          + ` reads, reads change nothing, let them in together". Java has a lock`
          + ` built for it. A ${t('read-write lock')} has two sides: any number`
          + ` of threads may hold the read side at once, and the write side is`
          + ` held alone. It is the right tool when reads change nothing. So the`
          + ` question is a factual one: what does a ${k('get')} of this cache`
          + ` write?`),
        predict({ id: 'p-reads-a',
          q: `Least recently used, eight keys held. A thousand reads of held`
            + ` keys. Roughly how many of them rewrite links in the rule's list?`,
          keys: 'most|all|almost|nearly|every|871|900|800',
          a: `Nearly all. Every read moves its node to the hot end, except a`
            + ` read of the node that is already there.` }),
        predict({ id: 'p-reads-b',
          q: `The same thousand reads under CLOCK. How many rewrite links?`,
          keys: '0|zero|none|no',
          a: `None. A CLOCK read sets one bit on the node and moves nothing.` }),
        run({ stage: S, file: R('reads.txt'), by: 'lab/u04/drivers/Reads.java',
          to: 7 }),
        table(['rule', 'what one read writes', 'so, on a read'], [
          ['LRU', `the node's links and its neighbours': it moves to the hot end.`
            + ` ${N('871', 'reads.txt')} of a thousand reads moved a node; the`
            + ` rest read the node already at the hot end`,
          'two reads at once tear the list'],
          ['LFU', `a count, and the links: the node changes list.`
            + ` ${N('1000', 'reads.txt')} of a thousand`, 'the same'],
          ['FIFO', 'nothing in the rule', 'the rule would allow shared reads'],
          ['CLOCK', 'one bit on the node, and no link', 'the rule would nearly'
            + ' allow them: the worst two racing reads can do is set the same'
            + ' bit twice'],
        ]),
        p(`That is the rule. The cache around it writes too. The last block of`
          + ` the run is CLOCK, the gentlest rule, with entries that have`
          + ` expired: ${N('8', 'reads.txt')} gets took ${N('8', 'reads.txt')}`
          + ` entries out of the map. A ${k('get')} of an expired key removes`
          + ` it. And with expiry after access, every hit rewrites a deadline.`
          + ` In this cache there is no rule under which a read is only a`
          + ` read.`),
        { part: 'rw', title: 'Forced: a read lock on an LRU read',
          html:
          diffBench({
            broken: { stage: S, file: 'lab/u04/wrong/rw/Cache.java', from: 61,
              to: 78, label: 'wrong: get under the shared read lock',
              word: 'wrong' },
            fixed: { stage: S, file: 'services/Cache.java', from: 61, to: 77,
              label: 'the stage: one exclusive lock', word: 'the stage' } })
          + predict({ id: 'p-rw',
            q: `Least recently used, holding three keys. One thread is stopped`
              + ` inside the rule in the middle of ${k('get(a)')}. A second thread`
              + ` calls ${k('get(b)')}. With ${k('get')} under the read lock, does`
              + ` the second thread wait?`,
            keys: 'no|not|through|runs|does not|both',
            a: `No. The read lock is shared, so the second ${k('get')} goes in`
              + ` and reaches the same list while the first is still inside it.` })
          + run({ stage: S, file: R('wrong-rw.txt'),
            by: 'lab/u04/wrong/rw/Run.java' })
          + p(`The same two reads on the stage's cache, taken from the end of`
            + ` the earlier run:`)
          + run({ stage: S, file: R('reads.txt'), by: 'lab/u04/drivers/Reads.java',
            from: 8 })
          + p(`Under the read lock, ${N('2', 'wrong-rw.txt')} threads were`
            + ` inside the rule's list at one moment, each about to rewrite its`
            + ` links. Under the stage's lock the second waits and the most`
            + ` inside is ${N('1', 'reads.txt')}. The read lock did its job: it`
            + ` let two readers in. The mistake was calling them readers.`)
          + p(`What the run does not show: the list actually torn. It shows two`
            + ` threads in the same list at once, stopped before either writes;`
            + ` forcing the eight link writes to interleave badly would need a`
            + ` hook inside the list, and the product is not changed for a`
            + ` test. The torn list itself is in`
            + ` ${c3('u25', 'broken', 'the unlocked list under a race')}.`)
          + p(`Where a read-write lock is the right answer: a plain map with no`
            + ` order and no expiry, where a read truly writes nothing. And`
            + ` where reads matter enough to deserve no lock at all, the answer`
            + ` real libraries use is different again: the read records itself`
            + ` in a small buffer and a writer replays the buffer into the list`
            + ` later. That is ${c3('u38', 'beyond', 'reads that take no lock')},`
            + ` spoken here and not built.`)
          + check({
            q: `An interviewer says: "use FIFO, then, and take a read lock on`
              + ` get". Is that sound in this cache?`,
            a: `Not as it stands. FIFO's rule ignores a read, but ${k('find')}`
              + ` removes an expired entry from the map and the rule, under what`
              + ` would be a read lock. To make it sound the read path must stop`
              + ` writing: treat an expired entry as absent and leave removing`
              + ` it to the sweep. That is a real design, and it is a different`
              + ` ${k('get')}.` })
          + say(`I use one exclusive lock, not a read-write lock, because under`
            + ` LRU a read is a write: it moves the node. I measured it: almost`
            + ` nine reads in ten rewrote links, and with a read lock two`
            + ` threads were inside the list at once.`,
          { from: 'measured', stage: S, run: R('reads.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 6
    {
      id: 'scale', kind: 'mechanism', covers: ['V4.04', 'S3', 'K04'],
      short: 'What one lock costs, and striping',
      question: 'What breaks first at scale, and what does the usual fix cost?',
      parts: [
        p(`"What breaks first as load grows?" is asked of every design. For`
          + ` this one the answer is the lock, and it can be counted without a`
          + ` stopwatch: stop one thread inside the cache and count how many of`
          + ` the others are waiting.`),
        predict({ id: 'p-scale-a',
          q: `One thread is stopped inside ${k('get')}. Seven more threads call`
            + ` ${k('get')}, each for a different key. How many of the seven`
            + ` wait?`,
          keys: '7|seven|all',
          a: `All seven. The lock does not know or care which key a thread`
            + ` wants.` }),
        run({ stage: S, file: R('branch.txt'), by: 'lab/u04/branch/Run.java',
          to: 3 }),
        p(`${N('7 of 7', 'branch.txt')}. Each of them wanted a different key.`
          + ` None of them needed anything the first thread was touching, and`
          + ` all of them waited. With one lock, the work the cache does is`
          + ` strictly one thread's worth however many threads call it. That is`
          + ` the cost, said plainly, and for most caches it is an acceptable`
          + ` one: the body of ${k('get')} is a map lookup and a few link`
          + ` writes, and the lock is held for exactly that long.`),
        { part: 'stripes', title: 'A branch: N locks over N caches',
          html:
          p(`The usual answer is ${t('lock striping', 'striping')}: several`
            + ` locks, each guarding its own part of the keys, called a`
            + ` ${t('stripe')}, so that threads on different parts do not meet. The smallest honest version is one`
            + ` class over N whole caches. It is a branch: it lives in this`
            + ` stage's lab, it is run once, and no later stage carries it.`)
          + figStripes
          + fileBench({ stage: S, file: 'lab/u04/branch/StripedCache.java', notes: [
            { lines: '19-26', text: `The capacity is divided. It has to be: a`
              + ` stripe decides alone whether it is full, under its own lock,`
              + ` and cannot see the others.` },
            { lines: '33-35', text: `A key always maps to the same stripe. The`
              + ` hash is deliberately not spread here, so the run below can`
              + ` put keys in the stripe it wants.` },
            { lines: '37-43', text: `One stripe, one lock. Two keys in`
              + ` different stripes never wait for each other.` },
            { lines: '45-50', text: `No single moment at which this number was`
              + ` true: each stripe is asked in turn, and the earlier ones can`
              + ` change while the later ones are read.` },
            { lines: '52-57', text: `There is no one order any more. This is N`
              + ` orders laid end to end.` },
          ] })
          + predict({ id: 'p-stripes',
            q: `Four stripes, capacity thirty-two in all. Nine keys are put,`
              + ` and all nine happen to land in the same stripe. How many are`
              + ` held?`,
            keys: '8|eight',
            a: `Eight. That stripe's share is eight, so the ninth put evicts,`
              + ` with twenty-four places free elsewhere.` })
          + predict({ id: 'p-stripes-b',
            q: `One thread is stopped inside stripe zero. Seven more read keys`
              + ` one to seven; key k is in stripe k modulo four. How many of the`
              + ` seven finish while the first is still inside?`,
            keys: '6|six',
            a: `Six. Only key four shares stripe zero, and only its thread`
              + ` waits.` })
          + run({ stage: S, file: R('branch.txt'), by: 'lab/u04/branch/Run.java',
            from: 4 })
          + p(`The gain: ${N('6 of 7', 'branch.txt')} threads finished while one`
            + ` was stopped inside; only the one whose key shared its stripe`
            + ` waited. The price is everything the cache used to hold once:`)
          + table(['what was one', 'what it is under N stripes',
            'seen in the run'], [
            ['the capacity', 'N shares; a stripe evicts when ITS share is full',
              `evicted with ${N('24', 'branch.txt')} places free`],
            ['the order', 'N orders; "least recently used" means "in this'
              + ' stripe"', 'the oldest key of all stayed, a newer one left'],
            [`${k('size()')}`, 'a sum over N locks, taken one after another',
              'not run; read it in the file above'],
            ['the expiry heap, the sweeper', 'N heaps; one sweeper visiting N'
              + ' caches, or N sweepers', 'not run'],
            ['a rule change', 'N calls, and for a while the stripes disagree',
              'not run'],
          ])
          + check({
            q: `${k('size()')} of the striped cache adds up four numbers. Why`
              + ` might the total be a number of entries the cache never held?`,
            a: `Each stripe is asked under its own lock, one after another.`
              + ` While the third is being asked, the first can gain or lose an`
              + ` entry. The total mixes four different moments. To get one`
              + ` moment you would hold all four locks at once, which is one`
              + ` lock again for the length of the call.` })
          + p(`Later stages add more things held once: a limit in bytes, an entry`
            + ` that depends on another entry, a transaction over several keys.`
            + ` Each would have to be split or shared across stripes, and a`
            + ` shared thing needs a lock of its own, which is the one lock`
            + ` back again. That is why this prep keeps one lock and says so,`
            + ` and treats striping as an answer to a measurement, not a`
            + ` default. Striping built properly, with its hash and its`
            + ` numbers: ${c3('u27', 'striped', 'what one lock costs, and'
              + ' splitting it')}.`)
          + p(`Two more things an interviewer may raise here, neither built. A`
            + ` thread that waits a long time while others keep getting the`
            + ` lock is ${t('starvation')}; a ${k('ReentrantLock')} constructed`
            + ` with ${k('true')} hands the lock to the longest waiter, at some`
            + ` cost in speed (recalled, not run here). And more than one`
            + ` machine is a different problem with a different unit.`)
          + say(`What breaks first is the single lock: I can stop one thread`
            + ` inside and count seven of seven others waiting. Striping lets`
            + ` six of those seven through, and costs me the global capacity`
            + ` and the global order, so I would add it only when a measurement`
            + ` asks for it.`,
          { from: 'measured', stage: S, run: R('branch.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 7
    {
      id: 'result', kind: 'result', covers: ['K04', 'V4.01', 'V4.02', 'V3.04'],
      short: 'The stage\'s files',
      nofig: 'the section is the finished files themselves, each shown whole with'
        + ' its notes; the drawings of what they hold are in the steps above',
      question: 'What do you hand over?',
      parts: [
        p(`Step 5's cache is the product: its last run compares the two files`
          + ` and finds them the same but for the package line. No product file`
          + ` is new except the entry file. Two role files are changed,`
          + ` ${k('Main')} gains one requirement, and seventeen files are not`
          + ` touched: no model, no rule and no expiry policy knows that`
          + ` threads exist.`),
        defend({
          lead: ` Six things have been decided. Say each one aloud, with its`
            + ` reason, before reading the files.`,
          items: [
            `Why the lock is inside the cache and private, and not a wrapper`
              + ` around it.`,
            `Why ${k('unlock')} is in a ${k('finally')}.`,
            `Why ${k('putIfAbsent')} cannot be written by the caller.`,
            `Why ${k('compute')} runs the function outside the lock, and what`
              + ` that costs.`,
            `Why the sweeper calls the public ${k('sweep')}.`,
            `Why a read takes the same exclusive lock as a write.`,
          ],
        }),
        p(`Say the cost of each method before you write it. With n entries`
          + ` held:`),
        table(['method', 'cost', 'under the lock for'], [
          [k('get'), k('O(1)'), 'a map lookup, the rule\'s move, one deadline'],
          [k('put') + ', ' + k('putIfAbsent') + ', ' + k('replace'),
            k('O(1)') + '; ' + k('O(log n)') + ' when a deadline is pushed on the heap',
            'one write, after at most sixteen expired entries are cleared'],
          [k('compute'), 'as a put, for each attempt',
            'two short holds; never the function'],
          [k('sweep(k)'), 'O(k log n)', 'at most k removals'],
          [k('size'), k('O(1)'), 'one read'],
          [k('keys') + ', ' + k('audit') + ', ' + k('setPolicy'), 'O(n)',
            'the whole pass: these are the three that hold the lock longest'],
        ]),
        fileBench({ stage: S, file: 'services/CacheBuilder.java', notes: [
          { lines: '24-24', text: `Step 5. Zero means no sweeper: the neutral`
            + ` default.` },
          { lines: '73-77', text: `Step 5: the option that turns the sweeper`
            + ` on.` },
        ] }),
        flow(`${k('CacheBuilder')} only carries the number. The cache decides what to do`
          + ` with it, in the last line of its constructor.`),
        fileBench({ stage: S, file: 'services/Cache.java', notes: [
          { lines: '36-37', text: `Step 2: the one lock. Step 5: the sweeper's`
            + ` thread, ${k('volatile')} because ${k('close')} reads it from`
            + ` another thread with no lock.` },
          { lines: '56-56', text: `Step 5. Only if a sweep period was set.` },
          { lines: '61-77', text: `Step 2. Lock before the ${k('try')}, unlock`
            + ` in the ${k('finally')}; the lines between are stage 3's, only`
            + ` indented. The miss returns after the lock is released.` },
          { lines: '79-98', text: `Step 2 again. ${k('keys')} copies under the`
            + ` lock and hands back the copy, so the caller never walks the`
            + ` live list.` },
          { lines: '104-110', text: `No lock: every caller of ${k('find')}`
            + ` holds it. This is the read that writes: an expired entry leaves`
            + ` here.` },
          { lines: '122-133', text: `Step 3. Refuse a null, build the node,`
            + ` and only then lock.` },
          { lines: '139-153', text: `Step 3. The check and the act in one`
            + ` hold. ${k('find')}, not ${k('get')}: finding it there is not a`
            + ` use.` },
          { lines: '156-169', text: `Step 3. The mirror image.` },
          { lines: '177-203', text: `Step 4. First hold: read. No lock: the`
            + ` caller's function. Second hold: store only if the value is`
            + ` still the one that was read; otherwise ${k('continue')}, and`
            + ` the ${k('finally')} still unlocks.` },
          { lines: '209-213', text: `Step 3. Outside the lock on purpose. In`
            + ` later stages the caller's own code fills in more of the node`
            + ` here.` },
          { lines: '218-245', text: `Step 3. Stage 3's ${k('put')} body, moved`
            + ` here unchanged but for ${k('node = fresh')}. Called only under`
            + ` the lock.` },
          { lines: '251-258', text: `Step 2. The lock the sweeper relies on.` },
          { lines: '260-280', text: `No lock of its own: called by`
            + ` ${k('sweep')} and by ${k('write')}, both of which hold it.` },
          { lines: '286-300', text: `Step 5. Sleep, sweep, again. A daemon, so`
            + ` it cannot keep the program alive.` },
          { lines: '302-305', text: `Step 5. Read the field once, then`
            + ` interrupt.` },
          { lines: '313-323', text: `Step 2. A rule change is one hold: no`
            + ` thread ever sees half of the entries under each rule.` },
          { lines: '329-347', text: `Step 2. The sheet's copy is taken in one`
            + ` hold, so it is one moment and not a blur of several.` },
        ] }),
        flow(`The concern's own entry file comes next. Every line it prints is`
          + ` a yes, a no or a count that does not depend on timing.`),
        fileBench({ stage: S, file: 'ThreadsMain.java', notes: [
          { lines: '17-28', text: `Eight threads, nothing forced, then the map`
            + ` and the order compared.` },
          { lines: '30-36', text: `One key, eight ${k('putIfAbsent')} calls,`
            + ` one winner.` },
          { lines: '38-47', text: `The counter that lost an update in step 4,`
            + ` through ${k('compute')}.` },
          { lines: '54-65', text: `The sweeper on the real clock. The loop`
            + ` waits for the count to reach zero and gives up after five`
            + ` seconds, so the line it prints is a yes or a no, not a time.` },
          { lines: '76-93', text: `Every thread waits on one latch, so they`
            + ` start together.` },
        ] }),
        flow(`Run, it prints five answers and no timing.`),
        run({ stage: S, file: R('threads.txt'), by: 'ThreadsMain.java' }),
        flow(`${k('Main')} gains one requirement and nothing else. The core demo`
          + ` under it is the one from unit one.`),
        fileBench({ stage: S, file: 'Main.java', notes: [
          { lines: '18-19', text: `Requirement eight. No class is added to the`
            + ` ledger: the stage adds no product class.` },
        ] }),
        flow(`And it prints what it printed in stage 1, line for line.`),
        run({ stage: S, file: R('main.txt'), by: 'Main.java' }),
        pointedAt(S, [
          ...['ExpiryMain.java', 'RulesMain.java'].map(file => ({ file,
            why: 'an earlier entry file; it prints here what it printed in stage 3' })),
          ...['Audit', 'Clock', 'ExpiryHeap', 'ManualClock', 'Node', 'NodeList']
            .map(name => ({ file: `models/${name}.java`,
              why: 'unchanged: the lock is in the cache, not in what it guards' })),
          ...['ClockPolicy', 'EvictionPolicy', 'ExpireAfterAccess', 'ExpireAfterWrite',
            'ExpiryPolicy', 'FifoPolicy', 'LfuPolicy', 'LruPolicy', 'Policies']
            .map(name => ({ file: `strategies/${name}.java`,
              why: 'unchanged: it runs under the cache\'s lock and has none of its own' })),
        ]),
      ],
    },

    // ------------------------------------------------------------------ 8
    {
      id: 'sheet', kind: 'result', covers: ['K04'],
      short: 'The sheet, with threads',
      nofig: 'the oracle\'s file is shown whole with notes on its new lines, and its'
        + ' recording under it',
      question: 'What must be true of a cache that many threads have just used?',
      parts: [
        p(`The invariant sheet gains two rules in this stage. Neither is a new`
          + ` line in ${k('Invariants.java')}, which is unchanged; both are`
          + ` about WHEN the sheet is read and what is counted beside it.`),
        table(['rule', 'what it says', 'who checks it'], [
          [k('I5'), 'the whole sheet holds at every quiet point: a moment when'
            + ' every thread has finished and none is inside',
          `${k('RandomOps.threads')}, after each of four rounds of six`
            + ` threads`],
          [k('I6'), 'no lost update: six threads put three thousand different'
            + ' keys into a cache big enough for all, and every key is there'
            + ' with its value', `${k('RandomOps.threads')}, at the end`],
        ]),
        p(`Why "quiet point" and not "always"? Between two lines of ${k('put')}`
          + ` the map and the rule DO disagree, for a moment: that is what`
          + ` being in the middle of a write means. The lock's promise is that`
          + ` no other thread can look during that moment. So the sheet is a`
          + ` promise about what any thread can observe, and ${k('audit')}`
          + ` takes the lock to observe it.`),
        fileBench({ stage: S, file: 'lab/oracle/RandomOps.java', notes: [
          { lines: '37-37', text: `New: the thread run, once per seed.` },
          { lines: '153-167', text: `New: the single-threaded run now also`
            + ` calls the three compound operations and checks each against`
            + ` the model.` },
          { lines: '180-209', text: `${k('I5')}: six threads, every operation the`
            + ` cache has, the clock moving under them; then all have joined,`
            + ` and the sheet is read.` },
          { lines: '211-229', text: `${k('I6')}: every key and its value.` },
          { lines: '235-250', text: `A thread that throws is a failure, even if`
            + ` the sheet is clean afterwards. That is schedule two of step 1,`
            + ` remembered.` },
        ] }),
        p(`Its recording is one line, and the line is the verdict.`),
        run({ stage: S, file: R('oracle.txt'), by: 'lab/oracle/RandomOps.java' }),
        p(`${N('266364', 'oracle.txt')} operations, ${N('54030', 'oracle.txt')}`
          + ` checks. What it does not prove: the thread run forces no`
          + ` schedule. It runs six threads and looks afterwards, so a defect`
          + ` that needs one exact interleaving can pass it. The forced`
          + ` schedules of the five steps are the other half; neither replaces`
          + ` the other.`),
      ],
    },

    // ------------------------------------------------------------------ 9
    {
      id: 'names', kind: 'result', covers: ['K04'],
      short: 'Patterns and principles',
      nofig: 'a table of names against code already drawn above',
      question: 'Which patterns and principles does this stage use?',
      parts: [
        p(`Each name below has code behind it in this stage, shown above.`),
        table(['name', 'where in the code', 'the line to say', 'what it bought here',
          'where it would be wrong'], [
          ['Monitor (a thread-safe object)',
            `${k('Cache.lock')}; the three lines around every public body`,
            `"The cache is a monitor: all of its state is behind one private`
              + ` lock and every public method takes it."`,
            `the second thread waited in both forced schedules;`
              + ` ${N('0', 's2.txt')} threads threw`,
            `a structure that must scale with cores: one lock is one thread's`
              + ` worth of work`],
          ['Encapsulation',
            `the lock and the node are private; ${k('keys')} and ${k('audit')}`
              + ` hand back copies`,
            `"There is no way to get an unlocked cache, and nothing a caller`
              + ` holds points into it."`,
            `seventeen product files did not change: thread safety is one`
              + ` class's business`,
            `when the caller must hold the lock across several calls of its own`
              + ` choosing; then it needs a transaction, which is a later unit`],
          ['Check-then-act made atomic (compound operations)',
            `${k('putIfAbsent')}, ${k('replace')}`,
            `"A check and an act that must not be separated are one method of`
              + ` the cache, not two calls by the caller."`,
            `${N('2', 'need-s3.txt')} winners became ${N('1', 's3.txt')}`,
            `adding one for every combination a caller might want; past a`
              + ` handful, offer ${k('compute')}`],
          ['Optimistic retry (compare, then set)',
            `the loop in ${k('compute')}`,
            `"I read, run the function with no lock, and store only if nothing`
              + ` changed; otherwise I go again."`,
            `no deadlock where the other version had`
              + ` ${N('2', 'wrong-underlock.txt')} threads stuck;`
              + ` ${N('16000', 's4.txt')} increments kept`,
            `a key many threads write, with a slow function: it can go round`
              + ` many times. And`
              + ` any function with a side effect`],
          ['Single responsibility, and one write path',
            `${k('write(fresh)')}, called by four public methods`,
            `"Every way of storing goes through one private method, so a later`
              + ` concern is added in one place."`,
            `one line of stage 3's body was rewritten to make it`,
            `splitting it further by caller; the four differ only in the check`
              + ` before it`],
          ['Builder (grown)',
            `${k('CacheBuilder.sweepEvery')}`,
            `"A new option is one field with a neutral default and one method."`,
            `the two constructors of unit one and unit two still compile and`
              + ` print the same`,
            `an object with two or three options: a constructor is plainer`],
        ]),
        p(`Three names an interviewer may offer that this code does NOT have.`
          + ` A Decorator, a ${k('SynchronizedCache')} wrapped around a plain`
          + ` one: it cannot make ${k('putIfAbsent')} one step without holding`
          + ` its lock across two calls, and it cannot keep the caller's`
          + ` function outside the lock, so it is refused here, not forgotten.`
          + ` A Singleton: nothing makes this cache the only one, and the run`
          + ` with two caches needed two. A read-write lock: shown wrong for`
          + ` this cache in the section on reads.`),
      ],
    },

    // ------------------------------------------------------------------ 10
    {
      id: 'rebuild', kind: 'practice', covers: ['K04', 'V4.01', 'V4.02'],
      short: 'Rebuild it, then absorb a method',
      nofig: 'two drills: the reader produces the code, so nothing is drawn for them',
      question: 'Can you make your own stage 3 thread-safe, and add a method under the lock?',
      parts: [
        ladder([
          { name: 'Read', text: ' the five steps above, each with its run.' },
          { name: 'Fill in', text: ' the eight lines that make the compound'
            + ' operations atomic.' },
          { name: 'Cold', text: ' the lock, the three operations and the sweeper'
            + ' from stage 3; then one new method in ten minutes.' },
        ]),
        p(`First the lines that carry the unit. Eight are blank: what`
          + ` ${k('putIfAbsent')} and ${k('replace')} do inside the lock, and`
          + ` the three lines of ${k('compute')} that decide whether it is`
          + ` right.`),
        completion({ stage: S, file: 'services/Cache.java', from: 139, to: 203,
          blank: [146, 147, 148, 164, 165, 188, 196, 197],
          hint: 'Find, decide, write. In compute: call the function with no lock;'
            + ' store only if the value is the one you read.' }),
        p(`Then the rebuild. A follow-up reaches this stage; a round does not`
          + ` open here. So it starts from the stage before: copy`
          + ` ${k('prep/code/stages/stage-03-expiry')} to ${k('prep/drills/u04')}`
          + ` and change that. The order to type it in is the order of the`
          + ` steps:`),
        steps([
          `The lock field. Lock, try, finally around ${k('get')}; say why the`
            + ` unlock is in the finally. Then every other public body.`,
          `${k('newNode')} and ${k('write(fresh)')}: move the body, change one`
            + ` line. ${k('put')} becomes a caller.`,
          `${k('putIfAbsent')}, then ${k('replace')}.`,
          `${k('compute')}: say "the function is not mine, so not under my`
            + ` lock" before typing the loop.`,
          `${k('startSweeper')}, ${k('close')}, ${k('sweepEvery')} in`
            + ` ${k('CacheBuilder')}, and the one line in the constructor.`,
        ]),
        cold({
          minutes: 20, stage: S, grader: 'lab/u04/drill/grade.sh',
          prompt: `Starting from a copy of stage 3 in ${k('prep/drills/u04')},`
            + ` make the cache safe for many threads and add the three atomic`
            + ` operations and the sweeper.`,
          print: [
            'You have a working cache with an eviction rule and expiry:'
              + ' services/Cache, services/CacheBuilder, models/, strategies/.',
            'Make it safe to use from many threads. No wrapper class.',
            'V putIfAbsent(key, value): stores only if the key has no live'
              + ' value; answers null if it stored, else the value there.',
            'boolean replace(key, value): stores only if the key has a live'
              + ' value.',
            'V compute(key, function): the new value is function(key, old'
              + ' value or null). The function must not run while the cache is'
              + ' locked. No update may be lost.',
            'CacheBuilder.sweepEvery(millis): a background thread clears'
              + ' expired entries nobody reads. close() stops it.',
            'Everything stage three did, it still does.',
          ],
        }),
        p(`Run the grader from this stage's folder,`
          + ` ${k('prep/code/stages/stage-04-threads')}. On the stage's own`
          + ` files it says:`),
        run({ stage: S, file: R('grade-reference.txt'),
          by: 'lab/u04/drill/grade.sh' }),
        p(`What it cannot see: whether your lock is private, whether your`
          + ` unlock is in a finally (it would need a call that throws inside`
          + ` the lock, and a null is refused before the lock), and whether a`
          + ` rare schedule breaks you. It runs threads and looks; it forces`
          + ` only the one schedule of its seventh check. Read your own`
          + ` ${k('get')} for the first two.`),
        { part: 'absorb', title: 'Ten minutes: a random key, in constant time',
          html:
          p(`The round's version of this unit is one more sentence from the`
            + ` interviewer once the lock is in: "now add ${k('getRandom()')}:`
            + ` any key the cache holds, each as likely as another, in ${k('O(1)')}".`
            + ` The map cannot do it; a ${k('HashMap')} has no "the i-th key".`
            + ` The question is what you keep beside the map, where each of the`
            + ` exits has to tell it, and that all of it happens under the lock`
            + ` you already have.`)
          + say(`A random key in constant time, beside get and put, is a follow-up`
            + ` the research records as asked; here it also has to hold under the`
            + ` lock.`,
          { from: 'sourced', source: 'research/DELTA.md' })
          + cold({
            minutes: 10, stage: S, grader: 'lab/u04/drill/absorb.sh',
            prompt: `Add ${k('K getRandom()')} to the cache of this stage, in`
              + ` ${k('prep/drills/u04')}.`,
            print: [
              'K getRandom(): a key the cache holds at that moment; null when'
                + ' it holds none.',
              'Every held key can come up. A key that was evicted or has'
                + ' expired never does.',
              'O(1), not a walk over the keys.',
              'Safe from many threads, like everything else.',
              'Nothing the cache already does may change.',
            ],
          })
          + p(`Before you start, the grader says this about the stage as it`
            + ` stands:`)
          + run({ stage: S, file: R('absorb-before.txt'),
            by: 'lab/u04/drill/absorb.sh' })
          + p(`And this about a reference answer, which is in the stage's lab`
            + ` under ${k('lab/u04/drill/reference')}. Open it only after your`
            + ` own attempt.`)
          + run({ stage: S, file: R('absorb-reference.txt'),
            by: 'lab/u04/drill/absorb.sh' })
          + check({
            q: `AFTER your attempt: how many places in ${k('Cache')} did you`
              + ` have to tell your new structure that an entry had left? And`
              + ` what does that number say about the design?`,
            a: `Three: the expired entry in ${k('find')}, the victim in`
              + ` ${k('write')}, the swept entry in ${k('expireDue')}. Each is`
              + ` a hand-written removal, and you had to find all three. Miss`
              + ` one and the grader's check on evicted or on expired keys`
              + ` fails. Three copies of "an entry leaves" is the smell the`
              + ` next unit removes: one private method through which every`
              + ` exit goes.` }) },
      ],
    },
  ],
};
