'use strict';
// Unit 8: a store behind the cache, in seven steps, on the cache of unit seven.
// Nothing is shown finished first: the store, the queue, the flush lock, the write
// policy, the dirty mark, invalidate and the refusal each arrive at the step whose
// run needed them. The stage's files come last, as the result.

const {
  c3, t, k, n, g, p, ul, steps, table, fileBench, flow, pointedAt, diffBench, run, stepper,
  predict, check, say, defend, figure, completion, cold, ladder,
} = require('../dsl');

const S = 'stage-08-store';
const R = name => 'lab/u08/runs/' + name;
const STEP = (no, file) => `lab/u08/steps/s${no}/${file || 'Cache.java'}`;
const stepRun = (no, opts) => run({ stage: S, file: R(`s${no}.txt`),
  by: STEP(no, 'Run.java'), ...(opts || {}) });
// one small diff between two steps of the cache (or of the builder)
const grow = (a, af, at, b, bf, bt, file) => diffBench({
  broken: { stage: S, file: STEP(a, file), from: af, to: at,
    word: a === 1 ? 'unit seven' : 'step ' + a,
    label: a === 1 ? 'unit seven' : 'step ' + a },
  fixed: { stage: S, file: STEP(b, file), from: bf, to: bt, word: 'step ' + b,
    label: 'step ' + b } });

const SVG_G = '<g font-family="IBM Plex Sans, sans-serif" font-size="13"'
  + ' fill="currentColor">';
const MONO = 'font-family="IBM Plex Mono, monospace"';
const ARROW = id => `<defs><marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5"
 markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z"
 fill="currentColor"/></marker></defs>`;
const box = (x, y, w, h, extra) => `<rect x="${x}" y="${y}" width="${w}" height="${h}"
 rx="6" fill="none" stroke="currentColor" ${extra || ''}/>`;

// ---------------------------------------------------------------- the drawings

const figOrders = figure({
  svg: `<svg viewBox="0 0 720 230" role="img" aria-label="Two writers of one key on
 two lanes. Writer one changes the cache to k=1 under the lock, then is slow reaching
 the store. Writer two changes the cache to k=2 under the lock and reaches the store
 first. Writer one's store call lands last. The cache ends holding 2 and the store
 holding 1.">${SVG_G}
 <text x="20" y="24">time runs left to right</text>
 <text x="20" y="66">writer-1</text>
 ${box(100, 44, 130, 34)}<text x="110" y="66" ${MONO}>lock: k=1</text>
 <line x1="230" y1="61" x2="520" y2="61" stroke="currentColor" stroke-dasharray="4 4"/>
 <text x="300" y="54">inside the store, slow</text>
 ${box(520, 44, 150, 34)}<text x="530" y="66" ${MONO}>store: k=1</text>
 <text x="20" y="126">writer-2</text>
 ${box(250, 104, 130, 34)}<text x="260" y="126" ${MONO}>lock: k=2</text>
 ${box(390, 104, 120, 34)}<text x="400" y="126" ${MONO}>store: k=2</text>
 <text x="20" y="182">the cache saw 1 then 2 and holds 2.</text>
 <text x="20" y="204">the store saw 2 then 1 and holds 1.</text>
 <text x="330" y="182">Each order is decided in a different place, and nothing</text>
 <text x="330" y="204">ties the second place to the first.</text>
 </g></svg>`,
  caption: `The lock orders the two changes to the cache. The calls to the store are
made after it is released, each writer for itself, so they have an order of their
own.`,
});

const figQueue = figure({
  svg: `<svg viewBox="0 0 720 240" role="img" aria-label="Two locks. Under the
 cache's lock a write changes the map and appends itself to a queue in the same hold.
 Under a second lock, the flush lock, one flusher at a time takes writes from the
 front of the queue and calls the store. The store is never called under the cache's
 lock.">${ARROW('q')}${SVG_G}
 ${box(20, 30, 330, 150)}
 <text x="36" y="54" font-weight="600">the cache's lock</text>
 <text x="36" y="80">the map: k is now 2</text>
 <text x="36" y="108">the queue, appended in the same hold:</text>
 ${box(36, 122, 70, 34)}<text x="48" y="144" ${MONO}>k=1</text>
 ${box(112, 122, 70, 34)}<text x="124" y="144" ${MONO}>k=2</text>
 <text x="196" y="144">back</text>
 ${box(420, 30, 280, 150)}
 <text x="436" y="54" font-weight="600">the flush lock</text>
 <text x="436" y="80">one flusher at a time:</text>
 <text x="436" y="104">look at the front, call the store,</text>
 <text x="436" y="124">take it off, again</text>
 <text x="436" y="160" ${MONO}>store: k=1, then k=2</text>
 <line x1="350" y1="139" x2="414" y2="139" stroke="currentColor" marker-end="url(#q)"/>
 <text x="20" y="212">The order is fixed on the left, where the cache's own order is
 fixed. The right only keeps it.</text>
 </g></svg>`,
  caption: `Two locks, two jobs. The first is held for a few field writes. The second
is held across the slow call, and the first is never held with it.`,
});

const figDirty = figure({
  svg: `<svg viewBox="0 0 720 220" role="img" aria-label="The life of an entry with a
 store behind. A put makes it dirty with its write waiting in the queue. A flush makes
 it clean. If it leaves the cache while dirty, the exit raises a flag and the queue is
 emptied straight after the lock is released, before anyone can read the store for
 it.">${ARROW('d')}${SVG_G}
 ${box(30, 40, 180, 60)}
 <text x="46" y="64" font-weight="600">dirty</text>
 <text x="46" y="86">its write is in the queue</text>
 ${box(300, 40, 180, 60)}
 <text x="316" y="64" font-weight="600">clean</text>
 <text x="316" y="86">the store has this value</text>
 <line x1="210" y1="70" x2="294" y2="70" stroke="currentColor" marker-end="url(#d)"/>
 <text x="228" y="60">flush</text>
 <line x1="300" y1="92" x2="216" y2="92" stroke="currentColor" marker-end="url(#d)"/>
 <text x="238" y="110">put</text>
 ${box(30, 150, 300, 44, 'stroke-dasharray="5 4"')}
 <text x="46" y="177">leaves while dirty: the exit asks for a flush</text>
 <line x1="120" y1="100" x2="120" y2="144" stroke="currentColor" marker-end="url(#d)"/>
 ${box(520, 40, 180, 60, 'stroke-dasharray="5 4"')}
 <text x="536" y="64">read from the store</text>
 <text x="536" y="86">starts clean</text>
 <line x1="520" y1="70" x2="486" y2="70" stroke="currentColor" marker-end="url(#d)"/>
 <text x="360" y="177">whatever the cause: evicted, expired, removed, dropped</text>
 </g></svg>`,
  caption: `One bit on the node. It is set where the value is weighed, cleared by the
flusher, and read in the one way out.`,
});

module.exports = {
  repMinutes: 35,
  lede: `You hold the cache of unit seven: one lock, expiry, one way out, a byte budget,
and a loader that runs once per key. Everything it holds lives in memory and nowhere
else. An interviewer now says "there is a database behind this; keep them in step".
Seven small steps put a store behind the cache: read on a miss, written through or
written behind, dropped without deleting, and honest when the store says no. Every step
is a program that was run, every name arrives at the step that needed it, and the
stage's files come last.`,

  sections: [
    // ------------------------------------------------------------------ 1
    {
      id: 'only', kind: 'mechanism', covers: ['V8.01'],
      short: 'The cache is the only copy',
      nofig: 'one run of four lines; the drawings come with the steps that add the'
        + ' store',
      question: 'What happens to a value the cache of unit seven lets go of?',
      parts: [
        p(`A cache is a copy kept close. A copy of what? So far, of nothing: the`
          + ` caller hands a value in, and the cache is the only place it lives. The`
          + ` thing a cache is a copy OF is the ${t('system of record')}: the`
          + ` database, the file, the service that owns the truth. This unit calls`
          + ` it the ${t('store behind the cache', 'store')}.`),
        { part: 'step1', title: 'Step 1: the cache as it stands, with nothing behind it',
          html:
          p(`Start from the cache of unit seven and change nothing. Capacity two,`
            + ` three puts, then read the first key. Then start the process again`
            + ` and read the last.`)
          + predict({ id: 'p-s1',
            q: `Capacity ${g(2)}; put ${k('a')}, ${k('b')}, ${k('c')}. What does`
              + ` ${k('get a')} return, and why can the loader of unit seven not`
              + ` help?`,
            keys: 'null|nothing|gone|no loader',
            a: `${k('null')}. ${k('a')} was evicted, and no loader was given: there`
              + ` is nowhere to load it from. A loader reads a source. Nobody ever`
              + ` WROTE ${k('a')} to a source.` })
          + predict({ id: 'p-s1b',
            q: `The process starts again with an empty cache. What does`
              + ` ${k('get c')} return, the value written last?`,
            keys: 'null|nothing|gone',
            a: `${k('null')} as well. Being the newest does not help: memory is`
              + ` all there was.` })
          + predict({ id: 'p-s1c',
            q: `For an evicted value to be readable again it must exist`
              + ` somewhere else. Name the two operations the cache would need`
              + ` from that somewhere.`,
            keys: 'read|write|load|save',
            a: `Read a key, and write a key. Unit seven has the first half, as`
              + ` a loader. Nothing yet does the second.` })
          + stepRun(1)
          + p(`Three values written, ${n('2', S, R('s1.txt'))} readable, and none`
            + ` after a restart. Eviction is supposed to cost a slower read, not the`
            + ` value. For that the value has to be somewhere else too, and the`
            + ` cache has to put it there.`)
          + check({
            q: `The caller could write to the database itself, right after each`
              + ` ${k('put')}. Why is that not the answer?`,
            a: `It is an answer, and it has a name: ${t('cache-aside')}. It leaves every`
              + ` caller responsible for doing both, in the right order, every`
              + ` time, and step 2 shows what "the right order" costs when two`
              + ` callers do it at once. The earlier prep works through it:`
              + ` ${c3('u31', 'store', 'the store, cache-aside, and writing through')}.`
              + ` Here the cache takes the job, so that it is done in one place.` })
          + say(`With nothing behind it the cache is the only copy: of three values`
            + ` written, ${n('2', S, R('s1.txt'))} could be read back, and none`
            + ` after a restart.`,
          { from: 'measured', stage: S, run: R('s1.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 2
    {
      id: 'after', kind: 'mechanism', covers: ['V8.01', 'F13'],
      short: 'A store, and the first way to write to it',
      question: 'Where does the call to the store go, and what can two writers do to it?',
      parts: [
        { part: 'step2', title: 'Step 2: read it on a miss; tell it after unlocking',
          html:
          p(`What does the cache need from a store? Three things: read a key,`
            + ` write a key, delete a key. Each can be slow and each can fail, so`
            + ` each may throw. That is the whole interface, ${k('Store')}, and it`
            + ` goes in a new folder, ${k('repository/')}, because it is where`
            + ` things are kept. The lab's stand-in for a database is`
            + ` ${k('MapStore')}: a map that counts what it is asked.`)
          + p(`${k('CacheBuilder')} gets a field and a method. No store is the`
            + ` default, and then nothing below runs.`)
          + grow(1, 109, 111, 2, 111, 122, 'CacheBuilder.java')
          + flow(`Reading comes free. Unit seven built the loader: on a miss, one`
            + ` thread loads and the rest wait. A store that can ${k('read')} IS a`
            + ` loader. So if a store is given and no loader, the loader is the`
            + ` store's ${k('read')}:`)
          + grow(1, 72, 73, 2, 74, 77)
          + predict({ id: 'p-s2a',
            q: `Now the write. The store is slow and it is not the cache's code.`
              + ` Unit four decided where such code may run. So where does`
              + ` ${k('store.write')} go: inside the lock, or after it?`,
            keys: 'after|outside|unlock',
            a: `After. Under the lock, one slow database call would stop every`
              + ` reader and writer of every key. So: change the cache under the`
              + ` lock, release it, then call the store.` })
          + grow(1, 169, 181, 2, 173, 187)
          + flow(`${k('remove')} gets the same treatment, and the call itself is a`
            + ` small method that turns the store's checked exception into one`
            + ` the caller of ${k('put')} can receive:`)
          + grow(1, 574, 576, 2, 583, 604)
          + p(`Its cost: one call to the store per ${k('put')} and per`
            + ` ${k('remove')}, each outside the lock. A hit costs nothing new.`)
          + predict({ id: 'p-s2c',
            q: `${k('put')} and ${k('remove')} now tell the store. The cache`
              + ` has three more methods that write. After`
              + ` ${k('putIfAbsent p')}, does the store have ${k('p')}?`,
            keys: 'no|not',
            a: `No. ${k('putIfAbsent')}, ${k('replace')} and ${k('compute')}`
              + ` were not edited. A call added per method is a call somebody`
              + ` forgets.` })
          + stepRun(2, { to: 5 })
          + p(`One thread at a time it is right. ${k('a')} was evicted and read`
            + ` back; the remove reached the store. One line is already off:`
            + ` ${k('putIfAbsent')} changed the cache and told nobody, because`
            + ` only two of the five writers were given the call.`),
          },
        figOrders,
        { part: 'two', title: 'Two writers, two orders',
          html:
          p(`Now two threads put the same key. The lock puts their two changes`
            + ` to the cache in an order. What puts their two calls to the store`
            + ` in an order? The lab forces the bad case with a store that holds`
            + ` the first writer's call until the second can do no more. It waits on the`
            + ` thread's state, not on a clock.`)
          + fileBench({ stage: S, file: 'lab/u08/steps/Gate.java', notes: [
            { lines: '11-17', text: `A stand-in, and it says so. It makes one`
              + ` interleaving happen on demand; it does not make it likelier.` },
            { lines: '38-45', text: `The write of the chosen value waits inside`
              + ` the store. Every other write goes straight in.` },
            { lines: '56-68', text: `"Can do no more": the other thread has ended,`
              + ` or is parked on a lock and stays parked across three looks.` },
            { lines: '71-88', text: `The second writer is started only once the first`
              + ` is inside the store.` },
          ] })
          + predict({ id: 'p-s2b',
            q: `The first writer puts ${k('k=1')} and is held inside the store. The`
              + ` second puts ${k('k=2')} and finishes. Then the first one's call goes on.`
              + ` What does the cache hold, and what does the store hold?`,
            keys: '2 and 1|cache 2|store 1|differ',
            a: `The cache holds ${k('2')}: it took the writes in the order ${k('1, 2')}.`
              + ` The store holds ${k('1')}: it took them in the order ${k('2, 1')}. And`
              + ` no later event repairs it. The next time ${k('k')} is evicted`
              + ` and read back, the cache will serve ${k('1')}.` })
          + stepRun(2, { from: 6 })
          + check({
            q: `Each writer did the right two things in the right order. So what`
              + ` exactly is wrong? Say it without the word "race".`,
            a: `Two orders are being decided in two places. The order of the`
              + ` changes to the cache is decided by the lock. The order of the`
              + ` calls to the store is decided by whichever thread gets there`
              + ` first. Nothing makes the second order equal the first.` })
          + say(`Calling the store after unlocking, each writer for itself, lets`
            + ` two writers of one key reach the store in the opposite order to`
            + ` the cache: here the cache ended holding ${n('k=2', S, R('s2.txt'))}`
            + ` and the store ${n('k=1', S, R('s2.txt'))}.`,
          { from: 'measured', stage: S, run: R('s2.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 3
    {
      id: 'queue', kind: 'mechanism', covers: ['V8.01', 'F13', 'K08'],
      short: 'One queue, one flusher',
      question: 'How does the store get the writes in the order the cache made them?',
      parts: [
        figQueue,
        { part: 'step3', title: 'Step 3: queue under the lock; empty it under a second lock',
          html:
          p(`The order that counts already exists: it is the order in which`
            + ` writes take the cache's lock. So record it there. While the lock`
            + ` is still held, the write appends itself to a queue. That costs one`
            + ` list append, not a database call. Then, after the lock is`
            + ` released, the queue is emptied from the front, by one thread at a`
            + ` time.`)
          + p(`Three names arrive. ${k('StoreWrite')} is one waiting write: a key`
            + ` and a value, where a null value means delete. ${k('writes')} is the`
            + ` queue of them. ${k('flushLock')} is a second lock, whose only job`
            + ` is "one flusher at a time".`)
          + grow(2, 53, 54, 3, 56, 59)
          + predict({ id: 'p-s3a',
            q: `Step 2 gave the store call to ${k('put')} and ${k('remove')} and`
              + ` forgot ${k('putIfAbsent')}, ${k('replace')} and ${k('compute')}.`
              + ` All five writers already share one method. Which, and what does`
              + ` that make of the five edits?`,
            keys: 'write|one',
            a: `${k('write')}, the one write path of unit six. Queue there and`
              + ` every writer is covered by one line. ${k('remove')} goes through`
              + ` ${k('erase')}, which gets the other.` })
          + flow(`At the end of ${k('write')}, after everything that could refuse`
            + ` it:`)
          + grow(2, 316, 319, 3, 319, 325)
          + flow(`And in ${k('erase')}. The delete is queued even when the cache`
            + ` does not hold the key: the store may.`)
          + grow(2, 356, 362, 3, 359, 366)
          + flow(`${k('put')} and ${k('remove')} go back to exactly what unit`
            + ` seven had. The call after the lock moves to the one place every`
            + ` operation already passes through on its way out,`
            + ` ${k('afterUnlock')}:`)
          + grow(2, 404, 407, 3, 408, 412)
          + p(`Then ${k('flush')}, which replaces step 2's ${k('toStore')}. Its`
            + ` cost, before you read it: with ${k('q')} writes waiting it makes`
            + ` ${k('q')} calls to the store, and takes the cache's lock twice per`
            + ` write, for a peek and for a poll, each constant time. The cache's`
            + ` lock is never held across a call to the store.`)
          + grow(2, 585, 602, 3, 590, 632)
          + predict({ id: 'p-s3b',
            q: `${k('flush')} looks at the front of the queue, calls the store,`
              + ` and only then takes the write off. Why not take it off first?`,
            keys: 'lost|fail|still|waiting|count',
            a: `Because while the store is being called, the write has not`
              + ` happened yet. As long as it is in the queue, anything that asks`
              + ` "is there a write waiting?" gets the true answer. Step 5 and the`
              + ` invariant sheet both ask.` })
          + predict({ id: 'p-s3c',
            q: `The same forced run as step 2: the first writer is inside the store`
              + ` with ${k('k=1')} when the second puts ${k('k=2')}. Where does the`
              + ` second end up waiting, and in what order does the store see the`
              + ` writes?`,
            keys: 'flush|1, 2|1 then 2',
            a: `The second writer changes the cache, appends ${k('k=2')} behind`
              + ` ${k('k=1')}, releases the lock and parks on the flush lock.`
              + ` The first finishes ${k('k=1')}, finds ${k('k=2')} at the front,`
              + ` and writes that too. Order ${k('1, 2')}. The second then gets the flush`
              + ` lock and finds nothing to do.` })
          + stepRun(3)
          + p(`The cache and the store agree. ${k('putIfAbsent')} and`
            + ` ${k('compute')} reached the store with no edit of their own. And`
            + ` the last line is the next need: ${n('50', S, R('s3.txt'))} puts`
            + ` waited for ${n('50', S, R('s3.txt'))} calls to the store. Every`
            + ` put now takes as long as the database does.`)
          + check({
            q: `Why two locks? The flusher could take the cache's lock for the`
              + ` whole flush and one lock would do.`,
            a: `Then the store would be called under the cache's lock, and every`
              + ` reader of every key would wait for the database. The two locks`
              + ` protect different things for different lengths of time: the`
              + ` cache's lock guards the map and the queue for a few field`
              + ` writes; the flush lock guards "who is talking to the store" for`
              + ` as long as the store takes. They are never held together`
              + ` except in one direction: flush lock first, then briefly the`
              + ` cache's lock. Nothing takes them the other way round, so they`
              + ` cannot deadlock.` })
          + say(`Every write is queued under the cache's lock, in the cache's own`
            + ` order, and one flusher at a time empties the queue under a second`
            + ` lock. The store sees the writes in the order the cache made`
            + ` them: forced the same way as before, both ended holding`
            + ` ${n('k=2', S, R('s3.txt'))}.`,
          { from: 'measured', stage: S, run: R('s3.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 4
    {
      id: 'behind', kind: 'mechanism', covers: ['V8.02', 'V8.01'],
      short: 'When the queue is emptied',
      nofig: 'a table compares the two policies, and the queue they share is drawn in'
        + ' the section above',
      question: 'What is the difference between write-through and write-behind, in code?',
      parts: [
        { part: 'step4', title: 'Step 4: the queue stays; a policy says when',
          html:
          p(`Step 3 empties the queue after every operation. That is one of two`
            + ` well-known choices. ${t('write-through')}: the write reaches the`
            + ` store before the put that made it returns. ${t('write-behind')}:`
            + ` the put returns at once and the write reaches the store later, in`
            + ` a batch. With the queue already built, the difference between`
            + ` them is one question: must the caller that just wrote empty the`
            + ` queue before it returns?`)
          + p(`So the question becomes an interface with one method,`
            + ` ${k('WritePolicy.flushNow(queued)')}, and two classes that answer`
            + ` it. ${k('WriteThrough')}: always. ${k('WriteBehind(batch)')}: when`
            + ` ${k('batch')} writes are waiting. They sit in ${k('strategies/')}`
            + ` beside the eviction rule. ${k('CacheBuilder')} takes one; giving a`
            + ` store with no policy means write-through.`)
          + grow(3, 113, 120, 4, 117, 135, 'CacheBuilder.java')
          + flow(`In the cache, ${k('afterUnlock')} asks before it flushes:`)
          + grow(3, 408, 412, 4, 411, 415)
          + flow(`The question is asked under the lock, because it reads the`
            + ` queue. It costs a size and a comparison:`)
          + grow(3, 590, 591, 4, 594, 605)
          + flow(`A queue that waits has to be emptied by somebody before the`
            + ` cache is thrown away, so ${k('close')} does it. ${k('flush')}`
            + ` itself is public for the caller who wants it now.`)
          + grow(3, 497, 500, 4, 500, 504)
          + predict({ id: 'p-s4a',
            q: `Write-behind, ${g(10)} at a time; ${g(50)} puts of ${g(50)}`
              + ` different keys. How many of the puts wait for the store, and`
              + ` how many rows are written?`,
            keys: '5|five|50',
            a: `Five of the puts, the tenth, twentieth and so on, each writing`
              + ` ten rows. All fifty rows are written. The other forty-five puts`
              + ` return after a list append.` })
          + stepRun(4, { to: 3 })
          + table(['', 'write-through', 'write-behind'], [
            ['the put returns',
              'after the store has the value', 'after a list append'],
            ['a put costs', 'one call to the store', 'nothing, most of the time'],
            ['the store refuses', 'the caller who wrote is told',
              'someone is told later, at the flush'],
            ['the process dies', 'nothing is lost', 'the queue is lost'],
            ['the code', k('flushNow') + ' returns true',
              k('flushNow') + ' returns ' + k('queued >= batch')],
          ])
          + p(`The table's last two rows of cost are run further down. First,`
            + ` three things a queue that waits gets wrong today.`)
          + predict({ id: 'p-s4b',
            q: `Capacity ${g(1)}, write-behind ${g(100)}. Put ${k('a')}, put`
              + ` ${k('b')}. ${k('a')} is evicted with its write still waiting.`
              + ` What does ${k('get a')} return?`,
            keys: 'null|nothing|lost',
            a: `${k('null')}. The miss reads the store, and the store has not`
              + ` been told about ${k('a')} yet. The value exists only in the`
              + ` queue, where a read does not look.` })
          + predict({ id: 'p-s4c',
            q: `The store has a row ${k('x')}; the cache does not hold it.`
              + ` ${k('remove x')}, then ${k('get x')}. What comes back?`,
            keys: 'old|the row|x',
            a: `The old row. The delete is waiting in the queue; the read goes`
              + ` straight to the store and finds the row still there. Worse, it`
              + ` then caches it.` })
          + stepRun(4, { from: 4 })
          + p(`Three wrong answers. A value that was put and never removed`
            + ` cannot be read. A removed key comes back. And the third is waste:`
            + ` a get that read a row from the store queued a write of that same`
            + ` row back to it, ${n('1', S, R('s4.txt'))} write for a read,`
            + ` because the loaded value went through ${k('write')} like any`
            + ` other.`)
          + check({
            q: `All three have one cause. What does the cache not know?`,
            a: `Which of its values the store already has. It cannot tell an`
              + ` entry whose write is still waiting from one that is safely`
              + ` stored, or from one that came from the store in the first`
              + ` place. One bit per entry would tell it.` })
          + say(`Write-through and write-behind are the same queue emptied at`
            + ` different times: here ${n('50', S, R('s4.txt'))} puts and`
            + ` ${n('5', S, R('s4.txt'))} flushes. A queue that waits needs the`
            + ` cache to know which entries the store has not seen.`,
          { from: 'measured', stage: S, run: R('s4.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 5
    {
      id: 'dirty', kind: 'mechanism', covers: ['V8.02', 'F12'],
      short: 'Dirty, and the exit that forces the flush',
      question: 'What must happen when an entry leaves before its write has reached the store?',
      parts: [
        figDirty,
        { part: 'step5', title: 'Step 5: a mark on the node; the one way out reads it',
          html:
          p(`An entry whose value the store does not have yet is called`
            + ` ${t('dirty entry', 'dirty')}. It is one boolean on the node,`
            + ` ${k('Node.dirty')}. It is set where the node is built, before the`
            + ` lock, next to the weight: a value handed in by a caller, with a`
            + ` store behind, is dirty.`)
          + grow(4, 273, 278, 5, 274, 280)
          + flow(`${k('write')} now queues only what is dirty, and the queued`
            + ` write carries its node, so that the flusher can find the entry`
            + ` again. An update keeps the mark if either the old or the new`
            + ` value has it (one line further up, beside the weight).`)
          + grow(4, 322, 328, 5, 325, 329)
          + flow(`A value that was just read FROM the store is the one case that`
            + ` is not dirty. The load says so:`)
          + grow(4, 573, 575, 5, 576, 580)
          + predict({ id: 'p-s5a',
            q: `A dirty entry can leave because it was evicted, expired, removed,`
              + ` cleared. Each of those would need "and flush first". How many`
              + ` lines of the cache have to change?`,
            keys: 'one|1|exit',
            a: `One, in ${k('exit')}. Unit five put every way out through one`
              + ` method. It cannot call the store, since it runs under the lock.`
              + ` So it raises a flag, ${k('flushDue')}, and the flush happens`
              + ` where it always does: straight after the lock is released.` })
          + grow(4, 390, 396, 5, 391, 398)
          + flow(`${k('flushWanted')} honours the flag whatever the policy says:`)
          + grow(4, 596, 604, 5, 601, 610)
          + flow(`The flusher lowers the flag when the queue is empty, and after`
            + ` each write it clears the mark, but only if the entry is still the`
            + ` same node holding the same value it wrote. If the key was written`
            + ` again meanwhile, the entry stays dirty, and its newer write is`
            + ` further back in the queue.`)
          + grow(4, 613, 646, 5, 619, 657)
          + predict({ id: 'p-s5b',
            q: `That fixes the evicted entry. The removed key that came back was`
              + ` never in the cache, so no entry left and no flag was raised.`
              + ` What has to happen before ANY read of the store?`,
            keys: 'flush|empty|queue',
            a: `The queue has to be emptied. A read of the store must see every`
              + ` write the cache has already accepted. One line in the load,`
              + ` before the loader is called. It is outside the lock, so it is`
              + ` allowed to be slow.` })
          + grow(4, 560, 561, 5, 562, 564)
          + predict({ id: 'p-s5c',
            q: `Capacity ${g(1)}, write-behind. After ${k('put a')}, which`
              + ` entries are dirty and how many writes wait? And straight`
              + ` after ${k('put b')} has evicted ${k('a')}?`,
            keys: 'a|1|none|0|nothing',
            a: `After the first put: ${k('a')} is dirty, one write waits. After`
              + ` the second: nothing is dirty and nothing waits. The flush that`
              + ` ${k('a')}\'s exit forced emptied the whole queue, so`
              + ` ${k('b')} went too.` })
          + stepRun(5, { to: 9 })
          + p(`All three are right. The evicted entry was flushed on its way out`
            + ` and read back as ${n('1', S, R('s5.txt'))}; the removed key is`
            + ` gone; a read writes nothing back. The sheet gains a line the`
            + ` audit can now answer, ${k('I12')}: if any entry is dirty, a write`
            + ` is waiting. It is clean with two writes in the queue.`)
          + check({
            q: `What does "dirty" NOT mean?`,
            a: `It does not mean wrong, and it does not mean lost. A dirty value`
              + ` is the newest value there is; the cache is ahead of the store,`
              + ` not behind it. And it is not the same as "queued": the queue`
              + ` can hold a delete, or an older write of a key that has since`
              + ` left, with no dirty entry anywhere.` })
          + check({
            q: `The read flushes first. What does that cost, and who pays?`,
            a: `Under write-behind, the first miss after a burst of puts pays`
              + ` for the whole batch before its own read. That is the price of`
              + ` reading your own writes through a store. The alternative is to`
              + ` answer the miss from the queue itself, which the earlier prep`
              + ` builds: ${c3('u32', 'behind', 'writing later, and reading your own write')}.` })
          + say(`An entry the store has not seen is marked dirty. When a dirty`
            + ` entry leaves, for any cause, the one way out asks for a flush, and`
            + ` a read of the store empties the queue first. The evicted value`
            + ` that step 4 lost was read back as ${n('1', S, R('s5.txt'))}.`,
          { from: 'measured', stage: S, run: R('s5.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 6
    {
      id: 'drop', kind: 'mechanism', covers: ['V8.03'],
      short: 'Drop it here, keep it there',
      nofig: 'two short methods shown whole as one diff; the state they change is'
        + ' stepped in the recording further down',
      question: 'How do you make the cache forget a key without deleting the row?',
      parts: [
        p(`To ${t('invalidate')} an entry is to drop the cache's copy and`
          + ` leave the original alone. It is the operation a cache needs as`
          + ` soon as it is not the only writer of what it copies.`),
        { part: 'step6', title: 'Step 6: invalidate, and invalidateAll',
          html:
          p(`Step 5's run ended on a new need. The cache is not the only`
            + ` program that writes the database. Another service set the price`
            + ` to twelve; the cache went on serving ten. And the only way to`
            + ` make the cache let go was ${k('remove')}, which deleted the row.`)
          + stepRun(5, { from: 10 })
          + p(`The missing operation is "drop your copy; the store is right".`
            + ` That is to invalidate. It needs its own cause, so that a`
            + ` listener can tell it from a delete: ${k('RemovalCause.INVALIDATED')}.`)
          + predict({ id: 'p-s6a',
            q: `Write ${k('invalidate(key)')} in your head from parts you have.`
              + ` Which existing method does the leaving, and which line of`
              + ` ${k('erase')} must it NOT have?`,
            keys: 'exit|queue|delete|writes.add',
            a: `${k('exit')}, with the new cause. It must not queue a delete:`
              + ` that line is the whole difference between dropping and`
              + ` removing. It keeps ${k('overtake')}: a load of this key that is`
              + ` still running read the store before the news, and must not`
              + ` store what it found.` })
          + p(`The costs: ${k('invalidate')} is one map lookup and one exit,`
            + ` constant time. ${k('invalidateAll')} is one exit per entry, linear`
            + ` in the size of the cache, in one hold of the lock.`)
          + grow(5, 385, 385, 6, 385, 414)
          + predict({ id: 'p-s6b',
            q: `Write-behind: ${k('put c=30')} is waiting in the queue when`
              + ` ${k('invalidate c')} is called. What does the next`
              + ` ${k('get c')} return: the store's old row, or ${k('30')}?`,
            keys: '30|new|flush',
            a: `${k('30')}. The entry is dirty and it leaves through`
              + ` ${k('exit')}, so the flag goes up and the write reaches the`
              + ` store before anyone reads it. Nothing in ${k('invalidate')}`
              + ` says so; step 5 did it for every way out, including ones that`
              + ` did not exist yet. The recording further down steps through`
              + ` exactly this.` })
          + predict({ id: 'p-s6c',
            q: `${k('put price=10')}; the store is set to twelve by someone`
              + ` else; ${k('invalidate price')}. What does the listener hear,`
              + ` and with which value?`,
            keys: 'INVALIDATED|10|ten',
            a: `One event, INVALIDATED, carrying ten: the value the cache`
              + ` held, which is the copy that was dropped. The listener is`
              + ` told about the cache, not about the store.` })
          + stepRun(6, { to: 5 })
          + check({
            q: `${k('invalidateAll')} marks every running load as overtaken, not`
              + ` only those of keys it holds. Why?`,
            a: `A load runs for a key the cache does NOT hold; that is what a`
              + ` miss is. Walking the entries would never reach it. So the loop`
              + ` over the entries cannot be the thing that stops stale loads;`
              + ` the loop over ${k('loads')} is.` })
          + say(`invalidate drops an entry from the cache only: it leaves through`
            + ` the one way out with the cause INVALIDATED and no delete is`
            + ` queued. After it the store still held its`
            + ` ${n('3', S, R('s6.txt'))} rows and the next get read the new`
            + ` price.`,
          { from: 'measured', stage: S, run: R('s6.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 7
    {
      id: 'refuse', kind: 'mechanism', covers: ['S2', 'K08'],
      short: 'The store says no',
      nofig: 'the two versions of flush are one marked diff; the refusal is run before'
        + ' and after it',
      question: 'What does the cache hold after the store refuses a write?',
      parts: [
        { part: 'step7', title: 'Step 7: a refused write takes its entry with it',
          html:
          p(`"What if a dependency throws?" is asked of every design. The store`
            + ` is a dependency. So far ${k('flush')} lets the exception out and`
            + ` leaves the write at the front of the queue. Watch what that does`
            + ` with a store that refuses one key:`)
          + predict({ id: 'p-s7a',
            q: `The store refuses the write of ${k('a')}. ${k('put a')} throws.`
              + ` Then ${k('put b')}, a key the store would accept. What happens?`,
            keys: 'throw|refused a|stuck|never',
            a: `It throws too, and the message names ${k('a')}. The refused write`
              + ` is still at the front; every flush meets it first. ${k('b')}`
              + ` never reaches the store, and every later call that passes`
              + ` ${k('afterUnlock')} throws, a ${k('get')} included.` })
          + stepRun(6, { from: 6 })
          + p(`Two things are wrong. The queue is stuck behind one bad write.`
            + ` And the cache holds ${k('a')}: it claims a value the store`
            + ` refused. With a store behind, what the cache holds is a promise`
            + ` that the store has it or will have it.`)
          + predict({ id: 'p-s7b',
            q: `The cache changed first and the store refused afterwards. The`
              + ` write cannot be un-made by restoring an old value: the flusher`
              + ` does not have one. What CAN it do with the entry, using only`
              + ` what exists?`,
            keys: 'exit|invalidate|drop|leave|remove',
            a: `Make it leave, through ${k('exit')}, as INVALIDATED. Then the`
              + ` cache holds nothing for the key, and the next get reads`
              + ` whatever the store really has. It falls back to the truth`
              + ` instead of guessing it.` })
          + p(`So ${k('flush')} catches the failure, takes the write off the`
            + ` queue whatever happened, counts it in a new counter`
            + ` ${k('CacheStats.storeFailures')}, lets the entry go if it is`
            + ` still the one that was written, tells the listener, and only then`
            + ` throws to whoever called it. The cost is unchanged: the same two`
            + ` short holds of the lock per write.`)
          + grow(6, 642, 686, 7, 643, 705)
          + flow(`One caller of ${k('flush')} has nobody to throw to: the`
            + ` background thread of unit three, which now also empties the`
            + ` queue on each tick. It uses the quiet version; the failure is`
            + ` already counted.`)
          + grow(6, 518, 521, 7, 518, 522)
          + predict({ id: 'p-s7c',
            q: `Write-behind, and the store will refuse ${k('a')}.`
              + ` ${k('put a')}, then ${k('get a')}, then ${k('flush')}. Which of`
              + ` the three throws?`,
            keys: 'flush|third|last',
            a: `Only the flush. The put returned after a list append and the`
              + ` get was a hit. The store had not been asked yet.` })
          + stepRun(7)
          + p(`${k('put a')} threw and the cache holds nothing for it;`
            + ` ${k('put b')} went through; one failure counted. The second half`
            + ` is the uncomfortable part of write-behind: the put returned, the`
            + ` cache answered ${k('get a')} from what it held, and the refusal`
            + ` arrived later, to whoever called ${k('flush')}.`)
          + p(`Step 7's file and the stage's cache are the same file. A program`
            + ` compared them:`)
          + run({ stage: S, file: R('s7-is-the-stage.txt'), by: 'lab/u08/run-all.sh' })
          + check({
            q: `Even under write-through, the entry was in the cache between the`
              + ` put taking the lock and the store refusing. Is "the cache never`
              + ` claims what the store refused" true?`,
            a: `Only once the put has returned or thrown. In between, another`
              + ` thread could read the value. To close that window the store`
              + ` would have to be written BEFORE the cache, and then the order`
              + ` of step 3 has to be solved some other way, with a version on`
              + ` every row or a ${t('lease')}, a token the store hands a reader`
              + ` so that it can refuse a write from one that is out of date:`
              + ` ${c3('u34', 'lease', 'the earlier unit that builds one')}. Say the`
              + ` window out loud; do not claim it is not there.` })
          + check({
            q: `What does this run NOT prove?`,
            a: `Three things. The quiet flush on the background thread is not`
              + ` run here: it would need a timer. A refused DELETE is not run:`
              + ` by the code the entry is already gone, the row stays, and the`
              + ` next get reads it back, so the remove is undone and only the`
              + ` exception and the counter say so. And nothing is retried: a`
              + ` refused write is dropped, not put back.` })
          + say(`A write the store refuses is taken off the queue, counted, and`
            + ` its entry leaves the cache through the one way out, told once as`
            + ` INVALIDATED; then the caller is told. The queue is not stuck: the`
            + ` next key reached the store, with storeFailures`
            + ` ${n('1', S, R('s7.txt'))}.`,
          { from: 'measured', stage: S, run: R('s7.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 8
    {
      id: 'walk', kind: 'mechanism', covers: ['V8.02', 'F12', 'V8.03'],
      short: 'Nine operations, stepped',
      nofig: 'the stepper draws the entries, which of them are dirty, and the rows of'
        + ' the store, frame by frame, from a recording of the finished cache',
      question: 'At each operation: what is dirty, what is waiting, and what does the store hold?',
      parts: [
        p(`The finished cache, capacity ${g(2)}, least recently used, writes`
          + ` waiting until there are ${g(4)}. Nine operations. The batch is never`
          + ` reached, so every flush you see was forced by something else.`
          + ` Answer before each step that asks.`),
        stepper({
          id: 'st-store',
          caption: 'Capacity two, write-behind four at a time; nine operations on'
            + ' the finished cache.',
          tracks: [{ label: 'write-behind 4', stage: S, rec: R('trace-store.json'),
            by: 'lab/u08/drivers/Trace.java' }],
          predicts: {
            3: { about: 'put c=3', keys: 'b|flush|3|three',
              q: 'The cache is full: a and b, both dirty, and a was just read. c'
                + ' needs a slot. Who leaves, and what does the store hold'
                + ' afterwards?',
              a: 'b leaves; it is the coldest. It is dirty, so its exit forces'
                + ' the flush, and a flush empties the whole queue: the store'
                + ' holds a, b and c, and nothing in the cache is dirty.' },
            4: { about: 'get b', keys: 'clean|2|not dirty|read',
              q: 'b is not in the cache. The get reads it from the store. Is the'
                + ' entry it puts back dirty, and is anything flushed for the'
                + ' entry it evicts?',
              a: 'Not dirty: it came from the store. And a, which it evicts, is'
                + ' clean, so nothing is flushed. One read, no writes.' },
            6: { about: 'invalidate c', keys: '30|flush',
              q: 'c=30 is dirty and waiting; the store still has c=3. After'
                + ' invalidate c, what does the store hold for c?',
              a: '30. The dirty entry left through the one way out, so its write'
                + ' was flushed. The cache dropped its copy without losing the'
                + ' newest value.' },
            8: { about: 'get b', keys: 'null|nothing|delete',
              q: 'remove b queued a delete and left it waiting; the store still'
                + ' has b=2. Now get b. What does it return?',
              a: 'null. The read empties the queue before it reads the store, so'
                + ' the delete lands first.' },
          },
        }),
        run({ stage: S, file: R('trace.txt'), by: 'lab/u08/drivers/Trace.java' }),
        check({
          q: `In the frame for ${k('remove b')}, the store still shows ${k('b=2')}.`
            + ` Is the cache wrong at that moment?`,
          a: `No. The cache's answer for ${k('b')} is "gone", and the delete is in`
            + ` the queue. The store is behind, by one write, which is what`
            + ` write-behind means. What must never happen is a READ of the store`
            + ` while it is behind, and the last frame shows that it does not.` }),
        say(`Under write-behind the store can be behind the cache, and three`
          + ` things pull it level before it matters: a full batch, a dirty entry`
          + ` leaving, and a read of the store. In nine operations the batch was`
          + ` never full and ${n('3', S, R('trace.txt'))} flushes were forced.`,
        { from: 'measured', stage: S, run: R('trace.txt') }),
      ],
    },

    // ------------------------------------------------------------------ 9
    {
      id: 'result', kind: 'result', covers: ['K08', 'V8.01', 'V8.02', 'V8.03'],
      short: 'The stage\'s files',
      nofig: 'the section is the finished files themselves, each shown whole with its'
        + ' notes; the drawings of what they do are in the steps above',
      question: 'What do you hand over?',
      parts: [
        p(`Step 7 is the product. In the folders a reviewer expects it is seven`
          + ` new files and added lines in seven. Typed in this order: the store`
          + ` and its stand-in, the waiting write, the policy and its two answers,`
          + ` the four models that gain a line, ${k('CacheBuilder')}, the cache,`
          + ` the entry files. Nothing in them is new; each line came out of a`
          + ` step above. No eviction rule changed, and no method of the cache`
          + ` changed its signature. One line of unit seven was rewritten: the`
          + ` loader's default.`),
        defend({
          lead: ` Seven things have been decided. Say each one aloud, with its`
            + ` reason, as you would to someone who asked "why?":`,
          items: [
            `Why the store is called after the lock is released, never under it.`,
            `Why the writes are queued under the lock instead of each writer`
              + ` calling the store itself.`,
            `Why there is a second lock, and why the two cannot deadlock.`,
            `Why write-through and write-behind are one queue and a one-method`
              + ` policy, not two write paths.`,
            `Why the flush for a dirty entry is asked for in ${k('exit')}.`,
            `Why ${k('invalidate')} does not queue a delete.`,
            `Why a refused write makes the entry leave, instead of restoring the`
              + ` old value.`,
          ],
        }),
        fileBench({ stage: S, file: 'repository/Store.java', notes: [
          { lines: '7-13', text: `Step 2. Three methods, each allowed to throw.`
            + ` The comment is the rule: never called while the lock is held.` },
        ] }),
        flow(`The stand-in the lab and the entry file use for a database.`),
        fileBench({ stage: S, file: 'repository/MapStore.java', notes: [
          { lines: '12-15', text: `Counts what it is asked, so that a run can say`
            + ` "a hit did not touch the store" with a number.` },
          { lines: '32-35', text: `A sorted copy, for printing and comparing.` },
        ] }),
        flow(`Next, what the queue is made of: one write that is waiting for`
          + ` the store.`),
        fileBench({ stage: S, file: 'models/StoreWrite.java', notes: [
          { lines: '7-10', text: `Step 3: the key and the value; a null value is`
            + ` a delete. Step 5: the node it came from, so the flusher can clear`
            + ` its mark, or, in step 7, make it leave.` },
        ] }),
        flow(`When the queue is emptied: the question, and its two answers.`),
        fileBench({ stage: S, file: 'strategies/WritePolicy.java', notes: [
          { lines: '9-11', text: `Step 4. It is told how many are waiting and`
            + ` says yes or no. It never sees the queue or the store.` },
        ] }),
        flow(`The first answer is write-through: whoever wrote, flushes.`),
        fileBench({ stage: S, file: 'strategies/WriteThrough.java', notes: [
          { lines: '4-8', text: `Always: the caller that wrote empties the queue.` },
        ] }),
        flow(`The second answer is write-behind: wait until a batch has`
          + ` gathered.`),
        fileBench({ stage: S, file: 'strategies/WriteBehind.java', notes: [
          { lines: '14-16', text: `When a batch is waiting. A count, not a timer:`
            + ` the timer is the background thread of unit three.` },
        ] }),
        flow(`Four models gain a line or two each.`),
        fileBench({ stage: S, file: 'models/Node.java', notes: [
          { lines: '19', text: `Step 5. False by default: with no store, nothing`
            + ` is ever dirty.` },
        ] }),
        flow(`The causes of leaving gain one, for a copy that was dropped.`),
        fileBench({ stage: S, file: 'models/RemovalCause.java', notes: [
          { lines: '11', text: `Step 6. Also the cause when the store refuses a`
            + ` write in step 7: in both, the cache drops a copy it should not`
            + ` serve.` },
        ] }),
        flow(`The counters gain the writes the store refused.`),
        fileBench({ stage: S, file: 'models/CacheStats.java', notes: [
          { lines: '15', text: `Step 7. How the background thread's failures`
            + ` are seen at all.` },
          { lines: '52', text: `And the copy handed out carries it.` },
        ] }),
        flow(`And the audit, which the sheet reads, gains what the new`
          + ` invariant needs.`),
        fileBench({ stage: S, file: 'models/Audit.java', notes: [
          { lines: '30-32', text: `For the sheet: which entries are dirty, and`
            + ` how many writes are waiting.` },
        ] }),
        flow(`The models are ready. ${k('CacheBuilder')} takes the store and the`
          + ` policy.`),
        fileBench({ stage: S, file: 'services/CacheBuilder.java', notes: [
          { lines: '36-37', text: `Both null by default: no store, and then no`
            + ` policy is ever asked.` },
          { lines: '121-125', text: `Step 2, and step 4's default: a store with`
            + ` no policy named is written through.` },
          { lines: '133-135', text: `Step 4. The short way to say write-behind.` },
        ] }),
        flow(`Then the cache. Its marks are computed from the recorded diff`
          + ` against unit seven's stage.`),
        fileBench({ stage: S, file: 'services/Cache.java', notes: [
          { lines: '58-62', text: `Steps two to five: the store, the policy, the`
            + ` queue, the second lock, and the flag an exit raises.` },
          { lines: '82-83', text: `Step 2, and the one rewritten line: with a`
            + ` store and no loader, a miss reads the store.` },
          { lines: '278', text: `Step 5. Set before the lock, beside the weight.` },
          { lines: '315', text: `Step 5: an update keeps the mark.` },
          { lines: '327', text: `Steps three and five: queued in the same hold of the`
            + ` lock that changed the map. This line is the order.` },
          { lines: '365', text: `Step 3: a delete is queued whether or not the`
            + ` cache holds the key.` },
          { lines: '389-412', text: `Step 6. No queue line in either: that is`
            + ` the difference from ${k('erase')}.` },
          { lines: '425', text: `Step 5. The one way out cannot call the store;`
            + ` it raises the flag.` },
          { lines: '445', text: `Steps three and four: after the lock, ask, then flush.` },
          { lines: '521', text: `Step 7: each tick of the background thread`
            + ` empties the queue, quietly.` },
          { lines: '535', text: `Step 4: nothing is left waiting at close.` },
          { lines: '593', text: `Step 5: a read of the store sees every write`
            + ` already accepted.` },
          { lines: '609-610', text: `Step 5: what came from the store is not`
            + ` written back.` },
          { lines: '631-640', text: `Steps four and five. Under the lock, because it`
            + ` reads the queue and the flag.` },
          { lines: '650-697', text: `Steps three, five and seven. The flush lock around`
            + ` everything; the cache's lock twice per write and never across`
            + ` the call to the store; the failure handled under the lock and`
            + ` thrown outside it.` },
          { lines: '699-705', text: `Step 7: for the caller with nobody to tell.` },
          { lines: '733', text: `For the sheet: writes waiting.` },
          { lines: '739', text: `For the sheet: who is dirty.` },
        ] }),
        flow(`The entry file of this concern: write-through, invalidate,`
          + ` write-behind, the dirty entry evicted, the refusal, and no store.`),
        fileBench({ stage: S, file: 'StoreMain.java', notes: [
          { lines: '16-19', text: `A row put in the store directly, then a cache`
            + ` in front of it.` },
          { lines: '31-33', text: `Dropped from the cache; the store keeps it;`
            + ` the next get reads it again.` },
          { lines: '37-38', text: `Write-behind, three at a time.` },
          { lines: '52-61', text: `Capacity one: the second put evicts the`
            + ` first while its write is waiting.` },
          { lines: '65-76', text: `A store that refuses every write.` },
          { lines: '92-94', text: `No store: the queue stays empty.` },
        ] }),
        flow(`Run, it prints fourteen lines of state under six headings. The`
          + ` last heading is the neutral default.`),
        run({ stage: S, file: R('store.txt'), by: 'StoreMain.java' }),
        flow(`${k('Main')} gains a requirement and four lines of ledger. Its demo`
          + ` is untouched.`),
        fileBench({ stage: S, file: 'Main.java', notes: [
          { lines: '25-26', text: `The requirement, numbered after the earlier`
            + ` ones.` },
          { lines: '42', text: `The ledger: the waiting write.` },
          { lines: '54-56', text: `The policy, and the first class of a new`
            + ` folder.` },
        ] }),
        p(`${k('Main')} still builds its cache with ${k('new Cache<>(2)')}: no`
          + ` store. So it is the test of the neutral default, and it prints what`
          + ` stage one printed.`),
        run({ stage: S, file: R('main.txt'), by: 'Main.java' }),
        p(`And the files this stage did not touch. A store behind reached none`
          + ` of the eviction rules, none of the expiry classes, not the weigher,`
          + ` not the loader's interface, and none of the earlier entry files:`),
        pointedAt(S, [
          'BytesMain.java', 'ExitsMain.java', 'ExpiryMain.java', 'LoadingMain.java',
          'RulesMain.java', 'ThreadsMain.java', 'models/Clock.java',
          'models/ExpiryHeap.java', 'models/Load.java', 'models/ManualClock.java',
          'models/NodeList.java', 'models/RemovalEvent.java',
          'strategies/ClockPolicy.java', 'strategies/EvictionPolicy.java',
          'strategies/ExpireAfterAccess.java', 'strategies/ExpireAfterWrite.java',
          'strategies/ExpiryPolicy.java', 'strategies/FifoPolicy.java',
          'strategies/LfuPolicy.java', 'strategies/Loader.java',
          'strategies/LruPolicy.java', 'strategies/Policies.java',
          'strategies/RemovalListener.java', 'strategies/Weigher.java',
        ].map(file => ({ file, why: 'as unit seven left it' }))),
      ],
    },

    // ------------------------------------------------------------------ 10
    {
      id: 'against', kind: 'result', covers: ['F12', 'S2', 'V8.03', 'V8.02'],
      short: 'Against eviction, the listener, a load in flight, a crash',
      nofig: 'the section is one run of seven meetings and a table that reads it; the'
        + ' states involved are the ones the stepper above draws',
      question: 'What happens where the store meets what the cache already had?',
      parts: [
        p(`A concern that is stacked has to hold against everything under it.`
          + ` Seven meetings, one program, on the finished stage:`),
        run({ stage: S, file: R('interactions.txt'),
          by: 'lab/u08/drivers/Interactions.java' }),
        table(['the meeting', 'what was forced', 'what the run shows'], [
          ['write-behind and eviction',
            `capacity two, a batch of a hundred, three puts`,
            `the evicted entry was dirty, so its exit forced the flush: the store`
            + ` has all three rows, nothing is waiting, and the listener heard`
            + ` one eviction`],
          ['a refusal and the cache\'s state',
            `the store refuses one of two waiting writes`,
            `the flush threw, the refused entry left and was told once as`
            + ` INVALIDATED, the other write got through on the next flush, and`
            + ` the sheet is clean`],
          ['the store throws on a read',
            `a miss, with a store whose read fails`,
            `the get threw; the entry the cache held is still there and still`
            + ` readable; counted as a load failure, which is unit seven's code`
            + ` doing its job`],
          ['invalidate and a load in flight',
            `between the store's read and its return, the row changes and`
            + ` ${k('invalidate')} is called`,
            `the get returned what it read, but the cache did not keep it; the`
            + ` next get read the new row`],
          ['the process dies',
            `five puts, then nothing: no flush, no close`,
            `write-behind lost ${n('5', S, R('interactions.txt'))} of five;`
            + ` write-through lost none`],
          ['no store',
            `${k('new Cache<>(2)')}, then ${k('flush')} and ${k('invalidate')}`,
            `nothing queued, nothing dirty; ${k('invalidate')} still drops the`
            + ` entry`],
          ['a reader during a store call',
            `a put is held inside the store; another thread reads a different`
            + ` key that the cache holds`,
            `under write-through the reader waited for the store call; under`
            + ` write-behind it did not`],
        ]),
        check({
          q: `The fifth line lost five writes. Is that a bug?`,
          a: `It is the trade write-behind makes, and you say it before the`
            + ` interviewer does: a put that does not wait for the store cannot`
            + ` promise the store has it. What bounds the loss is the batch size`
            + ` and how often the background thread ticks. What removes it is a`
            + ` log on disk written before the put returns, which a later unit`
            + ` builds.` }),
        check({
          q: `The last line is a weakness of this design. Find its cause in`
            + ` ${k('afterUnlock')}.`,
          a: `Every operation ends in ${k('afterUnlock')}, which asks`
            + ` ${k('flushWanted')}. Under write-through the answer is yes`
            + ` whenever the queue is not empty, including when the write in it`
            + ` belongs to someone else and is being flushed right now. So the`
            + ` reader calls ${k('flush')} and parks on the flush lock until the`
            + ` store call ends. The cache's lock was free the whole time; the`
            + ` reader waited anyway. The run shows it as "waited: true". A`
            + ` repair would let a caller skip the flush when it queued nothing`
            + ` itself; this stage does not have it.` }),
        say(`A dirty entry that is evicted forces the flush through the one way`
          + ` out; a refused write leaves the cache and is told once; an`
          + ` invalidate overtakes a load in flight. And write-behind that dies`
          + ` with writes waiting loses them: ${n('5', S, R('interactions.txt'))}`
          + ` of five here.`,
        { from: 'measured', stage: S, run: R('interactions.txt') }),
      ],
    },

    // ------------------------------------------------------------------ 11
    {
      id: 'sheet', kind: 'result', covers: ['F13', 'K08'],
      short: 'After unlocking, each for itself: the wrong version, and the sheet',
      nofig: 'the wrong version beside the finished one and the run of both; the two'
        + ' orders it gets wrong are drawn in the second section',
      question: 'What does the obvious version do to two writers of one key?',
      parts: [
        { part: 'wrong', title: 'The version most people write first',
          html:
          p(`Step 2 is the version most people write, and it is correct in every`
            + ` test that uses one thread: change the cache, unlock, call the`
            + ` store. It is kept in the lab as it was. Here are the two write`
            + ` paths side by side: the wrong one calls the store itself; the`
            + ` finished one has nothing after the lock but the common exit.`)
          + diffBench({
            broken: { stage: S, file: STEP(2), from: 173, to: 187,
              word: 'after unlocking', label: 'wrong: each writer calls the store' },
            fixed: { stage: S, file: 'services/Cache.java', from: 182, to: 194,
              word: 'this stage', label: 'this stage: put only writes the cache' } })
          + flow(`The finished cache made its store call into a line of`
            + ` ${k('write')}, under the lock, and it is not a call at all:`)
          + diffBench({
            broken: { stage: S, file: STEP(2), from: 316, to: 319,
              word: 'after unlocking', label: 'wrong: write knows of no store' },
            fixed: { stage: S, file: 'services/Cache.java', from: 325, to: 329,
              word: 'this stage', label: 'this stage: the write joins the queue' } })
          + p(`The same forced interleaving on both, and then the entry is made`
            + ` to leave and is read again:`)
          + run({ stage: S, file: R('wrong.txt'), by: 'lab/u08/drivers/WrongRun.java' })
          + p(`In the wrong version the cache held ${k('2')} while the store held`
            + ` ${k('1')}, and once the entry was evicted the cache served`
            + ` ${k('1')}: the older write won, after the fact, with no error`
            + ` anywhere. The earlier prep forces the same failure on a cache`
            + ` that writes around:`
            + ` ${c3('u33', 'invalid', 'what makes a copy wrong, and a load a write overtook')}.`)
          + check({
            q: `A shorter repair: keep step 2, but hold the cache's lock across`
              + ` the call to the store. Does it fix the order? Why is it not`
              + ` the answer?`,
            a: `It fixes the order, by making the two orders one. It also makes`
              + ` every reader and writer of every key wait for the database,`
              + ` which is the thing unit four's rule exists to prevent. The`
              + ` queue gets the same single order for the price of a list`
              + ` append under the lock.` }) },
        { part: 'sheet', title: 'The sheet and the oracle, grown',
          html:
          p(`The invariant sheet gains ${k('I12')}: an entry not yet in the store`
            + ` has its write queued. In the audit's words: if anything is dirty,`
            + ` the queue is not empty. It is checked after every operation.`)
          + fileBench({ stage: S, file: 'lab/oracle/Invariants.java', notes: [
            { lines: '60-64', text: `It catches a write that marked its entry`
              + ` and forgot to queue, and a flusher that took the write off the`
              + ` queue before the store had it.` },
          ] })
          + p(`${k('I13')} needs the store, so it lives in the oracle: after a`
            + ` flush, every value the cache holds equals the store's row. And`
            + ` the oracle's rule for ${k('get')} becomes strict. With unit`
            + ` seven's made-up loader a get could return the last write OR a`
            + ` loaded value. With a store behind, a miss reads the truth, so`
            + ` every get must equal the last write exactly, or be null for a`
            + ` key never written.`)
          + fileBench({ stage: S, file: 'lab/oracle/RandomOps.java', notes: [
            { lines: '129-130', text: `Every cache the oracle builds has a store`
              + ` behind it, written behind three at a time, and remembers a`
              + ` missing row for four ticks.` },
            { lines: '143', text: `The strict rule: what a get returns is what`
              + ` the model says was last written.` },
            { lines: '204-207', text: `${k('clear')} no longer empties the`
              + ` model: it empties the cache, and the store still has every`
              + ` row.` },
            { lines: '208-224', text: `Three new operations: invalidate, flush`
              + ` (and after it nothing may be queued or dirty), invalidateAll.` },
            { lines: '297-317', text: `After six threads have written, flush,`
              + ` then ${k('I13')}: each held value against its row.` },
          ] })
          + p(`Six seeds, every rule, every earlier concern still switched on.`
            + ` It made ${n('268187', S, R('oracle.txt'))} operations and`
            + ` ${n('72030', S, R('oracle.txt'))} checks of the sheet:`)
          + run({ stage: S, file: R('oracle.txt'),
            by: 'lab/oracle/RandomOps.java' })
          + check({
            q: `${k('I13')} is checked only after a flush. What does the sheet`
              + ` promise BETWEEN flushes?`,
            a: `Only ${k('I12')}: whatever the store lacks is on its way. Under`
              + ` write-behind the cache and the store disagree most of the`
              + ` time, by design. "They agree" is a statement about a moment`
              + ` when the queue is empty, and the oracle's own stores never`
              + ` refuse a write, so it does not test agreement after a`
              + ` failure. The interactions above do that.` })
          + say(`Calling the store after unlocking, each writer for itself, left`
            + ` the cache holding ${n('k=2', S, R('wrong.txt'))} over a store`
            + ` holding ${n('k=1', S, R('wrong.txt'))}; queued under the lock`
            + ` and flushed by one thread, both hold ${k('2')}. The oracle then held`
            + ` every get to the last write across`
            + ` ${n('268187', S, R('oracle.txt'))} operations.`,
          { from: 'measured', stage: S, run: R('wrong.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 12
    {
      id: 'names', kind: 'result', covers: ['K08'],
      short: 'Patterns and principles',
      nofig: 'a table of names against code already drawn above',
      question: 'Which patterns and principles does this stage use?',
      parts: [
        p(`"Which patterns did you use, and why?" Each name below has code behind`
          + ` it in this stage, and each was built before it was named.`),
        table(['name', 'where in the code', 'the line to say', 'what it bought here',
          'where it would be wrong'], [
          [`Repository`,
            `${k('repository/Store')}, ${k('MapStore')}`,
            `"The cache talks to an interface with read, write and delete. What`
            + ` is behind it, a table, a file, a service, is not the cache's`
            + ` business."`,
            `the lab swapped in several stores, among them one that refuses`
            + ` and one that holds a write, with no change to the cache`,
            `if the cache needs queries, joins or transactions from the store.`
            + ` Three methods by key hide all of that, on purpose`],
          [`Strategy`,
            `${k('WritePolicy')}, ${k('WriteThrough')}, ${k('WriteBehind')}`,
            `"When the queue is emptied is a one-method strategy. Write-through`
            + ` and write-behind share every other line."`,
            `a third timing is one new file; ${n('50', S, R('s4.txt'))} puts`
            + ` cost ${n('5', S, R('s4.txt'))} flushes under one answer and`
            + ` fifty under the other`,
            `if the policies needed different data, a log, say. Then they are`
            + ` not two answers to one question, and one interface would be a`
            + ` lie`],
          [`Command, queued`,
            `${k('StoreWrite')} in ${k('Cache.writes')}`,
            `"A write to the store is an object in a queue: recorded under the`
            + ` lock, carried out later, in order, by one thread."`,
            `the order of the cache became the order of the store: forced`
            + ` twice, ${n('k=2', S, R('wrong.txt'))} on both sides`,
            `if the store must confirm before the caller may continue AND`
            + ` others may not see the value first. Then the store is written`
            + ` first and there is no queue`],
          [`Adapter, by a method reference`,
            `${k('b.store::read')} as the ${k('Loader')}`,
            `"The store's read already has the loader's shape, so the miss path`
            + ` of the last unit is reused unchanged."`,
            `single flight, the absent marker and the overtaken load all apply`
            + ` to the store with one rewritten line`,
            `if a miss must do more than read by key, such as fall back to a`
            + ` second source. Then write a loader and say so`],
          [`Dependency inversion`,
            `${k('Cache')} depends on ${k('Store')}; nothing in ${k('services/')}`
            + ` names ${k('MapStore')}`,
            `"The cache owns the interface it needs; the database adapts to`
            + ` it."`,
            `the oracle, the entry file and the graders each bring their own`
            + ` store`,
            `claimed for ${k('CacheBuilder')}'s default policy: it does name`
            + ` ${k('WriteThrough')}, a concrete class, as the default`],
          [`Single responsibility`,
            `${k('write')} records, ${k('flush')} delivers, ${k('WritePolicy')}`
            + ` times, ${k('exit')} flags`,
            `"Each has one reason to change: what is written, how it reaches`
            + ` the store, when, and what leaving means."`,
            `${k('invalidate')} got "a dirty entry is flushed on the way out"`
            + ` without a line of its own`,
            `taken as a count of small methods. ${k('flush')} is long because`
            + ` the order of its lock holds is the point, and splitting it`
            + ` would hide that`],
          [`Null object, as a neutral default`,
            `no store: ${k('flush')} and ${k('flushWanted')} return at once,`
            + ` ${k('dirty')} is never set`,
            `"With no store the queue stays empty, so every earlier entry file`
            + ` prints what it printed."`,
            `${k('Main')} printed its ${n('10', S, R('main.txt'))} lines of`
            + ` stage one`,
            `strictly, this one is null TESTS, not a null object: there is no`
            + ` do-nothing ${k('Store')} class. Say "neutral default" if`
            + ` pressed`],
        ]),
        p(`Three names an interviewer may offer that this code does NOT have.`
          + ` Decorator: the store is not a wrapper around the cache, nor the`
          + ` cache around the store; the cache holds a store and decides when`
          + ` to call it. Observer: the store is not told through the listener;`
          + ` a listener may throw and be ignored, and a refused write may not.`
          + ` Unit of work, or a transaction: the queue gives order, not`
          + ` all-or-nothing; a batch that fails half way has written the first`
          + ` half.`),
      ],
    },

    // ------------------------------------------------------------------ 13
    {
      id: 'rebuild', kind: 'practice', covers: ['K08', 'V8.03'],
      short: 'Rebuild it, then drop a whole namespace',
      nofig: 'two drills: the reader produces the code, so nothing is drawn for them',
      question: 'Can you put a store behind your own cache, and invalidate by namespace?',
      parts: [
        ladder([
          { name: 'Read', text: ' the seven steps above, each with its run.' },
          { name: 'Fill in', text: ' the lines of the flush that carry the two'
            + ' locks and the refusal.' },
          { name: 'Cold', text: ' the store from unit seven\'s stage; then a'
            + ' namespace dropped in fifteen minutes.' },
        ]),
        p(`First the lines that carry the unit. Eight are blank, in`
          + ` ${k('flushWanted')} and ${k('flush')}: when a flush is wanted, the`
          + ` second lock, the look at the front, the lowering of the flag, the`
          + ` taking off, the clearing of the mark, the entry leaving, and the`
          + ` listener told before the throw.`),
        completion({ stage: S, file: 'services/Cache.java', from: 631, to: 697,
          blank: [635, 652, 658, 659, 676, 680, 683, 689],
          hint: 'The flush lock goes around everything. The cache\'s lock is taken'
            + ' to look and to take off, and released before the store is called.' }),
        p(`Then the rebuild. A follow-up reaches this stage; a round does not`
          + ` open here. So you start from unit seven's stage, not from an empty`
          + ` folder: copy ${k('prep/code/stages/stage-07-loading')} (its`
          + ` ${k('models/')}, ${k('services/')}, ${k('strategies/')} and`
          + ` ${k('Main.java')}) into ${k('prep/drills/u08')} and grow it. The`
          + ` path is the one you read:`),
        steps([
          `${k('repository/Store')}: say what the cache needs from it, then type`
            + ` the three methods. ${k('CacheBuilder.store')}.`,
          `The loader defaults to the store's ${k('read')}. Say why a miss needs`
            + ` no new code.`,
          `${k('StoreWrite')}, the queue, the flush lock. Queue in ${k('write')}`
            + ` and in ${k('erase')}. Say aloud: this line is the order.`,
          `${k('flush')}, without the failure. Say its cost and which lock is`
            + ` held across the store call.`,
          `${k('WritePolicy')} and its two classes; ${k('flushWanted')};`
            + ` ${k('afterUnlock')} asks; ${k('close')} flushes.`,
          `${k('Node.dirty')}: set in ${k('newNode')}, cleared by the flusher,`
            + ` not set by a load. ${k('flushDue')} in ${k('exit')}. Flush before`
            + ` the loader runs.`,
          `${k('invalidate')}, ${k('invalidateAll')}, the new cause.`,
          `The refusal: catch, take off, count, exit, tell, throw.`,
          `Run ${k('Main')}: it must print what it printed.`,
        ]),
        cold({
          minutes: 20, stage: S, grader: 'lab/u08/drill/grade.sh',
          prompt: `Starting from a copy of unit seven's stage in`
            + ` ${k('prep/drills/u08')}: put a store behind the cache, written`
            + ` through by default or written behind in batches, with`
            + ` invalidate, and honest when the store refuses. No notes, no page.`,
          print: [
            'You have the cache of unit seven: one lock, expiry, one way out, a'
              + ' byte budget, a loader.',
            'repository/Store has read(key), write(key, value), delete(key); each'
              + ' may throw. It is never called while the cache\'s lock is held.',
            'CacheBuilder.store(s): a miss reads the store; every write reaches'
              + ' it before the put returns; remove deletes the row.',
            'CacheBuilder.writeBehind(n): writes wait and reach the store n at a'
              + ' time; flush() empties the queue now.',
            'The store sees the writes in the order the cache made them, even'
              + ' with two writers of one key.',
            'An entry that leaves before its write reached the store is not'
              + ' lost. A read of the store sees every write already accepted.',
            'invalidate(key) and invalidateAll() drop entries from the cache'
              + ' only, cause INVALIDATED; the rows stay.',
            'A write the store refuses: the call that flushed it throws'
              + ' IllegalStateException, the entry leaves as INVALIDATED,'
              + ' stats().storeFailures counts it, later writes still get'
              + ' through.',
            'With no store nothing changes.',
          ],
        }),
        p(`Run the grader from this stage's folder,`
          + ` ${k('prep/code/stages/stage-08-store')}. It brings a store of its`
          + ` own and reads yours through the public methods only. This is what`
          + ` it prints for the finished files of this stage:`),
        run({ stage: S, file: R('grade-reference.txt'),
          by: 'lab/u08/drill/grade.sh' }),
        p(`Its last two checks force the two writers of step 2 with a held`
          + ` write, the same way the lab does, and ask the cache for its`
          + ` counters while a write is inside the store. It cannot see a`
          + ` reader that waits on the flush lock, the weakness named above; it`
          + ` checks the cache's own lock only.`),
        { part: 'absorb', title: 'Fifteen minutes: drop every key in a namespace',
          html:
          p(`The round's version of this unit is one sentence, late, with the`
            + ` clock running: "a user changed their profile; drop everything we`
            + ` cached for users". Keys carry a namespace before a colon:`
            + ` ${k('user:7')}, ${k('order:12')}. Do it on your rebuilt stage, or`
            + ` on a copy of this stage's files.`)
          + say(`A store behind the cache with write-through or write-behind is`
            + ` asked for in the newer question-bank rows, payments companies`
            + ` among them; invalidating a group of keys at once is a follow-up`
            + ` on the same axis.`,
          { from: 'sourced', source: 'research/DELTA.md' })
          + cold({
            minutes: 15, stage: S, grader: 'lab/u08/drill/absorb.sh',
            prompt: `Add ${k('int invalidateNamespace(String name)')} to the`
              + ` cache in ${k('prep/drills/u08')}. Say aloud, before you type,`
              + ` which existing methods you will call and what you get from`
              + ` them without writing it.`,
            print: [
              'cache.invalidateNamespace(name) drops, from the cache only, every'
                + ' entry whose key as text starts with name and a colon.',
              '"user:7" is in the namespace "user". "users:7" is not.',
              'It returns how many entries left. The store keeps every row.',
              'Each entry that leaves is told to the listener once, as'
                + ' INVALIDATED.',
              'A write that was waiting for one of those entries is not lost.',
              'A load in flight for a key of the namespace must not store what'
                + ' it read.',
              'It is one more operation on a cache other threads are using.',
            ],
          })
          + p(`Before you start, the grader says this about the stage as it`
            + ` stands, with no such method in it. The last line is the lab's`
            + ` own: it records that the grader did refuse.`)
          + run({ stage: S, file: R('absorb-before.txt'),
            by: 'lab/u08/drill/absorb.sh' })
          + p(`And this about a reference answer, which is in the stage's lab`
            + ` and not on this page:`)
          + run({ stage: S, file: R('absorb-reference.txt'),
            by: 'lab/u08/drill/absorb.sh' })
          + check({
            q: `AFTER your attempt: what did you get for free, what did you have`
              + ` to remember, and what does your answer cost?`,
            a: `Free, from ${k('exit')}: the listener told once, the weight`
              + ` given back, and the flush of a waiting write. To remember: a`
              + ` load in flight is for a key the cache does NOT hold, so`
              + ` walking the entries never meets it; you must walk`
              + ` ${k('loads')} too and mark those of the namespace overtaken.`
              + ` The cost is a walk over every entry, linear in the size of the`
              + ` cache, in one hold of the lock. Say that, and say the repair`
              + ` if it is asked for: an index from namespace to its keys, kept`
              + ` in ${k('write')} and ${k('exit')}, which makes the drop linear`
              + ` in the namespace instead.` }) },
      ],
    },
  ],

  card: {
    one: 'Writes are queued under the cache\'s lock, in the cache\'s own order, and'
      + ' one flusher empties the queue under a second lock. Write-through and'
      + ' write-behind differ only in when it is emptied.',
    say: '"The store is never called under the lock. A write joins a queue in the'
      + ' same hold that changed the map, so the store sees the cache\'s order. A'
      + ' dirty entry leaving forces the flush through the one way out, and a write'
      + ' the store refuses takes its entry out of the cache."',
    carries: 'The one way out, again: a new duty at every exit was one line in'
      + ' exit. And the caller\'s code, here the store, never runs under the lock.',
    reverses: 'Until now a get could only return what a put or a loader gave it.'
      + ' With a store behind, the cache is a copy, and every get must equal the'
      + ' last write.',
  },
};
