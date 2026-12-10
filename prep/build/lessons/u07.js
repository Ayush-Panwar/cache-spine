'use strict';
// Unit 7: a get that loads. The cache of stage six answers a miss with null and the
// caller fetches the value by hand. Seven steps grow a loader into get: called on a
// miss, moved out from under the lock, one load per key, a load that fails, a load
// overtaken by a write, a loader that asks for its own key, an absence remembered.
// Each name arrives at the step whose run needed it; the stage's files come last.

const fs = require('fs');
const path = require('path');
const {
  c3, t, k, n, g, p, ul, steps, table, fileBench, flow, diffBench, run, stepper,
  predict, check, say, defend, decisions, figure, completion, cold, ladder,
  pointedAt,
} = require('../dsl');

const S = 'stage-07-loading';
const R = name => 'lab/u07/runs/' + name;
const STEP = (no, file) => `lab/u07/steps/s${no}/${file || 'Cache.java'}`;
const stepRun = (no, opts) => run({ stage: S, file: R(`s${no}.txt`),
  by: STEP(no, 'Run.java'), ...(opts || {}) });

// Line numbers are never typed: they are looked up in the file, by its text.
const text = file => fs.readFileSync(path.join(__dirname, '..', '..', 'code',
  'stages', S, file), 'utf8').replace(/\n$/, '').split('\n');
const at = (file, what, after) => {
  const ls = text(file);
  for (let i = (after || 1) - 1; i < ls.length; i++) {
    if (ls[i].includes(what)) return i + 1;
  }
  throw new Error(`${file}: no line holds "${what}"`);
};
// a method, from the first line of its comment to its closing brace
const meth = (file, sig) => {
  const ls = text(file);
  const a = at(file, sig);
  let from = a;
  while (from > 1 && /^\s*(\/\*\*|\*)/.test(ls[from - 2])) from--;
  let to = a;
  while (ls[to - 1] !== '    }') to++;
  return [from, to];
};
const span = (file, a, b) => [at(file, a), at(file, b, at(file, a))];
const L = (file, a, b) => span(file, a, b || a).join('-');
const M = (file, sig) => meth(file, sig).join('-');
const side = (a, ra, b, rb, la, lb) => diffBench({
  broken: { stage: S, file: a, from: ra[0], to: ra[1], word: 'before', label: la },
  fixed: { stage: S, file: b, from: rb[0], to: rb[1], word: 'after', label: lb } });
const one = (file, what) => [at(file, what), at(file, what)];

const C = 'services/Cache.java';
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

const figByHand = figure({
  caption: 'The cache of the previous stage, seen from the caller. A miss is the'
    + ' caller\'s problem: four lines, written again at every place that reads, and'
    + ' nothing stops two threads from running them for the same key at once.',
  svg: `<svg viewBox="0 0 860 210" role="img" aria-label="Three boxes on the left,
 each a place in the caller's code that reads the cache. Each holds the same four
 lines: get, test for null, read the database, put. Arrows go from each to the cache
 in the middle and on to the database on the right.">${ARROW('u7a')}${SVG_G}
${[0, 1, 2].map(i => box(20, 16 + i * 62, 300, 50)
    + `<text x="32" y="${36 + i * 62}" ${MONO} font-size="12">v = cache.get(key);
 if (v == null) {</text>
<text x="32" y="${54 + i * 62}" ${MONO} font-size="12">  v = db.read(key);
 cache.put(key, v); }</text>`
    + line(324, 41 + i * 62, 436, 100, 'u7a')).join('')}
${box(440, 70, 150, 60)}
<text x="456" y="96" font-weight="600">the cache</text>
<text x="456" y="116" font-size="12" opacity="0.75">get gives null</text>
${line(594, 100, 686, 100, 'u7a', 'stroke-dasharray="5 4"')}
${box(690, 70, 150, 60)}
<text x="706" y="96" font-weight="600">the database</text>
<text x="706" y="116" font-size="12" opacity="0.75">slow, may fail</text>
<text x="440" y="170" font-size="12" style="fill: var(--hot)">the same four lines,
 at every place that reads</text>
</g></svg>`,
});

const figGet = figure({
  caption: 'One get that misses, on the finished cache, left to right. The lock is'
    + ' held twice, for a few lines each time. The loader, which is the caller\'s'
    + ' code, runs in between with the lock free.',
  svg: `<svg viewBox="0 0 860 250" role="img" aria-label="A timeline in three
 parts. First the lock is held: find the key, a miss, and register the load in the
 map of loads. Then the lock is free: the loader is called; it may be slow and it may
 throw. Then the lock is held again: forget the load, and store the value unless the
 load was overtaken. Last, with the lock free again, the waiting threads are
 answered.">${ARROW('u7b')}${SVG_G}
<line x1="20" y1="40" x2="270" y2="40" stroke-width="3" style="stroke: var(--hot)"/>
<text x="20" y="28" font-size="12" style="fill: var(--hot)">the lock is held</text>
<line x1="300" y1="40" x2="540" y2="40" stroke="currentColor" stroke-width="3"
 stroke-dasharray="6 5"/>
<text x="300" y="28" font-size="12" opacity="0.75">the lock is free</text>
<line x1="570" y1="40" x2="840" y2="40" stroke-width="3" style="stroke: var(--hot)"/>
<text x="570" y="28" font-size="12" style="fill: var(--hot)">the lock is held
 again</text>
${box(20, 66, 250, 84)}
<text x="32" y="90" ${MONO} font-size="12">find(key)  -> a miss</text>
<text x="32" y="110" ${MONO} font-size="12">joinLoad(key)</text>
<text x="32" y="132" font-size="12" opacity="0.75">the load is registered here,</text>
<text x="32" y="146" font-size="12" opacity="0.75">before the unlock</text>
${line(274, 108, 296, 108, 'u7b')}
${box(300, 66, 240, 84, 'stroke-dasharray="5 4"')}
<text x="312" y="90" ${MONO} font-size="12">loader.load(key)</text>
<text x="312" y="112" font-size="12" opacity="0.75">the caller's code: slow,</text>
<text x="312" y="128" font-size="12" opacity="0.75">and it may throw</text>
${line(544, 108, 566, 108, 'u7b')}
${box(570, 66, 270, 84)}
<text x="582" y="90" ${MONO} font-size="12">loads.remove(key, load)</text>
<text x="582" y="110" ${MONO} font-size="12">overtaken? then do not store</text>
<text x="582" y="130" ${MONO} font-size="12">else write(fresh)</text>
<text x="20" y="186" font-size="12">other threads that miss this key now find</text>
<text x="20" y="204" font-size="12">the load in the map, and wait for it</text>
<text x="300" y="186" font-size="12">other threads read and write</text>
<text x="300" y="204" font-size="12">every other key meanwhile</text>
<text x="570" y="186" ${MONO} font-size="12">load.complete(value)</text>
<text x="570" y="204" font-size="12">after the unlock: the waiters wake</text>
</g></svg>`,
});

const figFlight = figure({
  caption: 'Eight threads miss the same key. The map of loads has one place for the'
    + ' key, so there is one Load. The thread that put it there runs the loader. The'
    + ' other seven find it, and wait on the future inside it.',
  svg: `<svg viewBox="0 0 860 240" role="img" aria-label="On the left eight small
 boxes, the threads. In the middle a box, the map of loads, with one row: the key k
 pointing at one Load. The Load holds the leader thread and a future. The first
 thread has an arrow to the loader on the right. The other seven have arrows to the
 future, marked await.">${ARROW('u7c')}${SVG_G}
${[0, 1, 2, 3, 4, 5, 6, 7].map(i => box(20, 12 + i * 27, 110, 21)
    + `<text x="30" y="${27 + i * 27}" font-size="12">thread ${i + 1}: get k</text>`)
    .join('')}
${box(300, 60, 250, 120)}
<text x="312" y="84" ${MONO} font-size="12" font-weight="600">loads: k -> Load</text>
<text x="312" y="110" ${MONO} font-size="12">leader = thread 1</text>
<text x="312" y="130" ${MONO} font-size="12">result = a future,</text>
<text x="312" y="148" ${MONO} font-size="12">         not complete yet</text>
${line(134, 22, 296, 80, 'u7c')}
${line(134, 130, 296, 140, 'u7c', 'stroke-dasharray="4 3"')}
<text x="150" y="176" font-size="12" opacity="0.75">threads 2 to 8:</text>
<text x="150" y="192" ${MONO} font-size="12">load.await()</text>
<text x="150" y="44" font-size="12" opacity="0.75">thread 1 made it</text>
${line(554, 100, 656, 100, 'u7c')}
${box(660, 70, 180, 60)}
<text x="674" y="96" ${MONO} font-size="12">loader.load("k")</text>
<text x="674" y="116" font-size="12" style="fill: var(--hot)">called once</text>
<text x="300" y="214" font-size="12">when it returns, the leader completes the
 future and all seven wake with the same value</text>
</g></svg>`,
});

const figOver = figure({
  caption: 'A load overtaken: thread A saw a miss and is inside the loader. A put of'
    + ' the same key lands meanwhile and marks A\'s load. When the loader returns, A'
    + ' looks at the mark before it stores.',
  svg: `<svg viewBox="0 0 860 220" role="img" aria-label="Two lanes over time. The
 top lane is thread A: a miss and the load registered, then the loader running for
 a long stretch, then the store step. The bottom lane is another thread: a put of
 the same key, in the middle of the stretch. An arrow goes up from the put to the
 load, marked overtaken. At the store step: overtaken, so the loaded value is not
 stored and the newer value is returned.">${ARROW('u7d')}${SVG_G}
<text x="20" y="34" font-weight="600">thread A</text>
${box(110, 14, 150, 40)}
<text x="120" y="39" font-size="12">a miss; joinLoad(k)</text>
${box(270, 14, 330, 40, 'stroke-dasharray="5 4"')}
<text x="282" y="39" font-size="12">the loader runs: it read "old" long ago</text>
${box(610, 14, 230, 40)}
<text x="620" y="39" font-size="12">overtaken: do not store "old"</text>
<text x="20" y="150" font-weight="600">another thread</text>
${box(360, 126, 170, 40)}
<text x="372" y="151" ${MONO} font-size="12">put(k, "new")</text>
${line(445, 122, 445, 60, 'u7d')}
<text x="456" y="96" ${MONO} font-size="12">load.overtaken = true</text>
<text x="610" y="80" font-size="12">A's get returns "new",</text>
<text x="610" y="98" font-size="12">the value that is there now</text>
<text x="20" y="200" font-size="12" style="fill: var(--hot)">without the mark, "old"
 is stored over "new" and stays until something evicts it</text>
</g></svg>`,
});

// ---------------------------------------------------------------- the page

module.exports = {
  repMinutes: 35,
  lede: `You hold the cache of unit six: a rule, expiry, one lock, every exit told,
a budget in bytes. A miss returns null and the caller fetches the value. An
interviewer now says "make it read through: on a miss the cache gets the value
itself", then "a thousand requests miss the same key at once: how many reach the
database?", then "and if the database is down?". Seven small steps grow a get that
loads. Every step is a program that was run, every name arrives at the step that
needed it, and the stage's files come last.`,

  sections: [
    // ------------------------------------------------------------------ 1
    {
      id: 'miss', kind: 'mechanism', covers: ['K07', 'V7.01', 'F11'],
      short: 'A miss that loads, and where the loader runs',
      question: 'Who fetches the value on a miss, and what is the cache holding'
        + ' while it does?',
      parts: [
        p(`A cache sits in front of something slow: a database, another service,`
          + ` a long computation. When a key is not in the cache, somebody has to`
          + ` go to the slow thing. So far that somebody is the caller. This unit hands the job to the cache,`
          + ` through a ${t('loader')}: a piece of the caller's code that is`
          + ` given a key and returns its value.`),
        figByHand,
        { part: 'step1', title: 'Step 1: hand the cache a loader',
          html:
          p(`Start from the cache as unit six left it. Three places in the`
            + ` caller's code read the same key, and each one carries the four`
            + ` lines: get, test for null, read the database, put.`)
          + predict({ id: 'p-s1a',
            q: `A fourth place is written a month later and its author forgets`
              + ` the ${k('put')}. What happens, and does anything fail?`,
            keys: 'every|always|each|database|slow|nothing fails',
            a: `That place reads the database every time. Nothing fails and`
              + ` nothing is wrong in any test: it is only slow. The rule "a`
              + ` miss is followed by a load and a put" lives in the caller, once`
              + ` per place, and nothing checks it.` })
          + p(`The request is "on a miss the cache gets the value itself". The`
            + ` cache cannot know where values come from. So the caller hands it`
            + ` the one thing it lacks, the loader. The smallest form`
            + ` is an interface with one method:`)
          + fileBench({ stage: S, file: 'strategies/Loader.java', notes: [
            { lines: L('strategies/Loader.java', 'V load(K key)'),
              text: `One method, so the caller passes a lambda. It may throw`
                + ` anything: a database call does.` },
            { lines: L('strategies/Loader.java', 'Null means', 'be slow'),
              text: `Three promises the cache must now live with: it may return`
                + ` nothing, be slow, and throw. Each is a step below.` },
          ] })
          + flow(`It is handed in where every other option is: one field and one`
            + ` method on ${k('CacheBuilder')}, and no loader is the default.`
            + ` Then ${k('get')} calls it at the place the miss is seen:`)
          + side(STEP(0), meth(STEP(0), 'public V get(K key)'),
            STEP(1), meth(STEP(1), 'public V get(K key)'),
            'unit six: a miss is null', 'step 1: a miss asks the loader')
          + p(`The loaded value goes in through ${k('write')}, the one write path`
            + ` of unit six, so it is weighed, it may evict, and it gets the`
            + ` cache's default time to live, exactly as a put would.`)
          + stepRun(1)
          + p(`${n('3', S, R('s1.txt'))} gets of one key called the loader`
            + ` ${n('1', S, R('s1.txt'))} time. With no loader set, a miss is`
            + ` still ${k('null')}: the earlier entry files do not change.`)
          + check({
            q: `The loader's result is stored with ${k('write')}, not with the`
              + ` public ${k('put')}. Why does that matter here?`,
            a: `${k('get')} already holds the lock. ${k('put')} would take it`
              + ` again and, on its way out, deliver events in the middle of`
              + ` the get. ${k('write')} is the part that runs under a lock`
              + ` already held. It is the same split unit five made between`
              + ` ${k('remove')} and ${k('erase')}.` }) },

        { part: 'step2', title: 'Step 2: the loader, after the lock',
          html:
          p(`Step 1 works, and it has broken a rule this cache has kept since`
            + ` unit four: the caller's code never runs while the lock is held.`
            + ` The loader is the slowest code the cache will ever call, and step`
            + ` 1 calls it in the middle of ${k('get')}, under the one lock every`
            + ` other thread needs.`)
          + predict({ id: 'p-s2a',
            q: `One thread is loading ${k('slow')}; its loader takes two`
              + ` seconds. A second thread reads ${k('hot')}, a different key that is`
              + ` already cached. On step 1's cache, how long does the second thread`
              + ` wait?`,
            keys: 'two|2|whole|until|load',
            a: `The whole two seconds. Its key is in memory and it still cannot`
              + ` be answered, because it needs the lock and the lock is held`
              + ` for the length of somebody else's database call. One slow key`
              + ` stops the whole cache.` })
          + p(`The run does not time it. The slow loader waits on a latch, and`
            + ` the JVM is asked what the reader is doing:`)
          + stepRun(2, { to: 4 })
          + p(`The cure is the shape of unit five's listener, turned round. Under`
            + ` the lock ${k('get')} only finds out that it missed. It releases`
            + ` the lock, and a new private method does the rest: call the`
            + ` loader with the lock free, then take the lock again for the few`
            + ` lines that store the value.`)
          + side(STEP(1), meth(STEP(1), 'public V get(K key)'),
            STEP(2), meth(STEP(2), 'public V get(K key)'),
            'step 1: loaded under the lock', 'step 2: the miss only')
          + flow(`And the method the last line calls. The node is made before`
            + ` the lock is taken, because making it calls the weigher, which is`
            + ` the caller's code as well:`)
          + side(STEP(1), one(STEP(1), 'public CacheStats stats()'),
            STEP(2), [at(STEP(2), '---- loading'),
              meth(STEP(2), 'private V finishLoad')[1]],
            'step 1: nothing here', 'step 2: finishLoad')
          + predict({ id: 'p-s2b',
            q: `The same two threads on this step's cache: one is inside the`
              + ` slow loader, the other reads ${k('hot')}. Who holds the lock`
              + ` while the loader runs, and what does the reader get?`,
            keys: 'nobody|no one|free|1|answered|value',
            a: `Nobody holds it. The reader takes the lock, finds ${k('hot')},`
              + ` and is answered while the loader is still running.` })
          + stepRun(2, { from: 5 })
          + check({
            q: `Between the unlock in ${k('get')} and the lock in`
              + ` ${k('finishLoad')} the cache is open to everyone. Name one`
              + ` thing that can now happen that could not in step 1.`,
            a: `A second thread can miss the same key and call the loader too.`
              + ` And a put of the key can land while the loader runs. Step 1`
              + ` had neither problem, at the price of stopping every reader.`
              + ` The next step takes the first, step 5 the second.` })
          + say(`The loader is the caller's code, so it runs with the lock`
            + ` released: get sees the miss under the lock, unlocks, loads, and`
            + ` locks again only to store. With the loader under the lock, a`
            + ` reader of another, cached key was parked behind the loading`
            + ` thread; after the change it was answered while the loader was`
            + ` still running.`,
          { from: 'measured', stage: S, run: R('s2.txt') })
          + p(`The earlier prep reached the same place on a wrapper of its own,`
            + ` with the deadlock a loader under a lock can cause:`
            + ` ${c3('u29', 'loading', 'loading a value nobody has yet')}.`) },
      ],
    },

    // ------------------------------------------------------------------ 2
    {
      id: 'oneload', kind: 'mechanism', covers: ['K07', 'V7.01'],
      short: 'One load per key, however many ask',
      question: 'A thousand requests miss the same key at once. How many reach the'
        + ' database?',
      parts: [
        p(`A popular key expires, or the service has just started. Every request`
          + ` for it misses at the same moment. This is a`
          + ` ${t('stampede', 'cache stampede')}: the cache, at the one moment it is needed`
          + ` most, lets every request through to the slow thing behind it.`),
        { part: 'step3', title: 'Step 3: a load the others can find',
          html:
          predict({ id: 'p-s3a',
            q: `Step 2's cache. Eight threads call ${k('get("k")')} at the same`
              + ` moment and the loader is slow. How many times is the loader`
              + ` called?`,
            keys: '8|eight|each|every',
            a: `Eight. Each thread sees the miss, releases the lock and calls`
              + ` the loader. None of them can see that another is already`
              + ` fetching the same thing. Eight database calls, eight stores of`
              + ` the same value.` })
          + p(`What is missing is a place where a thread that is about to load`
            + ` can see that somebody else already is. That place is a second`
            + ` map, beside the map of entries: from a key to the load now`
            + ` running for it. A thread that misses looks there first. If`
            + ` there is a load, it waits for that load's answer. If there is`
            + ` none, it puts one there and runs the loader itself.`)
          + p(`The thing in the map needs two parts: who is running the loader,`
            + ` and somewhere for the others to wait for the answer. The waiting`
            + ` place is a ${t('future')}: a box that is empty now and filled`
            + ` once, later; a thread that asks an empty one for its value`
            + ` sleeps until it is filled. Java's is`
            + ` ${t('CompletableFuture')}.`)
          + figFlight
          + fileBench({ stage: S, file: STEP(3, 'Load.java'), notes: [
            { lines: L(STEP(3, 'Load.java'), 'Thread leader'),
              text: `Set when the object is made, so the thread that makes it`
                + ` is the one that loads.` },
            { lines: L(STEP(3, 'Load.java'), 'public void complete',
              'result.complete'),
              text: `The leader fills the box once.` },
            { lines: L(STEP(3, 'Load.java'), 'public V await', 'result.join'),
              text: `Everyone else sleeps here until it is filled. No lock of`
                + ` the cache is held while they sleep.` },
          ] })
          + flow(`${k('get')} gains one variable and one line. The line is under`
            + ` the lock, in the same hold that saw the miss:`)
          + side(STEP(2), meth(STEP(2), 'public V get(K key)'),
            STEP(3), meth(STEP(3), 'public V get(K key)'),
            'step 2: every thread loads', 'step 3: join the load, or start it')
          + flow(`The two methods behind it. ${k('joinLoad')} is called with the`
            + ` lock held; ${k('finishLoad')} with the lock free:`)
          + side(STEP(2), [at(STEP(2), '---- loading'),
            meth(STEP(2), 'private V finishLoad')[1]],
          STEP(3), [at(STEP(3), '---- loading'),
            meth(STEP(3), 'private V finishLoad')[1]],
          'step 2: finishLoad', 'step 3: joinLoad, and a leader in finishLoad')
          + p(`One more line lets a run see the new map: ${k('audit()')}, the`
            + ` copy of the inside that the invariant sheet reads, gains the`
            + ` set of keys being loaded, in a new field of ${k('Audit')}`
            + ` named ${k('loading')}.`)
          + predict({ id: 'p-s3b',
            q: `In ${k('finishLoad')} the load is taken out of the map`
              + ` (${k('loads.remove')}) under the lock, and the future is`
              + ` filled (${k('load.complete')}) after the unlock. A thread`
              + ` misses the key between those two lines. What does it find?`,
            keys: 'value|hit|cached|stored|entry',
            a: `It does not miss. The value was stored in the same hold of the`
              + ` lock that removed the load, so by the time anyone else can`
              + ` look, the key is a hit. There is no moment when the key has`
              + ` neither a value nor a load.` })
          + predict({ id: 'p-s3c',
            q: `The same eight threads on this step's cache. How many of them`
              + ` are leaders, and which line of ${k('finishLoad')} do the`
              + ` others leave through?`,
            keys: 'one|1|await|first',
            a: `One: the thread whose ${k('joinLoad')} found nothing and made`
              + ` the load. The other seven leave through the first line,`
              + ` ${k('return load.await()')}, and never reach the loader.` })
          + stepRun(3)
          + p(`${n('8', S, R('s3.txt'))} loader calls became`
            + ` ${n('1', S, R('s3.txt'))}, and all eight threads were answered`
            + ` both times. This is called ${t('single flight')}: one load in`
            + ` flight per key, and everyone who wants that key shares it. It`
            + ` is the first of this stage's two lines on the invariant sheet,`
            + ` ${k('I10')}: at most one load in flight per key.`)
          + check({
            q: `The run waits until all eight threads are parked before it lets`
              + ` the loader return. What does that prove, and what does it not`
              + ` prove?`,
            a: `It proves that eight threads that are all waiting at once share`
              + ` one load: that is the stampede. It does not prove anything`
              + ` about the gap between "saw the miss" and "registered the`
              + ` load", because here they are one hold of the lock and there`
              + ` is no gap. The wrong version further down opens that gap and`
              + ` shows what falls into it.` })
          + check({
            q: `This is one load per KEY. What does it not limit?`,
            a: `The number of different keys loading at once. A thousand`
              + ` different missing keys are a thousand loader calls, and the`
              + ` cache does nothing about it. Limiting that is a pool of`
              + ` connections or a rate limit in front of the database, and it`
              + ` belongs to the loader, not here.` })
          + say(`A miss registers a load for its key under the lock, and every`
            + ` other thread that misses the key waits for that load instead of`
            + ` starting its own. With eight threads on one key the loader was`
            + ` called ${n('8', S, R('s3.txt'))} times before and`
            + ` ${n('1', S, R('s3.txt'))} time after.`,
          { from: 'measured', stage: S, run: R('s3.txt') })
          + say(`"Preventing a cache stampede" is asked by name in the newer`
            + ` question-bank rows, and a loader is one of the options of the`
            + ` configurable cache they ask for.`,
          { from: 'sourced', source: 'research/DELTA.md' }) },
      ],
    },

    // ------------------------------------------------------------------ 3
    {
      id: 'fails', kind: 'mechanism', covers: ['K07', 'S2'],
      short: 'A load that fails',
      nofig: 'the section is one run with eight threads, before and after; the map'
        + ' of loads and the waiting threads it talks about are drawn in the'
        + ' section above',
      question: 'The database is down. What does each waiting thread get, and what'
        + ' is left in the cache?',
      parts: [
        p(`"What if the dependency throws?" is asked of every design. Step 3`
          + ` made it sharper: there are now threads that did not call the loader`
          + ` and are waiting for one that did.`),
        { part: 'step4', title: 'Step 4: tell everyone, keep nothing',
          html:
          predict({ id: 'p-s4a',
            q: `Step 3's cache, eight threads on one key, and the loader throws.`
              + ` The leader gets the exception. What do the other seven get?`,
            keys: 'nothing|wait|forever|never|hang',
            a: `Nothing, ever. They sleep on a future that only the leader`
              + ` fills, and the leader left through the ${k('catch')} without`
              + ` filling it. The load is also still in the map, so every later`
              + ` thread that misses the key joins the same dead load.` })
          + p(`Three things must happen when the loader throws, and step 3 does`
            + ` none of them: the load leaves the map, the waiters are woken`
            + ` with the failure, and the failure is counted. The future can`
            + ` carry a failure as well as a value, so ${k('Load')} gains one`
            + ` method, and ${k('await')} turns what it carries back into an`
            + ` exception:`)
          + side(STEP(3, 'Load.java'), [1, text(STEP(3, 'Load.java')).length],
            STEP(4, 'Load.java'), [1, text(STEP(4, 'Load.java')).length],
            'step 3: a value only', 'step 4: a value or a failure')
          + flow(`In the cache, the ${k('catch')} now cleans up before it`
            + ` throws, and a successful load is counted too. The two counters`
            + ` are two new fields on ${k('CacheStats')}, ${k('loads')} and`
            + ` ${k('loadFailures')}:`)
          + side(STEP(3), meth(STEP(3), 'private V finishLoad'),
            STEP(4), meth(STEP(4), 'private V finishLoad'),
            'step 3: the leader throws, and that is all',
            'step 4: forget the load, count, wake the waiters')
          + predict({ id: 'p-s4b',
            q: `After the failure, a new ${k('get')} of the same key arrives.`
              + ` Does it get the old exception, or is the loader asked again?`,
            keys: 'again|asked|loader|new|retry',
            a: `The loader is asked again. Nothing was stored and the load was`
              + ` forgotten, so the key is simply missing. A failure is not`
              + ` remembered.` })
          + predict({ id: 'p-s4c',
            q: `Eight threads on this step's cache, and the loader throws once.`
              + ` How many loader calls, and how many of the eight get an`
              + ` exception?`,
            keys: '8|eight|all',
            a: `One call, and all eight get an exception: the leader from its`
              + ` own ${k('catch')}, the seven waiters from the future the`
              + ` leader failed.` })
          + stepRun(4)
          + p(`Before, ${n('1', S, R('s4.txt'))} thread was told and`
            + ` ${n('7', S, R('s4.txt'))} were left waiting. After, all`
            + ` ${n('8', S, R('s4.txt'))} were told from one loader call, and`
            + ` the next get loaded.`)
          + decisions({
            title: 'What this step decided',
            rows: [
              ['What does get throw when the loader throws?',
                `an ${k('IllegalStateException')} whose cause is the loader's`
                + ` own exception`,
                `the two lines beginning ${k('a caller caught')} in the run`
                + ` above`],
              ['Is a failure stored?',
                `no: nothing is stored and the next get asks again`,
                `the two lines above the verdict in the run above`],
              ['Do the waiters get the failure or a retry of their own?',
                `the failure, the same one; none of them calls the loader`,
                `${k('loader calls: 1')} with eight threads told`],
              ['Is it counted?',
                `${k('stats().loadFailures')}; ${k('loads')} counts only loads`
                + ` that returned`,
                `the line beginning ${k('stored: 0')}`],
            ],
            where: `How these are asked for in a round belongs to the rounds, not`
              + ` here. This is what the code answers when asked.` })
          + check({
            q: `"A failure is not remembered" has a price. What is it, and when`
              + ` does it hurt?`,
            a: `While the database is down, every get of every missing key`
              + ` calls the loader and waits for it to fail. The cache protects`
              + ` nothing in exactly the outage where the database most needs`
              + ` room to recover. The other side of the trade: remember the`
              + ` failure for a short time and a key that could be loaded`
              + ` again a moment later keeps failing. This cache picks "ask`
              + ` again" and says so.` })
          + check({
            q: `Only ${k('Exception')} is caught. What does a loader that`
              + ` throws an ${k('Error')} leave behind?`,
            a: `The load stays in the map and its waiters stay asleep: the`
              + ` clean-up is in the ${k('catch')}, and an ${k('Error')} goes`
              + ` past it. Step 6's run shows it for a stack overflow. An`
              + ` ${k('Error')} means the JVM itself is in trouble, and the`
              + ` cache does not try to carry on after one.` })
          + say(`A loader that throws fails that one get and every thread`
            + ` waiting on the same load, with the loader's exception as the`
            + ` cause. Nothing is stored, the failure is counted, and the next`
            + ` get asks again. Without the clean-up,`
            + ` ${n('7', S, R('s4.txt'))} of eight threads waited for ever.`,
          { from: 'measured', stage: S, run: R('s4.txt') })
          + p(`Remembering a failure for a while, and serving the old value`
            + ` while the loader is down, are built in the earlier prep:`
            + ` ${c3('u30', 'failing', 'a loader that fails')}.`) },
      ],
    },

    // ------------------------------------------------------------------ 4
    {
      id: 'overtaken', kind: 'mechanism', covers: ['K07', 'F10'],
      short: 'A load overtaken by a write',
      question: 'A put of the key lands while its load is running. Which value is'
        + ' in the cache afterwards?',
      parts: [
        p(`Step 2 opened a window: while the loader runs, the lock is free and`
          + ` the key can be written, removed or cleared. The loader read its`
          + ` value at some moment inside that window, and it cannot know what`
          + ` happened to the key since.`),
        figOver,
        { part: 'step5', title: 'Step 5: mark the load, and look before storing',
          html:
          predict({ id: 'p-s5a',
            q: `Step 4's cache. A get of ${k('k')} misses and its loader starts.`
              + ` While it runs, ${k('put("k", "written")')} lands. Then the`
              + ` loader returns what it read earlier. What does the cache hold`
              + ` for ${k('k')}?`,
            keys: 'loaded|old|stale|loader',
            a: `The loaded value. ${k('finishLoad')} stores whatever the loader`
              + ` returned, and it runs last. The newer write is gone, and no`
              + ` later get will ever load again, because the key is now a`
              + ` hit. The old value stays until it is evicted or expires.` })
          + predict({ id: 'p-s5b',
            q: `The same, but a ${k('remove("k")')} lands during the load.`
              + ` What does the cache hold afterwards?`,
            keys: 'loaded|back|value|returns',
            a: `The loaded value: the key the caller just deleted is back. A`
              + ` caller removes a key because the value behind it changed or`
              + ` went away; the load read it before that.` })
          + p(`The load is already in a map by its key, so whoever writes or`
            + ` removes the key can find it. The fix is one flag on`
            + ` ${k('Load')}:`)
          + side(STEP(4, 'Load.java'), [10, 12], STEP(5, 'Load.java'), [10, 14],
            'step 4', 'step 5: overtaken')
          + flow(`One small method sets it, called under the lock:`)
          + side(STEP(4), one(STEP(4), 'private V finishLoad'),
            STEP(5), meth(STEP(5), 'private void overtake'),
            'step 4: nothing here', 'step 5: overtake')
          + flow(`It is called from the places a key changes. The one write`
            + ` path, at its end:`)
          + side(STEP(4), span(STEP(4), 'if (node.expiresAt < earlier)',
            'return true;'), STEP(5), span(STEP(5),
            'if (node.expiresAt < earlier)', 'return true;'),
          'step 4: the end of write', 'step 5: a write overtakes')
          + flow(`The delete, before it even looks whether there is an entry:`
            + ` during a load there usually is none, and the load must still`
            + ` be marked:`)
          + side(STEP(4), meth(STEP(4), 'private V erase'),
            STEP(5), meth(STEP(5), 'private V erase'),
            'step 4: erase', 'step 5: a remove overtakes')
          + flow(`${k('clear')} marks every load, because it touches every`
            + ` key:`)
          + side(STEP(4), meth(STEP(4), 'public void clear'),
            STEP(5), meth(STEP(5), 'public void clear'),
            'step 4: clear', 'step 5: a clear overtakes them all')
          + flow(`And the funnel of unit five, so that any entry leaving, for`
            + ` any cause, marks a load of its key:`)
          + side(STEP(4), meth(STEP(4), 'private void exit'),
            STEP(5), meth(STEP(5), 'private void exit'),
            'step 4: exit', 'step 5: an exit overtakes')
          + p(`An honest note on that last line. In this stage no run reaches`
            + ` it on its own: an entry for a key that is being loaded exists`
            + ` only if a write put it there, and that write has already`
            + ` marked the load. It is in the finished cache, where later`
            + ` stages remove entries for reasons a write did not cause, so it`
            + ` is typed here.`)
          + flow(`Then ${k('finishLoad')} looks at the mark before it stores,`
            + ` and ${k('joinLoad')} refuses to join a load that is already`
            + ` marked:`)
          + side(STEP(4), [meth(STEP(4), 'private Load<V> joinLoad')[0],
            meth(STEP(4), 'private V finishLoad')[1]],
          STEP(5), [meth(STEP(5), 'private Load<V> joinLoad')[0],
            meth(STEP(5), 'private V finishLoad')[1]],
          'step 4: store whatever was loaded',
          'step 5: overtaken means do not store')
          + p(`Three details in that last pair. An overtaken load returns the`
            + ` value that is in the cache now if there is one, and its own`
            + ` loaded value if there is none: the caller asked for a value`
            + ` and gets the best one known, but the cache keeps nothing it`
            + ` cannot vouch for. A thread that misses after the overtake`
            + ` starts a fresh load, so two loads for one key can now exist`
            + ` for a moment, an old marked one and a new one. That is why`
            + ` ${k('loads.remove(key, load)')} now names the load: a finishing`
            + ` thread removes its own load and never the newer one.`)
          + stepRun(5)
          + p(`This is the second line the stage adds to the sheet, ${k('I11')}:`
            + ` a loaded value overtaken by a write is not stored.`)
          + check({
            q: `After the remove, the get returned the loaded value although`
              + ` the key had just been removed. Is that a bug?`,
            a: `It is a choice. The get started before the remove, and a get`
              + ` that had finished a moment earlier would have returned the`
              + ` same value: the caller cannot tell the two apart. What must`
              + ` not happen is the value being KEPT, where gets that start`
              + ` after the remove would find it. It is not kept.` })
          + check({
            q: `The mark is a boolean. ${k('compute')} in unit four solved the`
              + ` same kind of problem by comparing the value it had read. Why`
              + ` not compare here?`,
            a: `There is nothing to compare. The get saw a miss, and after a`
              + ` put and a remove the key is missing again: the same state,`
              + ` with two changes in between. The fourth case in the run is`
              + ` that one. A mark records that something happened, even if`
              + ` the state looks the same.` }) },

        { part: 'steptrace', title: 'Two overtaken loads, stepped',
          html:
          p(`Step through the finished cache. Capacity ${g(2)}, three threads`
            + ` and the main thread, a loader that waits on a latch. The boxes`
            + ` are the entries; under them is every load in flight, read from`
            + ` the cache's own audit.`)
          + stepper({
            id: 'st-loads',
            caption: 'Capacity two. Two loads, each overtaken; then a load that'
              + ' is not.',
            tracks: [{ label: 'the finished cache', stage: S, rec: R('trace.json'),
              by: 'lab/u07/drivers/Trace.java' }],
            predicts: {
              2: { about: 'thread B: get k', keys: '1|one|same|waits',
                q: 'Thread A is inside the loader for k. Thread B now gets k.'
                  + ' How many loader calls are there after this step?',
                a: 'One. B finds A\'s load in the map and waits for it.' },
              4: { about: 'the loader returns "load 1"', keys: 'written|put|newer',
                q: 'The loader returns "load 1". A put of k=written landed'
                  + ' while it ran. What do A and B get, and what does the'
                  + ' cache hold?',
                a: 'Both get "written", and the cache holds "written". The'
                  + ' load was marked by the put, so "load 1" is thrown away;'
                  + ' the get returns the value that is there now.' },
              6: { about: 'main: remove m', keys: 'null|nothing|none',
                q: 'Thread C is loading m, which is not in the cache. Main'
                  + ' calls remove(m). What does remove return, and does it'
                  + ' do anything?',
                a: 'It returns null: there is no entry. It still marks C\'s'
                  + ' load as overtaken, which is the whole point of calling'
                  + ' overtake before looking.' },
              7: { about: 'the loader returns "load 2"', keys: 'load 2|not|no',
                q: 'C\'s loader returns "load 2". What does C get, and is m'
                  + ' stored?',
                a: 'C gets "load 2": there is no newer value to give it. m is'
                  + ' not stored.' },
              8: { about: 'main: get m', keys: 'again|3|three|loads|a',
                q: 'Main now gets m. Is it a hit? And the cache is full: what'
                  + ' leaves?',
                a: 'A miss: nothing was kept. The loader is called a third'
                  + ' time, the value is stored this time, and a, the least'
                  + ' recently used, is evicted to make room.' },
            },
          })
          + say(`A put, a remove or a clear marks any load in flight for the`
            + ` key, and a marked load does not store what it read. On step`
            + ` four's cache the stale loaded value was stored in`
            + ` ${n('4', S, R('s5.txt'))} of four cases; with the mark, in`
            + ` ${n('0', S, R('s5.txt'))}.`,
          { from: 'measured', stage: S, run: R('s5.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 5
    {
      id: 'ownkey', kind: 'mechanism', covers: ['K07', 'F11', 'S2'],
      short: 'A loader that asks for its own key',
      nofig: 'one run of one thread, before and after, and five changed lines; the'
        + ' leader it turns on is drawn under "One load per key"',
      question: 'The loader calls the cache for the key it is loading. What'
        + ' happens?',
      parts: [
        p(`A loader is ordinary code and may use the cache: the value of an`
          + ` order is built from the customer, and the customer is cached. That`
          + ` is allowed, and it works, because the loader runs with the lock`
          + ` free. One case does not work: a loader that, directly or through`
          + ` other code, asks for the key it is in the middle of loading.`),
        { part: 'step6', title: 'Step 6: the leader is already running',
          html:
          predict({ id: 'p-s6a',
            q: `Step 5's cache. The loader for ${k('k')} calls`
              + ` ${k('cache.get("k")')}. The inner get misses and finds the`
              + ` load in the map. Is this thread the leader of that load? So`
              + ` what does ${k('finishLoad')} do?`,
            keys: 'leader|loader|again|loop|recurs|overflow',
            a: `It is the leader: the same thread made the load. So`
              + ` ${k('finishLoad')} does not wait, it runs the loader, which`
              + ` calls get, which runs the loader. It ends when the stack is`
              + ` full.` })
          + p(`If the inner get waited instead, the thread would wait for a`
            + ` future only it can fill: a deadlock with one thread. Neither is`
            + ` acceptable, and both are the caller's bug. The cache's job is`
            + ` to say so clearly. One more flag on ${k('Load')}, set when the`
            + ` leader enters the loader:`)
          + side(STEP(5, 'Load.java'), [10, 14], 'models/Load.java', [10, 15],
            'step 5', 'step 6: running')
          + side(STEP(5), [at(STEP(5), 'private V finishLoad'),
            at(STEP(5), 'value = loader.load(key);')],
          STEP(6), [at(STEP(6), 'private V finishLoad'),
            at(STEP(6), 'value = loader.load(key);')],
          'step 5: the leader loads', 'step 6: unless it is already loading')
          + predict({ id: 'p-s6b',
            q: `With the flag: the loader for ${k('k')} asks for ${k('k')}.`
              + ` How many times is the loader entered, and what does the`
              + ` OUTER get do?`,
            keys: '1|once|one|throw|fail',
            a: `Once. The inner get throws inside the loader, so to the outer`
              + ` get the loader has simply failed: it throws too, with the`
              + ` refusal as its cause.` })
          + predict({ id: 'p-s6c',
            q: `A loader for ${k('order')} asks the cache for`
              + ` ${k('customer')}, which is not cached either. Is that`
              + ` refused? What does the cache hold afterwards?`,
            keys: 'both|two|2|customer|no',
            a: `Not refused: it is a different key, with a load of its own.`
              + ` The inner get loads and stores ${k('customer')}, then the`
              + ` outer load stores ${k('order')}. The cache holds both.` })
          + stepRun(6)
          + p(`The refusal is thrown inside the loader, so it comes out of the`
            + ` loader like any other failure and takes step 4's path: the load`
            + ` is forgotten, the failure is counted, and the outer get throws`
            + ` with the reason as its cause. The last block of the run is the`
            + ` allowed case: a loader that asks for a different key loads it,`
            + ` inside its own load.`)
          + check({
            q: `One thread loads ${k('a')}, and its loader asks for ${k('b')}.`
              + ` A second thread loads ${k('b')}, and its loader asks for ${k('a')}.`
              + ` Does the flag catch that?`,
            a: `No. Each thread is a waiter on the other's load, not the leader`
              + ` of it, so each waits on a future the other will never fill.`
              + ` The flag only sees a thread meeting its own load. This case`
              + ` is not run in this stage. Catching it means recording, per`
              + ` thread, which load it waits for and walking that chain`
              + ` before waiting; the earlier prep's page on loading shows the`
              + ` runtime naming such a cycle.` })
          + say(`A loader may use the cache for other keys. For its own key the`
            + ` inner get is refused with an exception that names the key.`
            + ` Without the check the same call ended in a stack overflow and`
            + ` left a load registered for ever; with it, the loader was called`
            + ` ${n('1', S, R('s6.txt'))} time and`
            + ` ${n('1', S, R('s6.txt'))} failure was counted.`,
          { from: 'measured', stage: S, run: R('s6.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 6
    {
      id: 'absent', kind: 'mechanism', covers: ['K07', 'V7.02'],
      short: 'An absence, remembered',
      nofig: 'one run on a clock moved by hand, and a table of what the code'
        + ' answers; the entry it adds is an ordinary box in the stepper above',
      question: 'The loader finds nothing for a key. How often is it asked?',
      parts: [
        p(`A loader that returns ${k('null')} is saying "there is no such`
          + ` thing". So far the cache passes that on and stores nothing, since`
          + ` it has no value to store.`),
        { part: 'step7', title: 'Step 7: store the fact that there is nothing',
          html:
          predict({ id: 'p-s7a',
            q: `Step 6's cache. Requests keep arriving for ${k('ghost')}, a key`
              + ` that does not exist in the database. How many of them reach`
              + ` the database?`,
            keys: 'all|every|each',
            a: `All of them. A key that does not exist can never become a hit,`
              + ` so the cache never helps. Asking for keys that do not exist`
              + ` is the cheapest way to load a database through its cache.` })
          + p(`The answer "nothing" is itself worth keeping, for a while. This`
            + ` is ${t('negative caching')}. The cache stores an entry with no`
            + ` value and a flag that says so, and gives it a time to live of`
            + ` its own, short, because the thing may be created at any`
            + ` moment. The flag is one field on ${k('Node')},`
            + ` ${k('absent')}. The time is one option on ${k('CacheBuilder')}, and`
            + ` its default of zero means "do not remember":`)
          + side(STEP(6, 'CacheBuilder.java'),
            [at(STEP(6, 'CacheBuilder.java'), 'public CacheBuilder<K, V> loader'),
              at(STEP(6, 'CacheBuilder.java'), 'public Cache<K, V> build()')],
            STEP(7, 'CacheBuilder.java'),
            [at(STEP(7, 'CacheBuilder.java'), 'public CacheBuilder<K, V> loader'),
              at(STEP(7, 'CacheBuilder.java'), 'public Cache<K, V> build()')],
            'step 6', 'step 7: rememberAbsent')
          + flow(`${k('finishLoad')} makes the node for a null with that time`
            + ` and the flag, and stores it only if the option is on:`)
          + side(STEP(6), [at(STEP(6), 'Node<K, V> fresh = newNode(key, value,'
            + ' defaultTtl)', at(STEP(6), 'private V finishLoad')),
          meth(STEP(6), 'private V finishLoad')[1]],
          STEP(7), [at(STEP(7), 'Node<K, V> fresh = newNode(key, value, value'),
            meth(STEP(7), 'private V finishLoad')[1]],
          'step 6: a null is not stored', 'step 7: stored as an absence')
          + p(`${k('get')} needs no change at all: it finds the entry, counts`
            + ` a hit and returns its value, which is ${k('null')}. But three`
            + ` methods ask "is there a value?" by asking "is there an`
            + ` entry?", and those two questions are no longer the same. Each`
            + ` gets one more test. ${k('containsKey')}:`)
          + side(STEP(6), meth(STEP(6), 'public boolean containsKey'),
            STEP(7), meth(STEP(7), 'public boolean containsKey'),
            'step 6', 'step 7: an absence is not a key')
          + flow(`${k('putIfAbsent')}, which must go in over an absence:`)
          + side(STEP(6), meth(STEP(6), 'public V putIfAbsent'),
            STEP(7), meth(STEP(7), 'public V putIfAbsent'),
            'step 6', 'step 7')
          + flow(`${k('replace')}, which must not:`)
          + side(STEP(6), meth(STEP(6), 'public boolean replace'),
            STEP(7), meth(STEP(7), 'public boolean replace'),
            'step 6', 'step 7')
          + flow(`And ${k('write')} copies the flag when it updates an entry in`
            + ` place, so a put over an absence clears it and an absence over a`
            + ` value sets it:`)
          + side(STEP(6), span(STEP(6), 'weight += fresh.weight - node.weight;',
            '} else {'), STEP(7), span(STEP(7),
            'weight += fresh.weight - node.weight;', '} else {'),
          'step 6: an update', 'step 7: the flag follows the value')
          + predict({ id: 'p-s7b',
            q: `${k('rememberAbsent(10)')}. Three gets of ${k('ghost')}, then`
              + ` nine ticks pass, a get, one more tick, a get. How many loader`
              + ` calls after each of those three moments?`,
            keys: '1|2',
            a: `One, one, two. The first get loads and stores the absence. It`
              + ` lives ten ticks from then; at tick nine it is still there,`
              + ` at tick ten it has expired and the loader is asked again.` })
          + predict({ id: 'p-s7c',
            q: `The second get of ${k('ghost')} is answered from the remembered`
              + ` absence. Is it counted as a hit or as a miss?`,
            keys: 'hit',
            a: `A hit. The cache answered from what it holds and the loader was`
              + ` not asked, which is what a hit means, even though the answer`
              + ` is "nothing".` })
          + stepRun(7)
          + decisions({
            title: 'What this step decided',
            rows: [
              ['Is an absence remembered by default?',
                `no; ${k('rememberAbsent')} must be set`,
                `the block ${k('nothing new set')} in the run above`],
              ['Is a get of a remembered absence a hit or a miss?',
                `a hit: the cache answered without the loader`,
                `${k('hits 2, misses 1')} in the run above`],
              ['Does containsKey say true for it?',
                `no, and ${k('replace')} refuses it`,
                `the line beginning ${k('containsKey ghost')}`],
              ['Does it count in size?',
                `yes: it is an entry, and it takes a place`,
                `${k('size 1')} in the run above; the next section runs it`
                + ` against a capacity of two`],
              ['Does a put clear it?',
                `yes: ${k('putIfAbsent')} goes in and the key then exists`,
                `the line beginning ${k('putIfAbsent ghost=real')}`],
            ],
            where: `How these are asked for in a round belongs to the rounds, not`
              + ` here. This is what the code answers when asked.` })
          + check({
            q: `Why does an absence get its own time to live and not the`
              + ` cache's default?`,
            a: `The two are wrong in different ways. A stale value is an old`
              + ` answer. A stale absence says "no such user" about a user who`
              + ` signed up a minute ago. So an absence is normally kept for`
              + ` much less time than a value. The run in the next section`
              + ` keeps values for a hundred ticks and an absence for ten.` })
          + check({
            q: `What does remembering absences cost, and who can make it cost`
              + ` more?`,
            a: `One entry per key that does not exist, and each takes a place a`
              + ` real value could have had. Someone who asks for a million`
              + ` keys that do not exist fills the cache with absences and`
              + ` pushes the real entries out. The short time to live bounds`
              + ` it; a filter in front of the cache that knows which keys can`
              + ` exist removes it. That filter is not built here.` })
          + say(`With rememberAbsent set, a null from the loader is stored as an`
            + ` entry with no value and its own short time to live. Three gets`
            + ` of a key that does not exist called the loader`
            + ` ${n('3', S, R('s7.txt'))} times before and`
            + ` ${n('1', S, R('s7.txt'))} time after, and it was asked again`
            + ` once the time had passed.`,
          { from: 'measured', stage: S, run: R('s7.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 7
    {
      id: 'together', kind: 'mechanism', covers: ['K07', 'V7.01', 'V7.02', 'V7.03'],
      short: 'The loader against the earlier concerns',
      question: 'What does a loaded value do to the budget, to expiry and to the'
        + ' listener?',
      parts: [
        p(`The loader was grown on a cache that already has expiry, a lock, a`
          + ` listener and a byte budget. Each of those now meets it. The lock`
          + ` and the threads are step two, step three and step five. The rest is run here, on the`
          + ` finished cache.`),
        figGet,
        { part: 'budget', title: 'A loaded value that cannot be kept',
          html:
          p(`Unit six gave the cache a budget and one rule: decide, then`
            + ` mutate, so a refused write changes nothing. A loaded value goes`
            + ` through the same ${k('write')}.`)
          + predict({ id: 'p-budget',
            q: `A budget of ${g(10)}; a value weighs its length. The loader`
              + ` returns a value of ${g(26)} characters. What does the caller get,`
              + ` and what does the cache hold afterwards?`,
            keys: 'value|26|same|nothing|unchanged|before',
            a: `The caller gets the value: it asked, and the loader answered.`
              + ` The cache holds exactly what it held before. The write is`
              + ` refused and counted, nothing is evicted for a value that`
              + ` could never fit, and the next get of that key loads again.` })
          + run({ stage: S, file: R('budget.txt'),
            by: 'lab/u07/drivers/Budget.java' })
          + check({
            q: `${k('loads counted 3')} and ${k('refused 2')}. What would you`
              + ` watch for in production with those two numbers?`,
            a: `A key whose value is too heavy is loaded on every single get:`
              + ` the cache gives it no help at all, and nothing fails. Refused`
              + ` writes that keep rising beside loads that keep rising is how`
              + ` that shows. The fix is outside the cache: a bigger budget,`
              + ` or do not send that key through it.` }) },

        { part: 'expiry', title: 'A loaded value expires; an absence is an entry',
          html:
          p(`A loaded value gets the cache's default time to live. A remembered`
            + ` absence gets its own. And because an absence is an ordinary`
            + ` entry, everything the cache does to entries it does to`
            + ` absences.`)
          + predict({ id: 'p-expiry0',
            q: `Values live ${g(100)} ticks, an absence is remembered for`
              + ` ${g(10)}. Get ${k('ghost')}, which does not exist, and`
              + ` ${k('there')}, which does. Ten ticks pass. Get both again.`
              + ` How many loader calls in all?`,
            keys: '3|three',
            a: `Three. Both are loaded at the start. After ten ticks the`
              + ` absence has expired and is asked again; the value has ninety`
              + ` ticks left and is a hit.` })
          + predict({ id: 'p-expiry',
            q: `Capacity ${g(2)}, absences remembered, a listener. Two gets of`
              + ` keys that do not exist, then ${k('put("a", "1")')}. What does`
              + ` the listener hear?`,
            keys: 'EVICTED|evict|null|g1',
            a: `${k('EVICTED g1=null')}. The two absences filled the cache, and`
              + ` the put evicted the older one. The listener is told, with a`
              + ` value of ${k('null')}.` })
          + run({ stage: S, file: R('expiry.txt'),
            by: 'lab/u07/drivers/Expiry.java' })
          + p(`So a listener written in unit five can now be handed a`
            + ` ${k('null')} value, for any cause. A listener that closes the`
            + ` value it is given must check first. That follows from "an`
            + ` absence is an entry", and it is the price of not giving`
            + ` absences a structure of their own.`) },

        { part: 'ahead', title: 'What is not built: loading ahead',
          html:
          p(`Everything on this page loads on a miss: somebody waits. Three`
            + ` refinements load before anyone has to wait. Refresh ahead`
            + ` reloads an entry shortly before it expires, while still serving`
            + ` the old value. An early recompute by chance lets one request,`
            + ` picked at random and more likely as the deadline nears, reload`
            + ` early, so that a popular key never expires for everyone at`
            + ` once. A bulk load fetches many keys in one call to the source.`
            + ` None of the three is in this stage; all three plug in at the`
            + ` same two places, the loader and the map of loads. They are`
            + ` built and measured in the earlier prep:`
            + ` ${c3('u39', 'ahead', 'loading ahead')}.`)
          + say(`Refresh after a duration from the backing store appears in the`
            + ` newer question-bank rows as a bonus on one configurable-cache`
            + ` brief. It is told here and not built.`,
          { from: 'sourced', source: 'research/DELTA.md' }) },
      ],
    },

    // ------------------------------------------------------------------ 8
    {
      id: 'result', kind: 'result', covers: ['K07', 'V7.01', 'V7.02'],
      short: 'The stage\'s files',
      nofig: 'the section is the finished files themselves, each shown whole with'
        + ' its notes; the drawings of what they hold are in the steps above',
      question: 'What do you hand over?',
      parts: [
        p(`Step 7 is the product. In the folders a reviewer expects it is one new`
          + ` model, one new interface in ${k('strategies/')}, one new entry`
          + ` file, and changes to ${k('Node')}, ${k('CacheStats')},`
          + ` ${k('Audit')}, ${k('CacheBuilder')}, ${k('Cache')} and`
          + ` ${k('Main')}. Typed in this order: the loader, the load, the three`
          + ` small model changes, the cache's builder, the cache, the entry`
          + ` files. Nothing in them is new; each line came out of a step`
          + ` above.`),
        run({ stage: S, file: R('same.txt'), by: 'lab/u07/run-all.sh' }),
        defend({
          lead: ` Seven things have been decided. Say each one aloud, with its`
            + ` reason, as you would to someone who asked "why?":`,
          items: [
            `Why ${k('get')} itself loads, and the loader is not a class`
              + ` wrapped around the cache.`,
            `Why the loader is called with the lock released.`,
            `Why the load is registered in the same hold of the lock that saw`
              + ` the miss.`,
            `Why a failed load is told to every waiter and remembered by`
              + ` nobody.`,
            `Why a put or a remove marks a load, and what an overtaken load`
              + ` returns.`,
            `Why a loader that asks for its own key gets an exception.`,
            `Why an absence is an entry, with a time of its own, and off by`
              + ` default.`,
          ],
        }),
        fileBench({ stage: S, file: 'strategies/Loader.java', notes: [
          { lines: L('strategies/Loader.java', 'public interface Loader',
            'V load(K key)'),
            text: `Step 1. The only thing the cache knows about where values`
              + ` come from.` },
        ] }),
        flow(`The load in flight, with the two flags that step 5 and step 6 added.`),
        fileBench({ stage: S, file: 'models/Load.java', notes: [
          { lines: L('models/Load.java', 'Thread leader'),
            text: `Step 3. Whoever makes the load runs the loader.` },
          { lines: L('models/Load.java', 'boolean running'),
            text: `Step 6. Read and written by the leader only.` },
          { lines: L('models/Load.java', 'the key was written', 'overtaken;'),
            text: `Step 5. Read and written under the cache's lock.` },
          { lines: L('models/Load.java', 'public void fail',
            'completeExceptionally'),
            text: `Step 4.` },
          { lines: L('models/Load.java', 'public V await', 'e.getCause()'),
            text: `Step 3 and step 4. A waiter gets the value, or the loader's own`
              + ` exception as the cause.` },
        ] }),
        flow(`Three models gain a field or two. The entry gains the flag of`
          + ` step 7:`),
        fileBench({ stage: S, file: 'models/Node.java', notes: [
          { lines: L('models/Node.java', 'boolean absent'),
            text: `Step 7. An entry with this set has a ${k('null')} value.` },
        ] }),
        flow(`The counters gain the two of step 4:`),
        fileBench({ stage: S, file: 'models/CacheStats.java', notes: [
          { lines: L('models/CacheStats.java', 'public long loads',
            'public long loadFailures'),
            text: `Step 4. A load that returned, and a load that threw.` },
        ] }),
        flow(`And the sheet's view of the inside gains the keys being loaded:`),
        fileBench({ stage: S, file: 'models/Audit.java', notes: [
          { lines: L('models/Audit.java', 'Set<K> loading'),
            text: `Step 3. Read by the stepper's recording and by the runs.` },
        ] }),
        flow(`The cache's builder takes the loader and the time for an`
          + ` absence, each with a default that changes nothing.`),
        fileBench({ stage: S, file: 'services/CacheBuilder.java', notes: [
          { lines: L('services/CacheBuilder.java', 'Loader<K, V> loader;',
            'long negativeTtl;'),
            text: `No loader: a miss is null. Zero: an absence is not`
              + ` remembered.` },
          { lines: L('services/CacheBuilder.java',
            'public CacheBuilder<K, V> loader', 'this.negativeTtl = ttl;'),
            text: `Step 1 and step 7.` },
        ] }),
        flow(`Then the cache. Say each method's cost before you type it:`),
        table(['the method', 'its cost', 'why'], [
          [`${k('get')}, a hit`, 'constant', 'as before: one lookup, one move in'
            + ' the rule\'s order'],
          [`${k('get')}, a miss with a loader`, 'constant, plus the loader',
            'one lookup in each of two maps under the lock; the loader\'s own'
            + ' time is the caller\'s and is spent with the lock free'],
          [k('joinLoad'), 'constant', 'one lookup in the map of loads, at most'
            + ' one insert'],
          [k('overtake'), 'constant', 'one lookup and one flag; it is paid by'
            + ' every write, remove and exit, with or without a loader'],
          [`${k('finishLoad')}, the leader`, 'the loader, then what a put costs',
            'one removal from the map of loads and one call to write, which'
            + ' may evict'],
          [`${k('finishLoad')}, a waiter`, 'constant work, and a wait',
            'no lock is held while it sleeps'],
          [k('clear'), 'linear in the entries plus the loads in flight',
            'it marks every load before it removes every entry'],
        ]),
        p(`Its changed lines are marked from the recorded diff against unit`
          + ` six's stage; click a changed line to see what stood there. Four`
          + ` lines of the earlier cache were rewritten: the end of ${k('get')}`
          + ` and the three tests of step 7. Everything else is added.`),
        fileBench({ stage: S, file: C, notes: [
          { lines: L(C, 'private final Loader<K, V> loader;',
            'Map<K, Load<V>> loads'),
            text: `Step 1's loader, step 7's time for an absence, step 3's`
              + ` loads in flight.` },
          { lines: L(C, 'Load<V> load;'),
            text: `Step 3. Set under the lock, used after it.` },
          { lines: L(C, 'if (loader == null) return null;',
            'load = joinLoad(key);'),
            text: `Step 1's neutral default, then step 3: registered in the`
              + ` hold that saw the miss.` },
          { lines: L(C, 'return finishLoad(key, load);'),
            text: `Step 2: after the unlock. This line was ${k('return null')}.` },
          { lines: L(C, 'return node != null && !node.absent;'),
            text: `Step 7.` },
          { lines: L(C, 'if (node != null && !node.absent) return node.value;'),
            text: `Step 7.` },
          { lines: L(C, 'if (node == null || node.absent) return false;'),
            text: `Step 7.` },
          { lines: L(C, 'node.absent = fresh.absent;'),
            text: `Step 7: the flag follows the value on an update.` },
          { lines: L(C, 'if (node.expiresAt < earlier) heap.add(node);',
            'overtake(key);'),
            text: `Step 5: every write, through the one write path.` },
          { lines: M(C, 'private V erase'),
            text: `Step 5: marked before the lookup, entry or no entry.` },
          { lines: L(C, 'for (Load<V> load : loads.values())'),
            text: `Step 5.` },
          { lines: L(C, 'overtake(node.key);'),
            text: `Step 5, in the funnel. No run in this stage reaches it`
              + ` alone.` },
          { lines: M(C, 'private Load<V> joinLoad'),
            text: `Step 3; the second half of the test is step 5. Called with`
              + ` the lock held.` },
          { lines: M(C, 'private void overtake'),
            text: `Step 5. Called with the lock held.` },
          { lines: L(C, 'if (load.leader != Thread.currentThread())',
            'load.running = true;'),
            text: `Step 3: a waiter leaves here. Step 6: a leader that is`
              + ` already in the loader is refused.` },
          { lines: L(C, '} catch (Exception failure) {',
            'throw new IllegalStateException("load failed: "'),
            text: `Step 4: forget, count, wake the waiters, throw.` },
          { lines: L(C, 'Node<K, V> fresh = newNode(key, value, value == null',
            'fresh.absent = value == null;'),
            text: `Step 2 made the node before the lock; step 7 chose its`
              + ` time.` },
          { lines: [at(C, 'loads.remove(key, load);',
            at(C, 'fresh.absent = value == null;')),
            at(C, 'load.complete(value);')].join('-'),
            text: `One hold of the lock: forget the load, then either take the`
              + ` newer value (step 5) or store (step 2 and step 7). The waiters`
              + ` are woken after the unlock.` },
          { lines: L(C, 'audit.loading.addAll'),
            text: `For the sheet.` },
        ] }),
        pointedAt(S, [
          'RulesMain.java', 'ExpiryMain.java', 'ThreadsMain.java',
          'ExitsMain.java', 'BytesMain.java',
          'models/NodeList.java', 'models/Clock.java',
          'models/ManualClock.java', 'models/ExpiryHeap.java',
          'models/RemovalCause.java', 'models/RemovalEvent.java',
          'strategies/EvictionPolicy.java', 'strategies/LruPolicy.java',
          'strategies/FifoPolicy.java', 'strategies/LfuPolicy.java',
          'strategies/ClockPolicy.java', 'strategies/Policies.java',
          'strategies/ExpiryPolicy.java', 'strategies/ExpireAfterWrite.java',
          'strategies/ExpireAfterAccess.java', 'strategies/RemovalListener.java',
          'strategies/Weigher.java',
        ].map(file => ({ file, why: 'as unit six left it, byte for byte' }))),
        flow(`This concern's own entry file. It is the demo you would run for an`
          + ` interviewer: a miss that loads, eight threads on one key, a`
          + ` failure, an absence, a write during a load.`),
        fileBench({ stage: S, file: 'LoadingMain.java', notes: [
          { lines: L('LoadingMain.java', 'AtomicInteger slowCalls',
            'release.countDown();'),
            text: `The loader waits on a latch until the threads are parked, so`
              + ` the eight really do overlap.` },
          { lines: L('LoadingMain.java', 'throw new java.io.IOException'),
            text: `A checked exception: the loader may throw anything.` },
          { lines: L('LoadingMain.java', '.rememberAbsent(10)'),
            text: `Step 7.` },
          { lines: L('LoadingMain.java',
            'self.get(0).put(key, "written during the load");'),
            text: `The put happens inside the loader, so it is during the load`
              + ` by construction, on one thread.` },
        ] }),
        flow(`Run it and it prints one block for each of those:`),
        run({ stage: S, file: R('loading.txt'), by: 'LoadingMain.java' }),
        flow(`${k('Main')} gains one requirement and two lines of ledger. Its`
          + ` demo is the core demo and does not change.`),
        fileBench({ stage: S, file: 'Main.java', notes: [
          { lines: L('Main.java', '11. A miss can load'),
            text: `Requirement eleven.` },
          { lines: L('Main.java', 'one load in flight for one key'),
            text: `One model, added by this stage.` },
          { lines: L('Main.java', 'where a value comes from on a miss'),
            text: `One interface.` },
        ] }),
        flow(`It prints what it printed in stage 1:`),
        run({ stage: S, file: R('main.txt'), by: 'Main.java' }),
        p(`And the entry files of the five earlier concerns were run on this`
          + ` stage. No loader is set in any of them, so a miss is still`
          + ` ${k('null')} and nothing is loaded:`),
        run({ stage: S, file: R('tower.txt'), by: 'lab/u07/run-all.sh' }),
      ],
    },

    // ------------------------------------------------------------------ 9
    {
      id: 'sheet', kind: 'result', covers: ['K07', 'F10', 'F11'],
      short: 'The sheet, grown',
      nofig: 'the section is two runs and the files that made them; the window'
        + ' they talk about is the timeline drawn under "The loader against the'
        + ' earlier concerns"',
      question: 'What can still go wrong between the miss and the load, and what'
        + ' catches it?',
      parts: [
        p(`This stage adds two lines to the sheet. ${k('I10')}: at most one`
          + ` load in flight per key. ${k('I11')}: a loaded value overtaken by a`
          + ` write is not stored. Neither can be read off one audit of a`
          + ` resting cache, which is all the sheet's file looks at: when`
          + ` nothing is running, no load is in flight and nothing is being`
          + ` overtaken. So the sheet's file is unit six's, unchanged, and the`
          + ` two lines are held by runs that force the moment: step 3's and`
          + ` ${k('LoadingMain')} for ${k('I10')}, step 5's, the stepper's`
          + ` recording and the wrong version below for ${k('I11')}.`),
        { part: 'wrong', title: 'A wrong version: the load registered a moment'
          + ' later',
          html:
          p(`A mistake that is easy to make in step 3, and reads as tidy.`
            + ` ${k('get')} sees the miss and releases the lock, as in step 2.`
            + ` Then, "now that we know we need to load", it takes the lock`
            + ` again to register the load. Every run from step 3 to step 7 passes on`
            + ` it.`)
          + side('lab/u07/wrong/Cache.java',
            meth('lab/u07/wrong/Cache.java', 'public V get(K key)'),
            C, meth(C, 'public V get(K key)'),
            'wrong: the miss in one hold, the load in another',
            'the finished get: one hold')
          + p(`Between the two holds the lock is free, and one piece of code is`
            + ` guaranteed to run exactly there: ${k('afterUnlock')}, which`
            + ` calls unit five's listener. Take a listener that writes an`
            + ` expired key back, which is an ordinary thing to write.`)
          + predict({ id: 'p-wrong',
            q: `${k('k')} has expired. A get of ${k('k')} meets it: the entry`
              + ` leaves as ${k('EXPIRED')}, the get sees a miss and unlocks.`
              + ` The listener puts ${k('k')} back. THEN the wrong version`
              + ` registers its load and calls the loader. Is that load ever`
              + ` marked as overtaken?`,
            keys: 'no|never|not',
            a: `No. The put came before the load existed, so there was nothing`
              + ` to mark. The load finishes unmarked and stores its value over`
              + ` the put. In the finished get the load is registered before`
              + ` the unlock, so the same put finds it and marks it.` })
          + run({ stage: S, file: R('wrong.txt'),
            by: 'lab/u07/drivers/WrongRun.java' })
          + p(`The write that came after the miss was lost: ${k('I11')} broken,`
            + ` with one thread and no timing. What this run does not show: the`
            + ` same gap also lets a second thread, paused between its miss`
            + ` and its registration, start a load for a key that a first`
            + ` thread has meanwhile loaded and stored. That needs a thread`
            + ` stopped at a line the cache gives no hook for, and it is not`
            + ` run here.`)
          + check({
            q: `Say the rule in one sentence, as you would in the room.`,
            a: `"Seeing the miss and registering the load are one hold of the`
              + ` lock, so that from the moment a get has decided to load,`
              + ` every write of that key can find the load and mark it."` }) },

        { part: 'oracle', title: 'The oracle, with a loader',
          html:
          p(`The oracle grows by four small changes. Both of its bigger runs`
            + ` now build the cache with a loader, a pure function of the key,`
            + ` so that a get can no longer return ${k('null')}: it must return`
            + ` the last value written, or what the loader gives for that`
            + ` key.`)
          + fileBench({ stage: S, file: 'lab/oracle/RandomOps.java', notes: [
            { lines: M('lab/oracle/RandomOps.java',
              'private static Integer loaded'),
              text: `New: the loader. Negative, so it can never be mistaken`
                + ` for a value the oracle wrote.` },
            { lines: L('lab/oracle/RandomOps.java',
              'boolean right = got != null && (got.equals(want)',
              '|| got.equals(loaded(key)));'),
              text: `Changed: a get is right if it gives the last write or the`
                + ` loaded value, and never null.` },
          ] })
          + flow(`Six seeds, on every run:`)
          + run({ stage: S, file: R('oracle.txt'),
            by: 'lab/oracle/RandomOps.java' })
          + p(`What this does not show. The oracle's loader never fails, never`
            + ` returns null and is never slow, and its single-threaded run`
            + ` cannot overtake a load. Its threaded run can, but it only`
            + ` checks the sheet once the threads have stopped. So the oracle`
            + ` says that loading did not break the eight earlier lines of the`
            + ` sheet. The two new lines rest on the forced runs named`
            + ` above.`) },
      ],
    },

    // ------------------------------------------------------------------ 10
    {
      id: 'names', kind: 'result', covers: ['K07'],
      short: 'Patterns and principles',
      nofig: 'a table of names against code already drawn above',
      question: 'Which patterns and principles does this stage use?',
      parts: [
        p(`"Which patterns did you use, and why?" Each name below has code behind`
          + ` it in this stage, and each was built before it was named.`),
        table(['name', 'where in the code', 'the line to say', 'what it bought here',
          'where it would be wrong'], [
          [`${t('read-through', 'Read-through')} (the cache as a proxy for the`
            + ` source)`,
            `${k('Cache.get')} with a ${k('Loader')}`,
            `"The caller asks the cache and only the cache. On a miss the cache`
            + ` fetches the value itself, so the load-and-store rule lives in`
            + ` one place."`,
            `${n('3', S, R('s1.txt'))} gets of one key,`
            + ` ${n('1', S, R('s1.txt'))} loader call, and no caller carries`
            + ` the four lines`,
            `when callers load in different ways for the same key, or must see`
            + ` the miss itself. Then the caller loads and the cache stays`
            + ` passive`],
          [`Strategy`,
            `${k('Loader')}: one method, handed to ${k('CacheBuilder')}`,
            `"The cache does not know where values come from. It is handed a`
            + ` function from a key to a value."`,
            `every loader in the runs is one lambda; a slow one, a failing one`
            + ` and one that returns nothing needed no change to the cache`,
            `when there is one source for ever and it is cheap: then an`
            + ` interface is a layer with nothing behind it`],
          [`Single flight (a future shared per key)`,
            `${k('Cache.loads')}, ${k('joinLoad')}, ${k('Load')}`,
            `"A miss registers a load for its key under the lock. Everyone else`
            + ` who misses that key waits on the same future."`,
            `${n('8', S, R('s3.txt'))} loader calls became`
            + ` ${n('1', S, R('s3.txt'))}`,
            `when each caller needs its own fresh read, or when waiting on`
            + ` someone else's slow call is worse than making your own`],
          [`Open call (no caller's code under the lock)`,
            `${k('get')} unlocks before ${k('finishLoad')} calls the loader`,
            `"Anything the caller wrote runs with the lock released: the`
            + ` loader, the weigher, the listener."`,
            `a reader of another key was answered while the load ran, instead`
            + ` of parked behind it`,
            `it is never wrong; it has a price, which is the window step 5 had`
            + ` to close`],
          [`Optimistic check`,
            `${k('Load.overtaken')}, set by ${k('overtake')}, read in`
            + ` ${k('finishLoad')}`,
            `"The load runs without the lock and checks, before it stores,`
            + ` whether the key was touched meanwhile."`,
            `the stale value was stored in ${n('4', S, R('s5.txt'))} of four`
            + ` cases before and ${n('0', S, R('s5.txt'))} after`,
            `when the key is written all the time: every load is then thrown`
            + ` away, and holding a lock per key for the load would waste`
            + ` less`],
          [`Dependency inversion`,
            `${k('Cache')} depends on ${k('Loader')}, not on a database`,
            `"The cache names an interface it owns, and the database code`
            + ` implements it. That is why every run here loads from a`
            + ` lambda."`,
            `${n('12', S, R('grade-reference.txt'))} grader checks and no`
            + ` database`,
            `nowhere in a cache; it would be noise in a script with one`
            + ` caller`],
          [`Open/closed`,
            `four lines of the earlier ${k('Cache')} rewritten; the rest of the`
            + ` stage is added`,
            `"Loading was added by a new section and a new model. The write`
            + ` path, the funnel and the rule were not reshaped."`,
            `${n('5', S, R('tower.txt'))} earlier entry files print what they`
            + ` printed`,
            `as a goal in itself: step 7 had to change three old tests, and`
            + ` pretending otherwise would have hidden a real change in`
            + ` meaning`],
          [`Builder`,
            `${k('CacheBuilder.loader')}, ${k('rememberAbsent')}`,
            `"A new option is one field and one method, with a default that`
            + ` changes nothing."`,
            `the two defaults are why the tower's check above passes`,
            `for a class with two options`],
        ]),
        p(`Three names an interviewer may offer that this code does NOT have. A`
          + ` Decorator, a ${k('LoadingCache')} class wrapped around the cache:`
          + ` the miss and the registration of the load must be one hold of`
          + ` the cache's lock, and a wrapper cannot reach that lock; the wrong`
          + ` version above is what a wrapper would amount to. Lazy`
          + ` initialisation with double-checked locking: there is no second`
          + ` unlocked check here, the one check is under the lock. And a lock`
          + ` per key: nothing is locked while the loader runs; the waiters`
          + ` sleep on a future, not on a lock.`),
      ],
    },

    // ------------------------------------------------------------------ 11
    {
      id: 'rebuild', kind: 'practice', covers: ['K07', 'V7.01', 'V7.02'],
      short: 'Rebuild it, then absorb a request',
      nofig: 'two drills: the reader produces the code, so nothing is drawn for'
        + ' them',
      question: 'Can you grow the loading get on your own cache, and hand back a'
        + ' future from it?',
      parts: [
        ladder([
          { name: 'Read', text: ' the seven steps above, each with its run.' },
          { name: 'Fill in', text: ' the eight lines of finishLoad that decide'
            + ' who loads and what is stored.' },
          { name: 'Cold', text: ' the whole stage from unit six\'s; then one'
            + ' request nobody told you about, in fifteen minutes.' },
        ]),
        p(`First the lines that carry the unit. Eight are blank.`),
        completion({ stage: S, file: C,
          from: meth(C, 'private V finishLoad')[0],
          to: meth(C, 'private V finishLoad')[1],
          blank: [
            at(C, 'if (load.leader != Thread.currentThread())'),
            at(C, 'load.running = true;'),
            at(C, 'load.fail(failure);'),
            at(C, 'loads.remove(key, load);', at(C, 'Node<K, V> fresh = newNode('
              + 'key, value, value == null')),
            at(C, 'if (load.overtaken) {'),
            at(C, 'if (newer != null) value = newer.value;'),
            at(C, 'write(fresh);', at(C, 'if (load.overtaken) {')),
            at(C, 'load.complete(value);'),
          ],
          hint: 'A waiter waits. The leader marks itself. A failure wakes the'
            + ' others. Forget the load; overtaken? take the newer; else store.'
            + ' Wake the others.' }),
        p(`Then the rebuild. A follow-up reaches this stage; a round does not`
          + ` open here. So you start from unit six's stage: copy its`
          + ` ${k('models/')}, ${k('services/')}, ${k('strategies/')} and`
          + ` ${k('Main.java')} into ${k('prep/drills/u07')} and grow it. The`
          + ` path is the one you read:`),
        steps([
          `${k('Loader')}; the field and the method on ${k('CacheBuilder')};`
            + ` ${k('get')} calls it on a miss.`,
          `Out from under the lock: ${k('get')} ends in`
            + ` ${k('return finishLoad(...)')}.`,
          `${k('Load')} with a leader and a future; the map ${k('loads')};`
            + ` ${k('joinLoad')} under the lock; a waiter returns`
            + ` ${k('load.await()')}.`,
          `The ${k('catch')}: forget, count, ${k('fail')}, throw.`
            + ` ${k('loads')} and ${k('loadFailures')} on ${k('CacheStats')}.`,
          `${k('overtaken')}; ${k('overtake')} from ${k('write')}, ${k('erase')},`
            + ` ${k('clear')} and ${k('exit')}; the test before storing; the`
            + ` second half of ${k('joinLoad')}'s test.`,
          `${k('running')}, and the refusal.`,
          `${k('rememberAbsent')}; ${k('Node.absent')}; the three tests; the`
            + ` line in ${k('write')}.`,
        ]),
        cold({
          minutes: 20, stage: S, grader: 'lab/u07/drill/grade.sh',
          prompt: `Starting from a copy of unit six's stage in`
            + ` ${k('prep/drills/u07')}: a get that loads, one load per key, a`
            + ` failure told to everyone, a load overtaken by a write not`
            + ` stored, an absence remembered. No notes, no page.`,
          print: [
            'You have a working cache: a rule, expiry, one lock, a listener,'
              + ' a budget.',
            'A caller can hand CacheBuilder a loader: strategies.Loader<K, V>'
              + ' with V load(K key) throws Exception. On a miss, get calls it,'
              + ' stores what it returns as a put would, and returns it. With'
              + ' no loader a miss is null, as before.',
            'The loader is never called while the cache holds its lock.',
            'However many threads miss the same key at once, the loader is'
              + ' called once and they all get its answer.',
            'If the loader throws, every thread asking for that key gets an'
              + ' IllegalStateException whose cause is the loader\'s exception.'
              + ' Nothing is stored, stats().loadFailures goes up, and the next'
              + ' get asks the loader again. stats().loads counts loads that'
              + ' returned.',
            'If the key is put while its load runs, the put wins: the get'
              + ' returns the put value and the cache holds it. If the key is'
              + ' removed, or the cache cleared, while its load runs, the'
              + ' loaded value is returned and not stored. "While its load'
              + ' runs" starts the moment the get has seen the miss.',
            'A loader that asks the cache for the key it is loading gets an'
              + ' exception, not a stack overflow. Asking for another key'
              + ' works.',
            'A loaded value heavier than the whole budget is returned and not'
              + ' kept.',
            'CacheBuilder.rememberAbsent(ttl): a null from the loader is'
              + ' remembered for that long. get returns null without asking'
              + ' again; containsKey is false. Without it every get asks.',
          ],
        }),
        p(`Run the grader from this stage's folder,`
          + ` ${k('prep/code/stages/stage-07-loading')}. It reads your folder`
          + ` through the cache's builder and public methods only. This is what`
          + ` it prints for the finished files of this stage:`),
        run({ stage: S, file: R('grade-reference.txt'),
          by: 'lab/u07/drill/grade.sh' }),
        p(`The last check is the run that broke the wrong version above: a`
          + ` listener writes a key back as the get that met it expired`
          + ` releases the lock. The grader cannot see WHERE you register the`
          + ` load, only whether a write in that gap is lost. It also cannot`
          + ` see a loader called under some other lock of your own. And where`
          + ` a check waits for something that should happen, it waits a few`
          + ` seconds before it gives up on a cache that fails it.`),
        { part: 'absorb', title: 'Fifteen minutes: do not make me wait',
          html:
          p(`The round's version of this unit is one request, late, with the`
            + ` clock running: "my thread must not block on a miss. Give me a`
            + ` get that returns at once with something I can wait on later."`
            + ` That something is a future, the same kind of box ${k('Load')}`
            + ` already holds. The request is small if you see what you`
            + ` already have: a get that many callers can share.`)
          + say(`A get that returns a future is this preparation's own choice of`
            + ` request for this stage; the question bank asks for the loader`
            + ` and for the stampede, not for this by name.`,
          { from: 'kit practice' })
          + cold({
            minutes: 15, stage: S, grader: 'lab/u07/drill/absorb.sh',
            prompt: `Add ${k('getAsync')} to ${k('services/Cache.java')} in`
              + ` ${k('prep/drills/u07')}, or in a copy of this stage's files.`
              + ` Say aloud, before you type, which files you will touch and`
              + ` which you will not.`,
            print: [
              'CompletableFuture<V> getAsync(K key) on Cache.',
              'A hit: the future is already complete, with the value.',
              'A miss: getAsync returns at once. The loader runs on some other'
                + ' thread, never on the caller\'s. The future completes with'
                + ' the loaded value.',
              'Many getAsync calls and plain gets for the same missing key, at'
                + ' the same time: one loader call, and every one of them gets'
                + ' the same value.',
              'If the loader throws, the future fails. The next getAsync asks'
                + ' again.',
              'With no loader, a miss completes with null.',
            ],
          })
          + p(`Before you start, the grader says this about the stage as it`
            + ` stands, with no such method in it. The last line is the lab's`
            + ` own: it records that the grader did refuse.`)
          + run({ stage: S, file: R('absorb-before.txt'),
            by: 'lab/u07/drill/absorb.sh' })
          + p(`And this about a reference answer, which is in the stage's lab`
            + ` and not on this page:`)
          + run({ stage: S, file: R('absorb-reference.txt'),
            by: 'lab/u07/drill/absorb.sh' })
          + check({
            q: `AFTER your attempt: which files did you touch? Did you write a`
              + ` second single flight? And what does your answer cost?`,
            a: `One file, one method. The shortest answer writes no new`
              + ` machinery: a hit returns a completed future, and a miss hands`
              + ` an ordinary ${k('get')} to another thread and returns the`
              + ` future of that. Every such get joins the one load in flight,`
              + ` so the "one loader call" line is the code you already had.`
              + ` The cost: each waiting future holds a thread of the shared`
              + ` pool asleep until the load ends, so a thousand callers of one`
              + ` slow key ask for a thousand sleeping threads. The stronger`
              + ` answer hands out a future tied to the ${k('Load')} itself, so`
              + ` waiting holds no thread; that needs the load to be started`
              + ` by a thread that is not the caller, which ${k('Load.leader')}`
              + ` as written does not allow. Say that limit aloud.` })
          + p(`A whole cache built on futures, and what it changes, is in the`
            + ` earlier prep:`
            + ` ${c3('u29', 'loading', 'loading a value nobody has yet')}.`) },
      ],
    },
  ],

  card: {
    one: 'A miss registers a Load for its key under the lock, unlocks, and the'
      + ' thread that registered it calls the loader. Everyone else waits on the'
      + ' Load. A write or a remove marks it, and a marked load is not stored.',
    say: '"On a miss the cache loads the value itself. The loader runs with the'
      + ' lock released, and one load runs per key however many threads ask: the'
      + ' rest wait on its future. A failed load is told to all of them and not'
      + ' remembered. A put or a remove that lands during a load marks it, so an'
      + ' old value is never stored over a newer write. An absence can be'
      + ' remembered for a short time of its own."',
    carries: 'Every later source of values is a Loader: the store of the next'
      + ' unit is read through this same path. Every later way of changing a key'
      + ' goes through write, erase or exit, and so marks a load for free.',
    reverses: 'Until now a miss was an answer: null. With a loader set, a miss is'
      + ' the start of work, and get can be slow, can throw, and can return a'
      + ' value the cache does not keep.',
  },
};
