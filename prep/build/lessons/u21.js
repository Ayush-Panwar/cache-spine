'use strict';
// Unit 21: transactions, and transactions inside transactions, in eight steps, on the
// cache of unit thirteen with no capacity set. Nothing is shown finished first: the
// layer, applyAll, the deadline on a write, the version, the stack of layers, the
// commit rule, count and the three command words each arrive at the step whose run
// needed them. The stage's files come last, as the result.

const fs = require('fs');
const path = require('path');
const {
  c3, t, k, n, g, p, steps, table, fileBench, flow, pointedAt, diffBench, run, stepper,
  predict, check, say, defend, figure, completion, cold, ladder,
} = require('../dsl');
const src = require('../src');

const S = 'stage-14-transact';
const R = name => 'lab/u21/runs/' + name;
const STEP = (no, file) => `lab/u21/steps/s${no}/${file}`;
const stepRun = (no, opts) => run({ stage: S, file: R(`s${no}.txt`),
  by: STEP(no, 'Run.java'), ...(opts || {}) });
const X = name => run({ stage: S, file: R(`x-${name}.txt`),
  by: 'lab/u21/drivers/Interactions.java' });

// Line numbers are looked up in the file, never typed: a note or a diff that names
// a line finds it by the text that is on it.
const linesOf = file => fs.readFileSync(path.resolve(__dirname, '..', '..', 'code',
  'stages', S, file), 'utf8').replace(/\r/g, '').split('\n');
const at = (file, needle, from) => {
  const ls = linesOf(file);
  for (let i = (from || 1) - 1; i < ls.length; i++) {
    if (ls[i].includes(needle)) return i + 1;
  }
  throw new Error(`u21: "${needle}" is not in ${file}`);
};
/** From the line holding `needle` to the end of the method or class it opens. */
const endOf = (file, needle, close) => {
  const a = at(file, needle);
  const ls = linesOf(file);
  for (let i = a; i < ls.length; i++) if (ls[i] === (close || '    }')) return i + 1;
  throw new Error(`u21: no end after "${needle}" in ${file}`);
};
const span = (file, needle, close) => `${at(file, needle)}-${endOf(file, needle, close)}`;
const between = (file, a, b) => `${at(file, a)}-${at(file, b, at(file, a))}`;

const SVG_G = '<g font-family="IBM Plex Sans, sans-serif" font-size="13"'
  + ' fill="currentColor">';
const MONO = 'font-family="IBM Plex Mono, monospace"';
const ARROW = id => `<defs><marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5"
 markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z"
 fill="currentColor"/></marker></defs>`;
const box = (x, y, w, h, extra) => `<rect x="${x}" y="${y}" width="${w}" height="${h}"
 rx="6" fill="none" stroke="currentColor" ${extra || ''}/>`;
const line = (x1, y1, x2, y2, id, extra) => `<line x1="${x1}" y1="${y1}" x2="${x2}"
 y2="${y2}" stroke="currentColor" ${id ? `marker-end="url(#${id})"` : ''} ${extra || ''}/>`;

// ---------------------------------------------------------------- the drawings

const figHalf = figure({
  svg: `<svg viewBox="0 0 720 220" role="img" aria-label="A time line. The store holds
 from 100 and to 0. A mover writes from 70, and later writes to 30. Between the two
 writes another client reads both keys and adds them up: 70. Thirty have vanished for
 that reader. What is asked for: both writes, or neither, with nothing visible in
 between.">${ARROW('ha')}${SVG_G}
 <text x="30" y="24">the mover</text>
 <text x="30" y="150">another client</text>
 ${line(120, 60, 690, 60, 'ha')}
 <text x="660" y="50">time</text>
 ${box(140, 34, 130, 52)}<text x="152" y="56" ${MONO}>put from 70</text>
 <text x="152" y="76" font-size="11">was 100</text>
 ${box(500, 34, 130, 52)}<text x="512" y="56" ${MONO}>put to 30</text>
 <text x="512" y="76" font-size="11">was 0</text>
 ${box(310, 124, 150, 52, 'stroke-dasharray="5 4"')}
 <text x="322" y="146" ${MONO}>from 70, to 0</text>
 <text x="322" y="166" font-size="11">total 70: thirty are missing</text>
 ${line(385, 124, 385, 66, 'ha')}
 <text x="30" y="206">Asked for: both writes or neither, and nobody sees the state in
 between.</text>
 </g></svg>`,
  caption: `Two writes that belong together, and a reader between them. Each write is
safe on its own; unit four made it so. The pair is not.`,
});

const figLayer = figure({
  svg: `<svg viewBox="0 0 720 250" role="img" aria-label="Two sessions, ann and bob,
 above one cache. Ann has a layer holding her uncommitted writes from 70 and to 30.
 Ann's read looks in her layer first and only then in the cache. Bob has no layer; his
 read goes straight to the cache, which still holds from 100 and to 0. COMMIT moves the
 layer's writes into the cache. ROLLBACK throws the layer away.">${ARROW('la')}${SVG_G}
 ${box(30, 20, 290, 110)}<text x="44" y="42" font-weight="600">Session ann</text>
 ${box(46, 54, 258, 62, 'stroke-dasharray="5 4"')}
 <text x="58" y="74">her layer: not in the cache yet</text>
 <text x="58" y="100" ${MONO}>from = 70   to = 30</text>
 ${box(400, 20, 290, 110)}<text x="414" y="42" font-weight="600">Session bob</text>
 <text x="414" y="84">no layer open</text>
 ${box(30, 180, 660, 50)}<text x="44" y="202" font-weight="600">Cache (the store)</text>
 <text x="44" y="220" ${MONO}>from = 100   to = 0</text>
 ${line(110, 130, 110, 176, 'la')}
 <text x="120" y="158">a read: her layer first, then the cache</text>
 ${line(545, 130, 545, 176, 'la')}
 <text x="555" y="158">a read: the cache</text>
 <text x="330" y="80" font-size="11">COMMIT: the layer</text>
 <text x="330" y="96" font-size="11">goes down.</text>
 <text x="330" y="112" font-size="11">ROLLBACK: it is</text>
 <text x="330" y="128" font-size="11">dropped.</text>
 </g></svg>`,
  caption: `A transaction is a layer outside the cache. The cache does not know it
exists until COMMIT hands it over.`,
});

const figApply = figure({
  svg: `<svg viewBox="0 0 720 230" role="img" aria-label="Two time lines. Above, COMMIT
 as a loop of puts: the lock is taken and released for each write, the listener is told
 after each release, and between the two a reader can see the first write without the
 second. Below, COMMIT as one call of applyAll: the lock is taken once, both writes go
 in, the lock is released, and only then is anybody told.">${ARROW('ap')}${SVG_G}
 <text x="30" y="22" font-weight="600">step 2: COMMIT is a loop of puts</text>
 ${box(30, 34, 150, 40)}<text x="42" y="59">lock · from 70 · unlock</text>
 ${box(210, 34, 130, 40, 'stroke-dasharray="5 4"')}<text x="222" y="59">listener told</text>
 ${box(370, 34, 150, 40)}<text x="382" y="59">lock · to 30 · unlock</text>
 ${box(550, 34, 130, 40, 'stroke-dasharray="5 4"')}<text x="562" y="59">listener told</text>
 <text x="210" y="94" font-size="11">anyone reading here sees from 70, to 0</text>
 <text x="30" y="136" font-weight="600">step 3: COMMIT is one call, applyAll</text>
 ${box(30, 148, 330, 40)}<text x="42" y="173">lock · from 70 · to 30 · unlock</text>
 ${box(390, 148, 290, 40, 'stroke-dasharray="5 4"')}
 <text x="402" y="173">listener told of both, lock not held</text>
 <text x="30" y="212" font-size="11">no moment exists at which one write is in and the
 other is not</text>
 </g></svg>`,
  caption: `The same two writes. What changed is how many times the lock is taken:
twice, with a gap, or once.`,
});

const figDeadline = figure({
  svg: `<svg viewBox="0 0 720 200" role="img" aria-label="A line of clock ticks from 0
 to 16. The SET is at tick 0 and asks for a life of 10 ticks. The COMMIT is at tick 6.
 Kept as a length, the life starts at the COMMIT and ends at tick 16. Kept as a
 deadline, it ends at tick 10, which is what was asked for.">${SVG_G}
 ${line(40, 100, 690, 100)}
 ${[0, 2, 4, 6, 8, 10, 12, 14, 16].map(tk => `<line x1="${40 + tk * 40}" y1="94"
 x2="${40 + tk * 40}" y2="106" stroke="currentColor"/><text x="${34 + tk * 40}" y="124"
 font-size="11">${tk}</text>`).join('')}
 <text x="40" y="84">SET, to live 10</text>
 <text x="262" y="84">COMMIT</text>
 <rect x="280" y="36" width="400" height="14" fill="none" stroke="currentColor"
  stroke-dasharray="5 4"/>
 <text x="284" y="30" font-size="11">kept as a length, 10 ticks from the COMMIT: gone at 16</text>
 <rect x="40" y="150" width="400" height="14" fill="none" stroke="currentColor"/>
 <text x="44" y="184" font-size="11">kept as a deadline, tick 10, fixed at the SET: gone at 10</text>
 </g></svg>`,
  caption: `A length has to be counted from somewhere, and the layer and the cache
count from different moments. A deadline is one number that means the same everywhere.`,
});

const figVersion = figure({
  svg: `<svg viewBox="0 0 720 250" role="img" aria-label="Three rows over time: ann,
 the store, bob. The store holds hits 10, made by write number 1. Ann and bob each
 begin, each read 10 and note version 1, each set 11 in their own layer. Ann commits:
 the store checks that hits is still at version 1, applies, and hits is now 11 at
 version 2. Bob commits: the store finds version 2 where bob noted 1, and refuses all
 of bob's writes.">${ARROW('ve')}${SVG_G}
 <text x="30" y="40" font-weight="600">ann</text>
 <text x="30" y="130" font-weight="600">the store</text>
 <text x="30" y="220" font-weight="600">bob</text>
 ${box(110, 20, 170, 34)}<text x="120" y="42" font-size="12">reads 10, notes write 1</text>
 ${box(110, 200, 170, 34)}<text x="120" y="222" font-size="12">reads 10, notes write 1</text>
 ${box(110, 110, 120, 34)}<text x="120" y="132" ${MONO}>hits 10 · w1</text>
 ${box(330, 20, 110, 34)}<text x="340" y="42" font-size="12">COMMIT 11</text>
 ${line(385, 54, 385, 106, 've')}
 <text x="392" y="84" font-size="11">still write 1? yes</text>
 ${box(330, 110, 120, 34)}<text x="340" y="132" ${MONO}>hits 11 · w2</text>
 ${box(520, 200, 110, 34)}<text x="530" y="222" font-size="12">COMMIT 11</text>
 ${line(575, 200, 575, 148, 've')}
 <text x="582" y="178" font-size="11">still write 1? no, 2</text>
 ${box(520, 110, 170, 34, 'stroke-dasharray="5 4"')}
 <text x="530" y="132" font-size="12">refused whole: conflict</text>
 </g></svg>`,
  caption: `Nobody is made to wait while a transaction is open. The price is paid at
COMMIT: the first one wins, and the second is told to start again.`,
});

const figStack = figure({
  svg: `<svg viewBox="0 0 720 270" role="img" aria-label="On the left a stack of two
 layers above the cache: layer 2 holds b 3, layer 1 holds a 2, the cache holds a 1. A
 read goes down the stack and stops at the first layer that has the key. In the middle,
 merge into parent: an inner COMMIT pours layer 2 into layer 1 and the cache does not
 change. On the right, commit all: one COMMIT pours every layer, outermost first, into
 one set and applies it to the cache.">${ARROW('sk')}${SVG_G}
 <text x="30" y="22" font-weight="600">BEGIN inside BEGIN</text>
 ${box(30, 36, 180, 40, 'stroke-dasharray="5 4"')}<text x="42" y="61" ${MONO}>layer 2: b=3</text>
 ${box(30, 86, 180, 40, 'stroke-dasharray="5 4"')}<text x="42" y="111" ${MONO}>layer 1: a=2</text>
 ${box(30, 150, 180, 40)}<text x="42" y="175" ${MONO}>cache: a=1</text>
 ${line(222, 40, 222, 186, 'sk')}
 <text x="30" y="216" font-size="11">a read walks down and stops</text>
 <text x="30" y="232" font-size="11">at the first that has the key</text>
 <text x="270" y="22" font-weight="600">COMMIT: merge into parent</text>
 ${box(270, 86, 190, 40, 'stroke-dasharray="5 4"')}
 <text x="282" y="111" ${MONO}>layer 1: a=2, b=3</text>
 ${box(270, 150, 190, 40)}<text x="282" y="175" ${MONO}>cache: a=1</text>
 <text x="270" y="216" font-size="11">depth 1; the cache has not changed</text>
 <text x="510" y="22" font-weight="600">COMMIT: commit all</text>
 ${box(510, 150, 190, 40)}<text x="522" y="175" ${MONO}>cache: a=2, b=3</text>
 <text x="510" y="216" font-size="11">depth 0; every layer went in,</text>
 <text x="510" y="232" font-size="11">outermost first, as one set</text>
 </g></svg>`,
  caption: `One stack, two meanings of COMMIT. Both are asked for in interviews, by
different companies.`,
});

const SES = 'services/Session.java';
const CACHE = 'services/Cache.java';

module.exports = {
  repMinutes: 40,
  lede: `You hold the cache of unit thirteen. Build it with no capacity and nothing is
ever evicted: it is a key-value store, and the briefs that ask for one go on to ask for
BEGIN, COMMIT and ROLLBACK, and then for a BEGIN inside a BEGIN. Eight small steps put
transactions on the same core. A session keeps its writes in a layer outside the cache.
COMMIT hands the cache one set of writes, which it applies whole under the one lock, or
refuses whole. Every step is a program that was run, every name arrives at the step that
needed it, and the stage's files come last.`,

  sections: [
    // ------------------------------------------------------------------ 1
    {
      id: 'together', kind: 'mechanism', covers: ['V6.04', 'K14'],
      short: 'Two writes that belong together',
      question: 'What can unit thirteen\'s cache not do for two writes that belong together?',
      parts: [
        p(`First the store. ${k('new CacheBuilder<String, String>().build()')}, with no`
          + ` ${k('capacity(...)')}, is the cache of unit thirteen with its neutral`
          + ` default: nothing is ever evicted. Everything else is still on: the lock,`
          + ` the deadlines, the listener. That is the ${t('key-value store')} of this`
          + ` unit and the next two. No new class is needed for it.`),
        figHalf,
        { part: 'step1', title: 'Step 1: the store as it stands',
          html:
          p(`Change nothing. Put ${k('from')} = ${g(100)} and ${k('to')} = ${g(0)}. Now`
            + ` move ${g(30)} across: that is two writes. Between them, let another`
            + ` client read both keys.`)
          + predict({ id: 'p-s1a',
            q: `Each ${k('put')} takes the lock, so each is safe. What total does the`
              + ` other client see between the two?`,
            keys: '70|seventy',
            a: `${g(70)}. It reads ${k('from')} after the first write and ${k('to')}`
              + ` before the second. The lock protects one write. It knows nothing`
              + ` about a pair.` })
          + predict({ id: 'p-s1b',
            q: `After the first write the mover changes its mind. What does it call`
              + ` to take the write back, and what has the listener heard by then?`,
            keys: 'nothing|REPLACED|no',
            a: `There is nothing to call. The old value is gone, and the listener was`
              + ` already told ${k('REPLACED from=100')}. Whoever listens has acted`
              + ` on a write the mover no longer wants.` })
          + predict({ id: 'p-s1c',
            q: `Unit thirteen's command line gets the line ${k('BEGIN')}. What does it`
              + ` answer?`,
            keys: 'unknown|ERR',
            a: `${k('ERR unknown command BEGIN')}. A bad line gets an error line`
              + ` back and the loop goes on, so the ${k('SET')} after it is applied at`
              + ` once.` })
          + stepRun(1)
          + p(`A reader saw a total of ${n('70', S, R('s1.txt'))} where the books said`
            + ` a hundred. Three things are missing, and they are one thing: a place`
            + ` for writes that are not in the cache yet. With that place, others`
            + ` cannot see them, taking them back is dropping the place, and the`
            + ` listener has heard nothing. A group of writes that is applied whole or`
            + ` not at all is a ${t('write transaction', 'transaction')}.`)
          + check({
            q: `Could the mover fix this from outside, with a lock of its own around`
              + ` the two puts?`,
            a: `Only if every reader takes the same lock, for every read. That is a`
              + ` second lock around the whole cache, held by callers, for as long as`
              + ` a caller likes. Unit four put the lock inside the product so that`
              + ` no caller could hold it. The earlier prep's first lock is at`
              + ` ${c3('u26', 'locked', 'the first lock, and what it covers')}.` })
          + say(`The cache makes one write safe. It cannot make two writes one: a`
            + ` reader between them saw a total of ${n('70', S, R('s1.txt'))}, and`
            + ` nothing can take the first write back.`,
          { from: 'measured', stage: S, run: R('s1.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 2
    {
      id: 'layer', kind: 'mechanism', covers: ['V12.01', 'F24', 'K14'],
      short: 'A layer of writes outside the cache',
      question: 'Where do a transaction\'s writes live before COMMIT?',
      parts: [
        figLayer,
        { part: 'step2', title: 'Step 2: one layer of waiting writes',
          html:
          p(`Not in the cache. If they were in the cache, others would see them. So`
            + ` each client gets an object of its own, a ${t('client session', 'session')}, and the`
            + ` session holds a ${t('write layer', 'layer')}: a map from a key to the`
            + ` write that is waiting for it. Three small classes, typed in this`
            + ` order.`)
          + p(`One waiting write holds what ${k('put')} would have been told: a value,`
            + ` and how long it should live. A delete has to wait too, so it is a`
            + ` write with no value:`)
          + fileBench({ stage: S, file: STEP(2, 'Write.java'), notes: [
            { lines: between(STEP(2, 'Write.java'), 'public final V value', 'public final long ttl'),
              text: `Both ${k('final')}: a write is never changed, only replaced by a`
                + ` later write to the same key.` },
            { lines: span(STEP(2, 'Write.java'), 'public static <V> Write<V> delete()'),
              text: `The cache refuses a null value (unit one), so null is free to`
                + ` mean "delete this key".` },
          ] })
          + flow(`The layer is a map of those. It keeps the order of the writes, and a`
            + ` second write to a key replaces the first. Every method is constant`
            + ` time.`)
          + fileBench({ stage: S, file: STEP(2, 'WriteLayer.java'), notes: [
            { lines: String(at(STEP(2, 'WriteLayer.java'), 'new LinkedHashMap')),
              text: `A ${k('LinkedHashMap')}: a map that also remembers the order in`
                + ` which keys were first put.` },
          ] })
          + flow(`The session decides, for each call, whether a layer is open. A read`
            + ` looks in the layer first. That is ${t('read your own writes')}. Said`
            + ` before the code: every method here is constant time except`
            + ` ${k('commit')}, which is one cache write per waiting write.`)
          + fileBench({ stage: S, file: STEP(2, 'Session.java'), notes: [
            { lines: String(at(STEP(2, 'Session.java'), 'private WriteLayer<K, V> open')),
              text: `One layer, or none. ${k('null')} means no transaction is open.` },
            { lines: span(STEP(2, 'Session.java'), 'public V get(K key)'),
              text: `Her own waiting write wins. A waiting delete answers`
                + ` ${k('null')}: its value is null.` },
            { lines: span(STEP(2, 'Session.java'), 'public void set(K key, V value, long ttl)'),
              text: `No layer: straight to the cache, as before. A layer: the write`
                + ` waits there, and the cache is not called at all.` },
            { lines: span(STEP(2, 'Session.java'), 'public void commit()'),
              text: `The first idea: put the waiting writes into the cache one by`
                + ` one. Keep an eye on this loop.` },
            { lines: span(STEP(2, 'Session.java'), 'public void rollback()'),
              text: `Taking everything back is forgetting the layer. The cache never`
                + ` saw it, so there is nothing to repair.` },
          ] })
          + predict({ id: 'p-s2a',
            q: `Ann: ${k('BEGIN')}, ${k('SET from 70')}, ${k('SET to 30')}. Before any`
              + ` ${k('COMMIT')}: what does ann read, what does bob read, and what has`
              + ` the listener heard?`,
            keys: '100|nothing|empty',
            a: `Ann reads ${g(70)} and ${g(30)}, from her layer. Bob reads`
              + ` ${g(100)} and ${g(0)}, from the cache. The listener has heard`
              + ` nothing: the cache was not called.` })
          + predict({ id: 'p-s2b',
            q: `Ann says ${k('ROLLBACK')}. How many calls does the cache get?`,
            keys: 'none|zero|0|no',
            a: `None. The layer is dropped. The cache held nothing of hers.` })
          + stepRun(2, { to: 7 })
          + p(`${t('isolation', 'Isolation')}, the word for "others do not see a`
            + ` transaction's writes before it commits", came from where the writes`
            + ` are kept, not from any check. So did ROLLBACK. And the listener was`
            + ` told nothing of the writes that were rolled back. Now the COMMIT. The`
            + ` listener in this run also reads both keys each time it is told.`)
          + predict({ id: 'p-s2c',
            q: `${k('commit')} puts ${k('from')} and then ${k('to')}. The listener is`
              + ` told after each put. What does it read the first time?`,
            keys: '70|half|0',
            a: `${k('from = 70, to = 0')}. The loop is step 1 again, done by the`
              + ` session instead of the caller. Half a commit is in the cache, and`
              + ` anyone can see it.` })
          + stepRun(2, { from: 8 })
          + check({
            q: `The listener heard nothing at the two ${k('SET')}s. Why does that`
              + ` matter more than tidiness?`,
            a: `A listener acts on what it hears: it writes an audit line, it tells`
              + ` another system. If it were told at the ${k('SET')} and the`
              + ` transaction were then rolled back, it would have acted on a write`
              + ` that never happened. Unit five's promise is that every exit is told`
              + ` once. A buffered write is not an exit yet.` })
          + say(`A transaction's writes wait in a layer that belongs to the session,`
            + ` outside the cache. So nobody else can read them, ROLLBACK is dropping`
            + ` the layer, and the listener hears nothing until COMMIT.`,
          { from: 'measured', stage: S, run: R('s2.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 3
    {
      id: 'whole', kind: 'mechanism', covers: ['V12.01', 'K14'],
      short: 'COMMIT is one call under the one lock',
      question: 'How does a COMMIT of many writes become one change?',
      parts: [
        figApply,
        { part: 'step3', title: 'Step 3: the cache applies a whole set',
          html:
          p(`The loop of puts takes the lock once per write. The fix is to take it`
            + ` once per COMMIT, and only the cache can do that: the lock is private.`
            + ` So the session stops telling the cache what to do write by write. It`
            + ` hands over the whole layer, and the cache applies it. A layer handed`
            + ` over like that is a ${t('write-set')}.`)
          + p(`Said before the code: ${k('applyAll')} costs one cache write per`
            + ` waiting write, under one hold of the lock. Each cache write is`
            + ` constant time on a store with no capacity. It is added at the end of`
            + ` the cache; nothing above it changes:`)
          + diffBench({
            broken: { stage: S, file: STEP(1, 'Cache.java'),
              from: at(STEP(1, 'Cache.java'), 'audit.pinned.add') - 2,
              word: 'unit thirteen', label: 'unit thirteen\'s cache, its last lines' },
            fixed: { stage: S, file: STEP(3, 'Cache.java'),
              from: at(STEP(3, 'Cache.java'), 'audit.pinned.add') - 2,
              word: 'step 3', label: 'step 3: applyAll' } })
          + p(`Read it in three parts. Before the lock, a node is built for every`
            + ` write that is not a delete. ${k('newNode')} calls the weigher and the`
            + ` cost function, which are the caller's code, and the caller's code`
            + ` never runs under the lock (unit six). Then, under the lock, each`
            + ` write goes down the path a single write takes: ${k('erase')} for a`
            + ` delete, ${k('write')} for the rest. Nothing new happens to an entry;`
            + ` what is new is that the lock is not let go in between. Last, in`
            + ` ${k('finally')}: unlock, and then ${k('afterUnlock()')}, which is`
            + ` where unit five tells the listener.`)
          + predict({ id: 'p-s3a',
            q: `${k('write(node)')} returns ${k('false')} when a bounded cache has no`
              + ` room. On the store of this unit, with no capacity, can it?`,
            keys: 'no|never|cannot',
            a: `No. Nothing is refused for room when there is no limit. The`
              + ` ${k('throw')} is there for a cache that has a capacity. Hold on to`
              + ` it: a section further down runs that case, and it is this stage's`
              + ` weak spot.` })
          + flow(`The session's ${k('commit')} becomes one call. And since there is`
            + ` now a way to hand the cache a set, a write outside a transaction is`
            + ` made a set of one. One way into the cache instead of three:`)
          + diffBench({
            broken: { stage: S, file: STEP(2, 'Session.java'),
              from: at(STEP(2, 'Session.java'), 'public void set(K key, V value, long ttl)'),
              to: endOf(STEP(2, 'Session.java'), 'public void commit()'),
              word: 'step 2', label: 'step 2' },
            fixed: { stage: S, file: STEP(3, 'Session.java'),
              from: at(STEP(3, 'Session.java'), 'public void set(K key, V value, long ttl)'),
              to: endOf(STEP(3, 'Session.java'), 'public void commit()'),
              word: 'step 3', label: 'step 3: one way in' } })
          + predict({ id: 'p-s3b',
            q: `In ${k('commit')}, ${k('open = null')} comes before`
              + ` ${k('cache.applyAll(ready)')}. Why that order?`,
            keys: 'throw|closed|exception|refus',
            a: `If ${k('applyAll')} throws, the transaction is already closed. A`
              + ` session left open after a failed COMMIT would send its next`
              + ` ${k('SET')} into a layer the client believes is gone.` })
          + predict({ id: 'p-s3c',
            q: `The same run as step 2: the listener reads both keys each time it is`
              + ` told. What does it read the first time now?`,
            keys: '70|30|both|whole',
            a: `${k('from = 70, to = 30')}, both times. It is told after the lock is`
              + ` released, and by then the whole set is in.` })
          + stepRun(3, { to: 5 })
          + check({
            q: `Is "applied under one lock" the same claim as "all or nothing"?`,
            a: `Not yet. It is "nobody sees half". All or nothing also needs: if one`
              + ` write of the set is refused, none of the others is in. On this`
              + ` store nothing can be refused so far, so the two are the same here.`
              + ` Step 5 adds a reason to refuse, and puts the test before the first`
              + ` write. That is unit six's order again: decide, then mutate.` })
          + say(`COMMIT hands the cache one write-set and the cache applies it under`
            + ` one hold of its lock. It costs one cache write per write in the set.`
            + ` A listener that read the store at each exit saw the whole commit`
            + ` both times.`,
          { from: 'measured', stage: S, run: R('s3.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 4
    {
      id: 'deadline', kind: 'mechanism', covers: ['V12.01', 'F22'],
      short: 'A time to live counts from the SET',
      question: 'When does the clock of a time to live start: at the SET, or at the COMMIT?',
      parts: [
        figDeadline,
        { part: 'step4', title: 'Step 4: the write carries a deadline',
          html:
          p(`The waiting write holds a length: "live ten ticks". A length has to be`
            + ` counted from somewhere. The layer does not count at all, and the`
            + ` cache counts from the moment it is handed the write. Same code as`
            + ` step 3, with a clock that the run moves by hand:`)
          + predict({ id: 'p-s4a',
            q: `${k('SET t short')} to live ${g(10)} ticks, inside a transaction. The`
              + ` transaction is still open ${g(12)} ticks later. What does ann read?`,
            keys: 'short|still',
            a: `${k('short')}. Her layer holds a value and a length and has no idea`
              + ` what time it is. She reads a value that, by her own request, should`
              + ` be gone.` })
          + predict({ id: 'p-s4b',
            q: `${k('SET')} at one tick, ${k('COMMIT')} six ticks later. How long`
              + ` after the ${k('SET')} does the entry live?`,
            keys: '16|sixteen',
            a: `${g(16)} ticks: six waiting, then the ten it asked for, counted`
              + ` from the COMMIT.` })
          + stepRun(3, { from: 6 })
          + p(`Which is right? The client said "ten ticks" at the SET. It cannot know`
            + ` when the COMMIT will come. So the write stops holding a length and`
            + ` holds the tick it ends at, its ${t('deadline')}, worked out once, at`
            + ` the SET:`)
          + diffBench({
            broken: { stage: S, file: STEP(2, 'Write.java'), word: 'step 2',
              label: 'step 2: a length' },
            fixed: { stage: S, file: 'models/Write.java', word: 'step 4',
              label: 'step 4: a deadline' } })
          + flow(`The session needs the time to do that sum, and it must be the`
            + ` cache's time, not a clock of its own. So the cache hands out its`
            + ` clock: ${k('public Clock clock()')}, one line. The session's read`
            + ` also looks at the deadline now:`)
          + diffBench({
            broken: { stage: S, file: STEP(3, 'Session.java'),
              from: at(STEP(3, 'Session.java'), 'public V get(K key)') - 1,
              to: endOf(STEP(3, 'Session.java'), 'public void set(K key, V value, long ttl)'),
              word: 'step 3', label: 'step 3' },
            fixed: { stage: S, file: STEP(4, 'Session.java'),
              from: at(STEP(4, 'Session.java'), 'public V get(K key)') - 1,
              to: endOf(STEP(4, 'Session.java'), 'public void set(K key, V value, long ttl)'),
              word: 'step 4', label: 'step 4: the deadline is fixed at the SET' } })
          + flow(`And ${k('applyAll')} turns the deadline back into what is left of`
            + ` it at the COMMIT. A write whose deadline has already passed is a`
            + ` delete: the value must not appear, and whatever the key held before`
            + ` must go, because the client overwrote it.`)
          + diffBench({
            broken: { stage: S, file: STEP(3, 'Cache.java'),
              from: at(STEP(3, 'Cache.java'), '// ---- write-sets ----'),
              word: 'step 3', label: 'step 3' },
            fixed: { stage: S, file: STEP(4, 'Cache.java'),
              from: at(STEP(4, 'Cache.java'), '// ---- write-sets ----'),
              word: 'step 4', label: 'step 4: clock(), and a deadline in applyAll' } })
          + predict({ id: 'p-s4c',
            q: `${k('SET u')} to live ${g(10)} ticks. The COMMIT comes ${g(12)} ticks`
              + ` later. What is in the store afterwards, and what did the listener`
              + ` hear?`,
            keys: 'nothing|not|never|empty',
            a: `Nothing, and nothing. The write is applied as a delete of a key that`
              + ` was not there. An entry that never existed has no exit to tell.` })
          + stepRun(4, { to: 4 })
          + check({
            q: `Why must the session use ${k('cache.clock()')} and not`
              + ` ${k('System.currentTimeMillis()')}?`,
            a: `The deadline is compared with the cache's clock, in ${k('applyAll')}`
              + ` and at every read after it. Two clocks would disagree. Every test`
              + ` since unit three hands the cache a clock it moves by hand, and a`
              + ` session on wall time would be the one part no test can move.` })
          + say(`A time to live set inside a transaction counts from the SET. The`
            + ` write carries an absolute deadline, so the layer, the cache and the`
            + ` read all agree: set at tick zero to live ten, committed at six, it`
            + ` was gone at tick ${n('10', S, R('s4.txt'))}.`,
          { from: 'measured', stage: S, run: R('s4.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 5
    {
      id: 'first', kind: 'mechanism', covers: ['V12.01', 'F23', 'K14'],
      short: 'First commit wins',
      question: 'Two sessions change the same key. Whose COMMIT counts?',
      parts: [
        figVersion,
        { part: 'step5', title: 'Step 5: a number on every write, checked at COMMIT',
          html:
          p(`Isolation has a price. Ann and bob each open a transaction, each read a`
            + ` counter, each write back one more. Neither sees the other. With step`
            + ` 4's code:`)
          + predict({ id: 'p-s5a',
            q: `The counter is ${g(10)}. Ann commits, then bob. Both are accepted.`
              + ` What is the counter?`,
            keys: '11|eleven',
            a: `${g(11)}. Bob read ${g(10)} before ann's commit and wrote ${g(11)}`
              + ` over her ${g(11)}. Two increments, one counted. That is a`
              + ` ${t('lost update')}.` })
          + stepRun(4, { from: 5 })
          + p(`The cache cannot stop bob from reading an old value: he read it before`
            + ` ann committed. It can notice, at his COMMIT, that the value he built`
            + ` on is no longer there. For that it needs to tell "the same entry I`
            + ` saw" from "a newer one", and the value will not do: both wrote`
            + ` ${g(11)}. So every write gets a number. The cache counts its writes,`
            + ` and each node remembers the number of the write that made it, its`
            + ` ${t('version number', 'version')}. Two lines:`)
          + diffBench({
            broken: { stage: S, file: STEP(4, 'Cache.java'),
              from: at(STEP(4, 'Cache.java'), 'private final boolean pinning;') - 1,
              to: at(STEP(4, 'Cache.java'), 'private final boolean pinning;'),
              word: 'step 4', label: 'step 4: the fields' },
            fixed: { stage: S, file: STEP(5, 'Cache.java'),
              from: at(STEP(5, 'Cache.java'), 'private final boolean pinning;') - 1,
              to: at(STEP(5, 'Cache.java'), 'private long seq;'),
              word: 'step 5', label: 'step 5: a counter of writes' } })
          + diffBench({
            broken: { stage: S, file: STEP(4, 'Cache.java'),
              from: at(STEP(4, 'Cache.java'), 'if (fresh.dirty) writes.add') - 1,
              to: at(STEP(4, 'Cache.java'), 'if (fresh.dirty) writes.add') + 2,
              word: 'step 4', label: 'step 4: the end of the one write path' },
            fixed: { stage: S, file: STEP(5, 'Cache.java'),
              from: at(STEP(5, 'Cache.java'), 'if (fresh.dirty) writes.add') - 1,
              to: at(STEP(5, 'Cache.java'), 'if (fresh.dirty) writes.add') + 3,
              word: 'step 5', label: 'step 5: every write is numbered' } })
          + p(`One line, because unit six left one write path. ${k('Node')} gains the`
            + ` field ${k('public long version')}. A key with no live value has`
            + ` version zero.`)
          + flow(`The layer notes the version of each key the first time the`
            + ` transaction touches it, by a read from the cache or by a write:`)
          + diffBench({
            broken: { stage: S, file: STEP(4, 'WriteLayer.java'),
              from: at(STEP(4, 'WriteLayer.java'), 'public final class'),
              word: 'step 4', label: 'step 4' },
            fixed: { stage: S, file: STEP(5, 'WriteLayer.java'),
              from: at(STEP(5, 'WriteLayer.java'), 'public final class'),
              word: 'step 5', label: 'step 5: what the layer saw' } })
          + diffBench({
            broken: { stage: S, file: STEP(4, 'Session.java'),
              from: at(STEP(4, 'Session.java'), 'public V get(K key)'),
              to: endOf(STEP(4, 'Session.java'), 'private void write(K key, Write<V> write)'),
              word: 'step 4', label: 'step 4' },
            fixed: { stage: S, file: STEP(5, 'Session.java'),
              from: at(STEP(5, 'Session.java'), 'public V get(K key)'),
              to: endOf(STEP(5, 'Session.java'), 'private void write(K key, Write<V> write)'),
              word: 'step 5', label: 'step 5: the session notes what it saw' } })
          + predict({ id: 'p-s5b',
            q: `${k('saw')} uses ${k('putIfAbsent')}: only the first sighting of a`
              + ` key is kept. Why not the latest?`,
            keys: 'first|built|read|earlier',
            a: `The transaction's decisions rest on what it saw first. If it read`
              + ` ${g(10)}, and later noted a newer version at its own write, the`
              + ` check would pass and the update would be lost again.` })
          + flow(`And ${k('applyAll')} checks. Said before the code: one map lookup`
            + ` per key the set saw, then one cache write per write, all under one`
            + ` hold of the lock. The check loop comes first and changes nothing:`)
          + diffBench({
            broken: { stage: S, file: STEP(4, 'Cache.java'),
              from: at(STEP(4, 'Cache.java'), '// ---- write-sets ----'),
              word: 'step 4', label: 'step 4' },
            fixed: { stage: S, file: STEP(5, 'Cache.java'),
              from: at(STEP(5, 'Cache.java'), '// ---- write-sets ----'),
              word: 'step 5', label: 'step 5: version(key), and the check' } })
          + p(`${k('ConflictException')} is a new class of four lines of code: a`
            + ` ${k('RuntimeException')} whose message names the key. Checking at`
            + ` the end instead of locking at the start is called`
            + ` ${t('optimistic concurrency')}: assume nobody will get in the way,`
            + ` and verify. The rule it gives is ${t('first commit wins')}.`)
          + predict({ id: 'p-s5c',
            q: `Bob's set holds two writes: the counter, and a key ${k('seen-by')}`
              + ` that nobody else touched. His COMMIT is refused for the counter.`
              + ` Is ${k('seen-by')} in the store?`,
            keys: 'no|not|none|nothing',
            a: `No. The check loop runs before the first write, so a refused set has`
              + ` changed nothing. This is the "nothing" of all or nothing.` })
          + stepRun(5, { to: 6 })
          + check({
            q: `The check and the writes are in one method of the cache, under one`
              + ` hold of the lock. What breaks if the session did the check itself:`
              + ` ask ${k('version(key)')} for each key, then call ${k('applyAll')}?`,
            a: `Another commit can land between the last ${k('version')} call and`
              + ` the ${k('applyAll')}. The check passes on the old state and the`
              + ` writes go onto the new one. A check and the act it guards must be`
              + ` inside the same hold of the lock, which is why the session hands`
              + ` over what it saw and lets the cache decide. The earlier prep meets`
              + ` the same shape for a load that a write overtook:`
              + ` ${c3('u33', 'invalid', 'what makes a copy wrong')}.` })
          + say(`Every write is numbered. A transaction notes the number of each key`
            + ` when it first reads or writes it, and COMMIT is refused whole if one`
            + ` has changed: first commit wins. The check costs one lookup per key`
            + ` seen. Two increments of ten then gave`
            + ` ${n('12', S, R('s5.txt'))}, after one retry.`,
          { from: 'measured', stage: S, run: R('s5.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 6
    {
      id: 'nested', kind: 'mechanism', covers: ['V12.02', 'K14'],
      short: 'BEGIN inside BEGIN',
      question: 'What should a BEGIN do when a transaction is already open?',
      parts: [
        figStack,
        { part: 'step6', title: 'Step 6: the layer becomes a stack of layers',
          html:
          stepRun(5, { from: 7 })
          + p(`Step 2 refused it, because one field can hold one layer. The briefs`
            + ` ask for it: try a few changes inside a bigger change, and be able to`
            + ` drop the few without losing the rest. That is a`
            + ` ${t('nested transaction')}. The data structure is given by the`
            + ` words: the last BEGIN is the first to end, so the layers are a`
            + ` stack.`)
          + predict({ id: 'p-s6a',
            q: `The outer layer holds ${k('a = outer')}. The inner layer holds`
              + ` ${k('a = inner')}. Which does the session read, and how far does a`
              + ` read have to look in the worst case?`,
            keys: 'inner|every|all|depth',
            a: `${k('inner')}: the innermost layer that has the key wins. A key in`
              + ` no layer is looked for in every one first, so a read costs one`
              + ` lookup per open layer.` })
          + predict({ id: 'p-s6b',
            q: `The inner transaction says ${k('COMMIT')}. The outer one is still`
              + ` open. Should bob see the inner writes now?`,
            keys: 'no|not',
            a: `No. If the outer one is rolled back later, the inner writes must go`
              + ` with it, and they cannot if bob has already read them. So an inner`
              + ` COMMIT can only mean: hand my writes to the layer around me.` })
          + diffBench({
            broken: { stage: S, file: STEP(5, 'Session.java'),
              from: at(STEP(5, 'Session.java'), 'public final class'),
              word: 'step 5', label: 'step 5: one layer' },
            fixed: { stage: S, file: STEP(6, 'Session.java'),
              from: at(STEP(6, 'Session.java'), 'public final class'),
              word: 'step 6', label: 'step 6: a stack of layers' } })
          + p(`${k('ArrayDeque')} is the standard stack: ${k('push')} and ${k('pop')}`
            + ` work at the front, ${k('peek')} looks at it, and a ${k('for')} loop`
            + ` walks from the front, which is the innermost layer. ${k('begin')} no`
            + ` longer refuses. ${k('rollback')} pops one. ${k('depth()')} is there`
            + ` so that a run can print it. The inner COMMIT needs one new method on`
            + ` the layer:`)
          + diffBench({
            broken: { stage: S, file: STEP(5, 'WriteLayer.java'),
              from: at(STEP(5, 'WriteLayer.java'), 'public boolean isEmpty()') - 1,
              word: 'step 5', label: 'step 5' },
            fixed: { stage: S, file: 'models/WriteLayer.java',
              from: at('models/WriteLayer.java', 'public boolean isEmpty()') - 1,
              word: 'step 6', label: 'step 6: absorb' } })
          + predict({ id: 'p-s6c',
            q: `${k('absorb')} takes the later layer's writes with ${k('putAll')}:`
              + ` the later write wins. For what the layers saw it uses`
              + ` ${k('putIfAbsent')}: the earlier sighting wins. Why opposite ways?`,
            keys: 'first|earliest|latest|last',
            a: `A write is an intention, and the latest intention counts. A sighting`
              + ` is a fact about the past, and the transaction as a whole rests on`
              + ` the earliest one. Cost: one step per write and per sighting of the`
              + ` inner layer.` })
          + stepRun(6, { to: 8 })
          + check({
            q: `An inner ROLLBACK dropped ${k('b = dropped')} and the session read`
              + ` ${k('b = inner')} again. No code restored it. Where did it come`
              + ` from?`,
            a: `It never left. The inner COMMIT before had poured ${k('b = inner')}`
              + ` into the outer layer. The later BEGIN put a fresh layer on top,`
              + ` the ROLLBACK popped that layer, and the read fell through to the`
              + ` layer below. A stack of layers undoes by forgetting.` })
          + say(`A transaction is a stack of layers. A read looks from the innermost`
            + ` layer down, so it costs one lookup per open layer. An inner COMMIT`
            + ` pours its layer into the one around it; only the outermost reaches`
            + ` the cache. ROLLBACK pops one layer.`,
          { from: 'measured', stage: S, run: R('s6.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 7
    {
      id: 'rules', kind: 'mechanism', covers: ['V12.02', 'V12.03', 'K14'],
      short: 'Two meanings of COMMIT, one seam',
      nofig: 'the stack and both meanings of COMMIT are drawn one section up;'
        + ' this section is the three small files that came out of it',
      question: 'One brief says an inner COMMIT merges; another says COMMIT saves everything. Where does that choice live?',
      parts: [
        { part: 'step7', title: 'Step 7: what COMMIT means is handed to the session',
          html:
          p(`Step 6 built one meaning into ${k('commit')}. A second brief words it`
            + ` differently: "COMMIT saves all open transactions". On step 6's`
            + ` session:`)
          + stepRun(6, { from: 9 })
          + p(`Two of the three are still open and bob sees nothing. That is right`
            + ` for the first brief and wrong for the second. An ${k('if')} in`
            + ` ${k('commit')} would serve both, and a third meaning would be a`
            + ` third branch. The two meanings differ in one thing only: given the`
            + ` open layers, what goes to the cache now? That question becomes an`
            + ` interface with one method, a ${t('commit rule')}:`)
          + fileBench({ stage: S, file: 'strategies/CommitRule.java', notes: [
            { lines: String(at('strategies/CommitRule.java', 'WriteLayer<K, V> commit(')),
              text: `It is handed the stack and may change it. It returns the set to`
                + ` apply, or ${k('null')} for "nothing reaches the cache yet".` },
          ] })
          + flow(`The first rule is step 6's ${k('commit')}, moved out word for word.`
            + ` Cost: the size of the inner layer.`)
          + fileBench({ stage: S, file: 'strategies/MergeIntoParent.java', notes: [
            { lines: span('strategies/MergeIntoParent.java', 'public WriteLayer<K, V> commit('),
              text: `Pop the innermost. If it was the only one, it is the set. If`
                + ` not, the layer around it absorbs it.` },
          ] })
          + predict({ id: 'p-s7a',
            q: `The second rule pours every layer into one set. In which order must`
              + ` it walk the stack so that an inner write beats an outer write to`
              + ` the same key?`,
            keys: 'outer|bottom|oldest',
            a: `Outermost first. ${k('absorb')} lets the later one win, and the`
              + ` innermost is absorbed last.` })
          + fileBench({ stage: S, file: 'strategies/CommitAll.java', notes: [
            { lines: between('strategies/CommitAll.java', 'descendingIterator', 'layers.clear()'),
              text: `${k('descendingIterator')} walks from the back of the deque:`
                + ` the outermost layer first. Then every transaction is closed.`
                + ` Cost: every waiting write of every layer, once.` },
          ] })
          + flow(`The session keeps a rule and asks it:`)
          + diffBench({
            broken: { stage: S, file: STEP(6, 'Session.java'),
              from: at(STEP(6, 'Session.java'), 'public final class'),
              to: endOf(STEP(6, 'Session.java'), 'public Session(Cache<K, V> cache)'),
              word: 'step 6', label: 'step 6' },
            fixed: { stage: S, file: SES,
              from: at(SES, 'public final class'),
              to: endOf(SES, 'public Session(Cache<K, V> cache, CommitRule<K, V> rule)'),
              word: 'step 7', label: 'step 7: a rule, MergeIntoParent by default' } })
          + diffBench({
            broken: { stage: S, file: STEP(6, 'Session.java'),
              from: at(STEP(6, 'Session.java'), 'public void commit()'),
              to: endOf(STEP(6, 'Session.java'), 'public void commit()'),
              word: 'step 6', label: 'step 6' },
            fixed: { stage: S, file: SES,
              from: at(SES, 'public void commit()'),
              to: endOf(SES, 'public void commit()'),
              word: 'step 7', label: 'step 7: commit asks the rule' } })
          + predict({ id: 'p-s7b',
            q: `${k('new Session<>(cache)')}, with no rule, still has to work: the`
              + ` command line and every earlier run build it that way. Which rule`
              + ` does it get?`,
            keys: 'merge|parent',
            a: `${k('MergeIntoParent')}. It is the neutral default: with one`
              + ` layer open, both rules do the same thing, so a caller who never`
              + ` nests cannot tell.` })
          + predict({ id: 'p-s7c',
            q: `Three BEGINs, a SET in each, one COMMIT, then a ROLLBACK. Under`
              + ` ${k('CommitAll')}: what is the depth after the COMMIT, and what`
              + ` does the ROLLBACK do?`,
            keys: '0|zero|refus|no transaction',
            a: `Depth zero, and all three writes are in the store. The ROLLBACK is`
              + ` refused with "no transaction": nothing is open. That refusal is asked`
              + ` for by name.` })
          + stepRun(7, { to: 5 })
          + check({
            q: `${k('commit')} now catches any ${k('RuntimeException')}, clears the`
              + ` stack and throws it again. Step 6 had no ${k('try')}. What changed?`,
            a: `In step 6 the session popped the layer itself before calling the`
              + ` cache, so a refused COMMIT was already closed. Now a rule does the`
              + ` popping, and a rule is code the session does not own: one that`
              + ` throws half way could leave layers open. The ${k('catch')} states`
              + ` the promise in the session, whatever the rule does: a refused`
              + ` COMMIT closes the transaction.` })
          + say(`What COMMIT means when transactions are nested is a rule handed to`
            + ` the session: merge into the parent, or commit everything. One script`
            + ` under the two rules left a depth of ${n('2', S, R('s7.txt'))} and of`
            + ` ${n('0', S, R('s7.txt'))}. A third meaning is one new file.`,
          { from: 'measured', stage: S, run: R('s7.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 8
    {
      id: 'front', kind: 'mechanism', covers: ['V12.03', 'V6.04', 'K14'],
      short: 'A count, and three words on the command line',
      nofig: 'two small additions on the session and three table entries on the'
        + ' command line; the layers they read are drawn two sections up',
      question: 'How many keys are there, as seen from inside a transaction?',
      parts: [
        { part: 'step8', title: 'Step 8: count(), and BEGIN, COMMIT, ROLLBACK as commands',
          html:
          p(`The second brief also asks for a count of keys. The cache has`
            + ` ${k('size()')}, and inside a transaction it gives the wrong answer:`)
          + stepRun(7, { from: 6 })
          + p(`${k('size()')} counts what is committed. The session sees two more keys`
            + ` and one fewer. So the count belongs on the session: start from the`
            + ` cache's size and correct it by the session's own waiting writes.`)
          + predict({ id: 'p-s8a',
            q: `A waiting ${k('SET r')} in the outer layer and another ${k('SET r')}`
              + ` in the inner layer. ${k('r')} is not in the cache. By how much`
              + ` should they change the count together?`,
            keys: 'one|1|once',
            a: `By one. It is one key. So the walk remembers which keys it has`
              + ` counted and skips a key it meets again further down.` })
          + predict({ id: 'p-s8b',
            q: `A waiting delete of a key that is not in the cache. By how much does`
              + ` it change the count?`,
            keys: 'nothing|zero|0|not',
            a: `Not at all. A delete lowers the count only if the cache has the`
              + ` key; a set raises it only if the cache does not.` })
          + diffBench({
            broken: { stage: S, file: STEP(6, 'Session.java'),
              from: at(STEP(6, 'Session.java'), 'public int depth()'),
              word: 'step 6', label: 'step 6: the end of the session' },
            fixed: { stage: S, file: SES,
              from: at(SES, 'public int depth()'),
              word: 'step 8', label: 'step 8: count()' } })
          + p(`Its cost: one cache lookup per waiting write. The innermost layer is`
            + ` walked first, so the write that counts for a key is the one a read`
            + ` would find. ${k('apply')} at the very end is a private method of one`
            + ` line. No step here needed it; it gives the next unit one place to`
            + ` stand when a COMMIT also has to be remembered for undo.`)
          + flow(`The command line. Unit thirteen left it as a table from a word to a`
            + ` handler, so three new words are three new entries. And ${k('SET')},`
            + ` ${k('GET')} and ${k('DEL')} must go through the session, or a`
            + ` ${k('SET')} after ${k('BEGIN')} would skip the layer. Those are the`
            + ` three lines this stage rewrites; the whole file is in the result`
            + ` below.`)
          + predict({ id: 'p-s8c',
            q: `${k('SET a 1')}, ${k('BEGIN')}, ${k('SET a 2')}, ${k('DEL a')},`
              + ` ${k('GET a')}, ${k('ROLLBACK')}, ${k('GET a')}. What do the two`
              + ` ${k('GET')}s answer?`,
            keys: 'nil|1',
            a: `${k('(nil)')}, then ${k('1')}. The waiting delete hides the key from`
              + ` its own session, and the ROLLBACK drops the layer with both`
              + ` writes.` })
          + stepRun(8)
          + check({
            q: `${k('count()')} calls ${k('cache.size()')} and then`
              + ` ${k('cache.containsKey')} once per waiting write. Each takes the`
              + ` lock on its own. Is the answer exact while other sessions commit?`,
            a: `No. Another commit can land between two of those calls, and the`
              + ` count is then a mix of two states. It is exact when nobody else`
              + ` is writing, which is how the examples in such a prompt run. To make it`
              + ` exact always, the cache would have to count under one hold of its`
              + ` lock, handed the session's writes. Say so if asked; do not build`
              + ` it unasked.` })
          + say(`Inside a transaction the number of keys is the cache's size,`
            + ` corrected by the session's own waiting writes, each key counted once.`
            + ` With two stored, two set and one deleted, it said`
            + ` ${n('3', S, R('s8.txt'))} where the cache said`
            + ` ${n('2', S, R('s8.txt'))}.`,
          { from: 'measured', stage: S, run: R('s8.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 9
    {
      id: 'walk', kind: 'mechanism', covers: ['K14', 'V12.02', 'V12.03'],
      short: 'Twelve operations, two rules',
      question: 'The same twelve operations: what does bob see under each commit rule?',
      parts: [
        p(`The finished session through twelve operations, recorded twice: with`
          + ` ${k('MergeIntoParent')} and with ${k('CommitAll')}. The boxes are what`
          + ` the store holds, which is all bob can see. Under them are ann's open`
          + ` layers. Switch between the two with the tabs, and answer before each`
          + ` step that asks.`),
        stepper({
          id: 'st-transact',
          caption: 'Ann nests two transactions; bob reads from outside. Two commit rules.',
          tracks: [
            { label: 'MergeIntoParent', stage: S, rec: R('trace-merge.json'),
              by: 'lab/u21/drivers/Trace.java' },
            { label: 'CommitAll', stage: S, rec: R('trace-all.json'),
              by: 'lab/u21/drivers/Trace.java' },
          ],
          predicts: {
            5: { about: 'bob: GET a', keys: '1|one',
              q: 'Ann has a=2 in layer 1 and b=3 in layer 2. Nothing is committed.'
                + ' What does bob read for a?',
              a: 'The stored value, the one from before her BEGIN. Her layers are'
                + ' hers.' },
            6: { about: 'COMMIT', keys: 'layer|store|below|all',
              q: 'Two layers are open. Where do the writes of layer 2 go under each'
                + ' rule, and what does the store hold afterwards?',
              a: 'Merge: into layer 1; the store is unchanged and one layer is'
                + ' open. Commit all: both layers go into the store, a and b, and'
                + ' nothing is open.' },
            7: { about: 'SET c 4', keys: 'layer|store|straight',
              q: 'Now SET c. Where does that write go under each rule?',
              a: 'Merge: into layer 1, which is still open. Commit all: straight'
                + ' into the store, because no transaction is open.' },
            9: { about: 'ROLLBACK', keys: 'all|three|refused|no transaction',
              q: 'ROLLBACK. What is lost under merge, and what happens under commit'
                + ' all?',
              a: 'Merge: layer 1 is dropped, and with it a, b and c, including the'
                + ' b that was "committed" by the inner COMMIT. Commit all: refused,'
                + ' no transaction; the store keeps all three.' },
          },
        }),
        run({ stage: S, file: R('trace.txt'), by: 'lab/u21/drivers/Trace.java' }),
        table(['', 'MergeIntoParent', 'CommitAll'], [
          ['an inner COMMIT', 'pours the inner layer into the one around it',
            'pours every layer into the store and closes them all'],
          ['what others see after it', 'nothing new', 'everything'],
          ['a ROLLBACK after it', 'can still take the inner writes back',
            'is refused: nothing is open'],
          ['who words it so', 'Heizen', 'Microsoft'],
          ['what it gives up',
            'an inner COMMIT promises nothing to anyone outside',
            'nesting gives no partial undo after a COMMIT: one COMMIT ends it all'],
        ]),
        check({
          q: `Under merge, the inner COMMIT said "committed" and a later ROLLBACK`
            + ` still threw the write away. Is that a bug?`,
          a: `No. It is what merge means, and it is the question to expect. An inner`
            + ` COMMIT is a promise to the transaction around it, not to the world.`
            + ` If the caller wants the write to survive an outer ROLLBACK, they are`
            + ` describing the other rule, or a separate session.` }),
        say(`Two rules on one session. Merge into the parent: only the outermost`
          + ` COMMIT reaches the store. Commit all: any COMMIT saves every open`
          + ` layer. Over twelve operations the two recordings differ in`
          + ` ${n('6', S, R('trace.txt'))}, all from the first COMMIT on.`,
        { from: 'measured', stage: S, run: R('trace.txt') }),
      ],
    },

    // ------------------------------------------------------------------ 10
    {
      id: 'result', kind: 'result', covers: ['K14', 'V12.01', 'V12.02', 'V12.03', 'V6.04'],
      short: 'The stage\'s files',
      nofig: 'the section is the finished files themselves, each shown whole with'
        + ' its notes; the drawings of what they do are in the steps above',
      question: 'What do you hand over?',
      parts: [
        p(`Step 8 is the product. In the folders a reviewer expects it is three new`
          + ` files in ${k('models/')}, three in ${k('strategies/')}, one in`
          + ` ${k('services/')}, one new entry file, and added lines in ${k('Node')},`
          + ` ${k('Cache')}, ${k('CommandLoop')} and ${k('Main')}. Typed in this`
          + ` order: the write, the layer, the exception, the node, the rule and its`
          + ` two classes, the cache, the session, the command line, the entry`
          + ` files. Nothing an earlier unit shipped changed its name, its type or`
          + ` its signature.`),
        defend({
          lead: ` Eight things have been decided. Say each one aloud, with its`
            + ` reason, as you would to someone who asked "why?":`,
          items: [
            `Why a transaction's writes are kept outside the cache, and what that`
              + ` gives for free.`,
            `Why COMMIT is one call on the cache and not a loop in the session.`,
            `Why the nodes of a write-set are built before the lock.`,
            `Why a write carries a deadline and not a length.`,
            `Why the version check is inside ${k('applyAll')} and not in the`
              + ` session.`,
            `Why the layer keeps the first version it saw, not the latest.`,
            `Why an inner COMMIT cannot reach the cache under merge.`,
            `Why what COMMIT means is an interface, and which rule is the default.`,
          ],
        }),
        fileBench({ stage: S, file: 'models/Write.java', notes: [
          { lines: between('models/Write.java', 'NEVER = Long.MAX_VALUE', 'public final long expiresAt'),
            text: `Step 4. A value and the tick it ends at. ${k('NEVER')} is the`
              + ` same number the cache uses for "no deadline".` },
          { lines: span('models/Write.java', 'public static <V> Write<V> delete()'),
            text: `Step 2. No value means delete.` },
        ] }),
        flow(`A set of those, and what the transaction saw.`),
        fileBench({ stage: S, file: 'models/WriteLayer.java', notes: [
          { lines: between('models/WriteLayer.java', 'new LinkedHashMap', 'new HashMap'),
            text: `Step 2 and step 5: the waiting writes in order, and the version`
              + ` of each key at first sight.` },
          { lines: span('models/WriteLayer.java', 'public void saw(K key, long version)'),
            text: `Step 5. The first sighting is kept.` },
          { lines: span('models/WriteLayer.java', 'public void absorb('),
            text: `Step 6. Later writes win; earlier sightings win.` },
        ] }),
        flow(`What a refused set throws.`),
        fileBench({ stage: S, file: 'models/ConflictException.java', notes: [
          { lines: span('models/ConflictException.java', 'public ConflictException(Object key)'),
            text: `Step 5. Unchecked, so it passes through ${k('commit')} to the`
              + ` caller, who starts the transaction again.` },
        ] }),
        flow(`The node gains the one field the check reads.`),
        fileBench({ stage: S, file: 'models/Node.java', notes: [
          { lines: String(at('models/Node.java', 'public long version;')),
            text: `Step 5. One number per entry. It costs eight bytes a node.` },
        ] }),
        flow(`The seam of step 7 and its two values.`),
        fileBench({ stage: S, file: 'strategies/CommitRule.java', notes: [] }),
        flow(`The default: an inner COMMIT goes to the layer around it.`),
        fileBench({ stage: S, file: 'strategies/MergeIntoParent.java', notes: [] }),
        flow(`The other meaning: one COMMIT saves every open layer.`),
        fileBench({ stage: S, file: 'strategies/CommitAll.java', notes: [] }),
        flow(`The cache: one field, one line in the write path, and three methods`
          + ` at the end. Everything else is as unit thirteen left it.`),
        fileBench({ stage: S, file: CACHE, notes: [
          { lines: String(at(CACHE, 'private long seq;')),
            text: `Step 5. The count of writes so far.` },
          { lines: String(at(CACHE, 'node.version = ++seq;')),
            text: `Step 5. The last line of the one write path: every write, from`
              + ` any caller, is numbered.` },
          { lines: span(CACHE, 'public Clock clock()'),
            text: `Step 4. The session reads the cache's time.` },
          { lines: span(CACHE, 'public long version(K key)'),
            text: `Step 5. Zero for a key with no live value: missing, expired, or`
              + ` remembered as absent by the loader.` },
          { lines: between(CACHE, 'public WriteLayer<K, V> applyAll', 'WriteLayer<K, V> before = new WriteLayer<>();'),
            text: `Step 3. The caller's code runs here, before the lock. The`
              + ` ${k('before')} layer is not from any step of this page: the`
              + ` method also returns what it overwrote, and nothing in this stage`
              + ` reads that. The next unit's undo does.` },
          { lines: between(CACHE, 'for (Map.Entry<K, Long> saw : set.seen()', 'long now = clock.now();'),
            text: `Step 5. Decide: every key seen, against its version now. It only`
              + ` reads. Then the time, once, for the whole set.` },
          { lines: between(CACHE, 'Node<K, V> old = find(key);', 'before.saw(key, 0);'),
            text: `Step 4. Mutate: a delete, or a write already past its deadline,`
              + ` erases. The lines that fill ${k('before')} are the next unit's.` },
          { lines: between(CACHE, 'Node<K, V> node = fresh.get(key);', 'before.saw(key, map.get(key).version);'),
            text: `Step 3 and step 4. What is left of the deadline, and down the one`
              + ` write path. The ${k('throw')} can only fire on a cache with a`
              + ` capacity; the section on earlier concerns runs it.` },
        ] }),
        flow(`The session, as step 8 left it.`),
        fileBench({ stage: S, file: SES, notes: [
          { lines: between(SES, 'private final Cache<K, V> cache;', 'private final Deque<WriteLayer<K, V>> layers'),
            text: `Step 2, step 7 and step 6: the cache, the rule, the stack.` },
          { lines: span(SES, 'public V get(K key)'),
            text: `Step 2, step 4, step 5, step 6. Innermost layer first; a waiting write past its`
              + ` deadline reads as gone; a read from the cache is noted.` },
          { lines: span(SES, 'public void set(K key, V value, long ttl)'),
            text: `Step 4. The deadline is fixed here.` },
          { lines: span(SES, 'private void write(K key, Write<V> write)'),
            text: `Step 3 and step 5. Outside a transaction, a set of one. Inside, note`
              + ` the version, then let the write wait.` },
          { lines: span(SES, 'public void commit()'),
            text: `Step 7. The rule decides what goes to the cache; a refusal`
              + ` closes everything.` },
          { lines: span(SES, 'public int count()'),
            text: `Step 8.` },
        ] }),
        flow(`The command line: a session, three new words, and three lines`
          + ` rewritten so that every word goes through the session.`),
        fileBench({ stage: S, file: 'services/CommandLoop.java', notes: [
          { lines: between('services/CommandLoop.java', 'this.session = new Session<>(cache);', 'handlers.put("DEL"'),
            text: `One loop serves one client, so one loop has one session.`
              + ` ${k('GET')} and ${k('DEL')} now ask it.` },
          { lines: between('services/CommandLoop.java', 'handlers.put("BEGIN"', 'handlers.put("ROLLBACK"'),
            text: `Step 8. A refusal such as "no transaction" is an exception;`
              + ` ${k('run')} already turns any exception into an ${k('ERR')} line.` },
          { lines: span('services/CommandLoop.java', 'private String del(String[] a)'),
            text: `${k('DEL')} answers whether the key was there, as this session`
              + ` sees it, and then deletes through the session.` },
        ] }),
        flow(`The concern's entry file, and the two entries in ${k('Main')}'s`
          + ` ledger.`),
        fileBench({ stage: S, file: 'TransactMain.java', notes: [
          { lines: between('TransactMain.java', 'ManualClock clock = new ManualClock();', 'Session<String, String> bob'),
            text: `One store with no capacity, a clock moved by hand, a listener,`
              + ` two sessions.` },
          { lines: between('TransactMain.java', 'Cache<String, String> small', 'Session<String, String> s = new Session<>(small);'),
            text: `The same session class on a cache that has a capacity.` },
        ] }),
        flow(`What it prints. The last line is the lab's own: it counts the`
          + ` conflicts and the headings.`),
        run({ stage: S, file: R('transact.txt'), by: 'TransactMain.java' }),
        flow(`And ${k('Main')}: one more requirement, and four ledger lines.`),
        fileBench({ stage: S, file: 'Main.java', notes: [
          { lines: String(at('Main.java', 'A client can group writes in a transaction')),
            text: `Requirement eighteen.` },
          { lines: String(at('Main.java', 'Session          14')),
            text: `The ledger: each new class, and the stage that added it.` },
        ] }),
        flow(`The core demo is the same in every stage, and the lab checks it`
          + ` against stage 1's recording:`),
        run({ stage: S, file: R('main.txt'), by: 'Main.java' }),
        p(`And the files this stage did not touch. Transactions reached no`
          + ` eviction rule, no expiry rule, not ${k('CacheBuilder')}, and none of the`
          + ` earlier entry files:`),
        pointedAt(S, Object.entries(src.readDiff(S).files)
          .filter(([, rec]) => rec.status !== 'new' && rec.status !== 'changed')
          .map(([file]) => ({ file, why: 'as unit thirteen left it' }))),
      ],
    },

    // ------------------------------------------------------------------ 11
    {
      id: 'against', kind: 'result', covers: ['F22', 'F23', 'F24', 'V12.01', 'V6.04'],
      short: 'Against every earlier concern',
      nofig: 'seven recordings, each forced by one program and each with its own'
        + ' question; the time line of a deadline is drawn in step 4',
      question: 'What happens when a transaction meets expiry, threads, the listener and a capacity?',
      parts: [
        p(`Each earlier concern is still on, and a transaction has to hold all of`
          + ` them. Seven meetings, each forced by one run of one program. None is`
          + ` timed.`),
        { part: 'x-expiry', title: 'Expiry: the deadline is fixed at the SET',
          html: X('expiry')
          + p(`The entry expired at tick ${n('10', S, R('x-expiry.txt'))}, four ticks`
            + ` after its COMMIT, and the listener was told ${k('EXPIRED')} once. The`
            + ` write committed after its own deadline never appeared and told`
            + ` nobody.`) },
        { part: 'x-expired', title: 'Expiry: a key that expires under an open transaction',
          html:
          predict({ id: 'p-x1',
            q: `Ann reads a price that has five ticks to live, and five ticks pass.`
              + ` Then she writes a total worked out from it and commits. Nobody`
              + ` wrote to the price. Accepted?`,
            keys: 'no|refus|conflict',
            a: `Refused. The price she saw had a version; now the key has no live`
              + ` value, which is version zero. Expiring counts as changing. Her`
              + ` total was built on a value the store no longer stands behind.` })
          + X('expired')
          + p(`${n('2', S, R('x-expired.txt'))} commits were refused, one for a key`
            + ` that was read and one for a key that was written over. The third`
            + ` case is the limit of a version number, owned here: a key that was`
            + ` absent when seen, was set by someone else, and expired again is`
            + ` absent both times. Absent has one number, zero, so the change went`
            + ` unseen. To catch it the cache would have to remember a version for`
            + ` keys it no longer holds.`) },
        { part: 'x-threads', title: 'Threads: two sessions committing one key',
          html:
          p(`A session belongs to one client and one thread. Many sessions share`
            + ` one cache, and the cache has one lock. Four threads, a session each,`
            + ` each adding one to the same counter in a transaction, and starting`
            + ` again on a conflict:`)
          + X('threads')
          + p(`${n('1000', S, R('x-threads.txt'))} increments, none lost. How many`
            + ` commits were refused and retried on the way differs from run to run,`
            + ` so the program does not print it. What this run does not prove: that`
            + ` a transaction that only reads sees one consistent moment. It does`
            + ` not. A set with no writes is never handed to the cache, so its reads`
            + ` are never checked.`) },
        { part: 'x-sweeper', title: 'Threads: a commit while the sweeper runs',
          html: X('sweeper')
          + p(`The sweeper thread takes the same lock as ${k('applyAll')}, so it`
            + ` runs before a commit or after it, never inside one.`
            + ` ${n('4000', S, R('x-sweeper.txt'))} entries went in as pairs and`
            + ` each left once, by expiry.`) },
        { part: 'x-exits', title: 'Exits: the listener hears a write at COMMIT',
          html:
          predict({ id: 'p-x2',
            q: `Ann's COMMIT is refused for a conflict. Her set also held a delete`
              + ` of another key. Is the listener told ${k('REMOVED')}?`,
            keys: 'no|not|nothing',
            a: `No. The check comes before the first change, so a refused set`
              + ` causes no exit, and the funnel of unit five has nothing to tell.` })
          + X('exits') },
        { part: 'x-evicted', title: 'Capacity on: an entry evicted under a transaction',
          html:
          p(`Sessions are written for the store, but nothing stops a caller putting`
            + ` one on a cache with a capacity. Then a key with a waiting write can`
            + ` be evicted before the COMMIT:`)
          + X('evicted')
          + p(`Evicted counts as changed, like expired. The transaction is refused`
            + ` and can start again.`) },
        { part: 'x-bounded', title: 'Capacity on: a set the cache has no room for',
          html:
          predict({ id: 'p-x3',
            q: `A budget of ten by weight. A set of two writes: the first weighs`
              + ` five, the second eleven, more than the whole budget. The version`
              + ` check passes. What is in the cache after the COMMIT is refused?`,
            keys: 'first|a|one|half',
            a: `The first write. The check loop tests versions, not room. The`
              + ` first write went in, the second was refused by the write path, and`
              + ` the ${k('throw')} left the first where it was.` })
          + X('bounded')
          + p(`This is the stage's weak spot, and it is better said than found. On`
            + ` a bounded cache, a write-set that is refused for room is not all or`
            + ` nothing: ${n('1', S, R('x-bounded.txt'))} of its two writes stayed.`
            + ` On the store, with no capacity, it cannot happen, and that is what`
            + ` the sheet's line on commits is checked on. To close it, the cache`
            + ` would have to decide room for the whole set before the first write:`
            + ` unit six's decide-then-mutate, for a set. The design names`
            + ` transactions as the key-value track, with no capacity set.`) },
      ],
    },

    // ------------------------------------------------------------------ 12
    {
      id: 'sheet', kind: 'result', covers: ['F24', 'K14', 'V12.01'],
      short: 'The wrong version, and the sheet',
      nofig: 'a wrong session shown whole beside its run, then the oracle\'s file;'
        + ' the layer it is compared with is drawn in step 2',
      question: 'Why not write straight into the cache and keep the old values for ROLLBACK?',
      parts: [
        { part: 'wrong', title: 'The version many people write first',
          html:
          p(`It is a real design, and databases use forms of it. Inside a`
            + ` transaction a write goes straight into the cache. The session`
            + ` remembers what each key held before, and ROLLBACK puts those values`
            + ` back. It is short, and a read needs no layers. That list of old`
            + ` values is an ${t('undo log')}.`)
          + fileBench({ stage: S, file: 'lab/u21/wrong/UndoLogSession.java', notes: [
            { lines: span('lab/u21/wrong/UndoLogSession.java', 'public void set(K key, V value)'),
              text: `The write is in the cache at once. Everyone can read it, and`
                + ` the listener is told.` },
            { lines: span('lab/u21/wrong/UndoLogSession.java', 'public void rollback()'),
              text: `It writes the old values back, whatever the keys hold by now.` },
          ] })
          + predict({ id: 'p-wrong',
            q: `${k('x')} is ${g(1)}. Ann, on the undo log: ${k('BEGIN')},`
              + ` ${k('SET x 2')}. Bob sets ${k('x')} to ${g(5)}. Ann says`
              + ` ${k('ROLLBACK')}. What is ${k('x')}?`,
            keys: '1|one',
            a: `${g(1)}. Her ROLLBACK put back what she remembered and wiped out`
              + ` bob's write, which was committed and had nothing to do with her.` })
          + run({ stage: S, file: R('wrong.txt'), by: 'lab/u21/drivers/WrongRun.java' })
          + p(`Three failures in one short script. Bob read a value that was never`
            + ` committed. The listener was told of a write that was then rolled`
            + ` back, three times in all against once. And`
            + ` the ROLLBACK erased another session's write. Real systems that keep`
            + ` an undo log also lock every key a transaction touches until it`
            + ` ends. Here that would mean a client who never commits holds those`
            + ` keys for ever, which is why this design keeps the writes outside.`) },
        { part: 'invariants', title: 'Three lines on the sheet',
          html:
          table(['', 'the promise', 'where it is checked'], [
            [k('I22'), 'no session ever reads another session\'s uncommitted write',
              'every get of three sessions is compared with a model of the'
              + ' committed store plus that session\'s own layers'],
            [k('I23'), 'after ROLLBACK the store is as it was',
              'after every operation the committed value of every key is compared'
              + ' with the model'],
            [k('I24'), 'a commit is all or nothing',
              'the model applies a set whole or refuses it whole; the cache must'
              + ' agree on which, and on every key afterwards'],
          ])
          + p(`The sheet itself, ${k('Invariants.java')}, did not change: these`
            + ` three are about what sessions see, not about the cache's own`
            + ` structure, so they are checked by the oracle's new run against a`
            + ` model. The model is two plain maps and the rules of a write-set`
            + ` written a second time, with no lock and no cache.`)
          + fileBench({ stage: S, file: 'lab/oracle/RandomOps.java', notes: [
            { lines: span('lab/oracle/RandomOps.java', 'private static final class Committed {'),
              text: `The model of the committed store: values, versions, and`
                + ` ${k('apply')}, which checks then writes.` },
            { lines: between('lab/oracle/RandomOps.java', 'private static void sessions(long seed)', 'String at = "op " + i + " ";'),
              text: `Three sessions on one store with no capacity, eight keys, a`
                + ` clock moved by hand.` },
            { lines: between('lab/oracle/RandomOps.java', 'String held = cache.peek(name);', 'sheet("sessions", seed, cache.audit());'),
              text: `After every operation: every key's committed value against`
                + ` the model, and the whole sheet of the earlier units.` },
          ] })
          + flow(`Its last line counts every run of the oracle, the earlier units'`
            + ` and this one:`)
          + run({ stage: S, file: R('oracle.txt'), by: 'lab/oracle/RandomOps.java' })
          + p(`What it does not prove: it runs the sessions on one thread, in a`
            + ` random order. The threads meeting is the run in the section above.`) },
      ],
    },

    // ------------------------------------------------------------------ 13
    {
      id: 'names', kind: 'result', covers: ['K14'],
      short: 'Patterns and principles',
      nofig: 'a table of names against code already drawn above',
      question: 'Which patterns and principles does this stage use?',
      parts: [
        p(`"Which patterns did you use, and why?" Each name below has code behind it`
          + ` in this stage, and each was built before it was named.`),
        table(['name', 'where in the code', 'the line to say', 'what it bought here',
          'where it would be wrong'], [
          [`Unit of work`,
            `${k('WriteLayer')}; ${k('Cache.applyAll')}`,
            `"A transaction collects its writes and hands them over once; the cache`
            + ` applies all of them or none."`,
            `isolation, ROLLBACK and a silent listener, with no code in the cache`
            + ` for any of the three`,
            `when a transaction must see other sessions' writes as they happen, or`
            + ` is too large to hold in memory`],
          [`Optimistic concurrency`,
            `${k('Node.version')}, ${k('WriteLayer.saw')}, the check loop in`
            + ` ${k('applyAll')}`,
            `"Nobody waits while a transaction is open. At COMMIT the versions it`
            + ` saw are compared; the first commit wins and the second starts`
            + ` again."`,
            `${n('1000', S, R('x-threads.txt'))} increments from four threads, none`
            + ` lost, and the lock is held only for the commit itself`,
            `when most transactions touch the same few keys: nearly every commit is`
            + ` refused and redone, and taking a lock first would be cheaper`],
          [`Strategy`,
            `${k('CommitRule')}, ${k('MergeIntoParent')}, ${k('CommitAll')}`,
            `"What COMMIT means when nested is a rule handed to the session. A new`
            + ` meaning is a new class."`,
            `the second brief's meaning was one new file; ${k('Session')} did not`
            + ` change for it`,
            `if there will only ever be one meaning: then it is an interface with`
            + ` one class behind it, and a method is enough`],
          [`Memento`,
            `the layer that ${k('applyAll')} returns`,
            `"Applying a write-set returns what it overwrote, as a write-set.`
            + ` Applying that one takes the first back."`,
            `nothing yet in this stage: no caller reads it. It is what the next`
            + ` unit's undo applies`,
            `when the state is large and the change small is exactly when it is`
            + ` right; it is wrong when what must be restored is not in the cache,`
            + ` such as a message already sent`],
          [`Tell, don't ask`,
            `${k('Session')} calls ${k('applyAll(set)')}; it does not call`
            + ` ${k('version')} and then decide`,
            `"The session hands over what it saw and the cache decides, because`
            + ` the check and the writes must be inside one hold of the lock."`,
            `the conflict check cannot be raced: there is no gap between it and the`
            + ` first write`,
            `for a plain read: asking is the point`],
          [`Single responsibility`,
            `${k('Session')} against ${k('Cache')}`,
            `"The cache knows entries and one lock. The session knows one client's`
            + ` open transactions. Neither knows the other's state."`,
            `the cache gained three methods and one field; no earlier method of it`
            + ` changed apart from one added line`,
            `splitting further, a class per command word, would scatter one small`
            + ` state machine over many files`],
          [`Open/closed principle`,
            `the ${k('strategies/')} folder against ${k('Session.commit')}`,
            `"A third meaning of COMMIT is a new rule class. The session is closed`
            + ` to edits for it."`,
            `${k('CommitAll')} was added without touching ${k('MergeIntoParent')}`
            + ` or the session`,
            `claimed for the stage as a whole: adding transactions did edit the`
            + ` cache, the node and the command line`],
          [`Dependency inversion`,
            `${k('Session')} holds a ${k('CommitRule')}, an interface`,
            `"The session depends on the question, not on either answer."`,
            `the lab runs one script under both rules by passing a different`
            + ` object`,
            `when the rule needs the session's private state: then it is not a`
            + ` separate thing`],
          [`Composition over inheritance`,
            `${k('Session.cache')}`,
            `"A session has a cache. No class extends ${k('Cache')}."`,
            `three sessions share one cache in the oracle's run`,
            `nowhere in this stage; a transactional subclass of the cache would`
            + ` give every client the same single layer`],
        ]),
        p(`And three names an interviewer may offer that this code does NOT have.`
          + ` Pessimistic locking: no key is locked while a transaction is open.`
          + ` Multi-version concurrency control: the cache keeps a number per`
          + ` entry, not old versions of the value, so a reader cannot be given the`
          + ` store as it was at its BEGIN. Two-phase commit: there is one cache`
          + ` and one lock; nothing has to be agreed between machines.`),
        say(`Transactions with BEGIN, COMMIT and ROLLBACK are asked for on a`
          + ` key-value store in the newer question-bank prompts from Zoho,`
          + ` Rippling, Amazon, Uber, Opendoor, Gojek, Coinbase and Wells Fargo;`
          + ` nested ones by Microsoft and by Heizen.`,
        { from: 'sourced', source: 'research/DELTA.md' }),
      ],
    },

    // ------------------------------------------------------------------ 14
    {
      id: 'rebuild', kind: 'practice', covers: ['K14', 'V12.01', 'V12.02', 'V12.03', 'F22', 'F23', 'F24'],
      short: 'Rebuild it, then an index by value',
      nofig: 'two drills: the reader produces the code, so nothing is drawn for them',
      question: 'Can you put transactions on your own cache, and keep an index true at COMMIT?',
      parts: [
        ladder([
          { name: 'Read', text: ' the eight steps above, each with its run.' },
          { name: 'Fill in', text: ' the lines of applyAll and of the session that'
            + ' carry the unit.' },
          { name: 'Cold', text: ' the stage from unit thirteen\'s; then an index'
            + ' by value in fifteen minutes.' },
        ]),
        p(`First the lines that carry the unit. In ${k('applyAll')}, four are`
          + ` blank: where the lock is taken, the test that refuses, the time, and`
          + ` the test that turns a write into a delete.`),
        completion({ stage: S, file: CACHE,
          from: at(CACHE, 'public WriteLayer<K, V> applyAll'),
          to: endOf(CACHE, 'public WriteLayer<K, V> applyAll'),
          blank: [at(CACHE, 'WriteLayer<K, V> before = new WriteLayer<>();') + 1,
            at(CACHE, 'if (current != saw.getValue()) {'),
            at(CACHE, 'long now = clock.now();'),
            at(CACHE, 'if (write.isDelete() || write.expiresAt <= now) {')],
          hint: 'Decide before you mutate, and take the time once for the set.' }),
        flow(`And in the session, the read: two lines.`),
        completion({ stage: S, file: SES,
          from: at(SES, 'public V get(K key)'), to: endOf(SES, 'public V get(K key)'),
          blank: [at(SES, 'if (!layer.contains(key)) continue;'),
            at(SES, 'if (!layers.isEmpty()) layers.peek().saw(key, cache.version(key));')],
          hint: 'Skip a layer that does not have the key. Note what you read from'
            + ' the cache.' }),
        p(`Then the rebuild. A follow-up reaches this stage; a round does not open`
          + ` here. So you start from unit thirteen's stage, not from an empty`
          + ` folder: copy ${k('prep/code/stages/stage-13-assembly')} (its`
          + ` ${k('models/')}, ${k('services/')}, ${k('strategies/')},`
          + ` ${k('repository/')} and ${k('Main.java')}) into`
          + ` ${k('prep/drills/u21')} and grow it. The path is the one you read:`),
        steps([
          `${k('Write')} and ${k('WriteLayer')}. Say why null means delete.`,
          `${k('Session')} with one layer: ${k('begin')}, ${k('get')}, ${k('set')},`
            + ` ${k('delete')}, ${k('rollback')}. Say what isolation cost you.`,
          `${k('Cache.applyAll')}: nodes before the lock, one hold of the lock.`
            + ` Say its cost before typing it.`,
          `The deadline: ${k('Write.expiresAt')}, ${k('Cache.clock()')}, the sum`
            + ` in ${k('set')}, the two lines in ${k('applyAll')}.`,
          `The version: ${k('Node.version')}, the counter, the one line in`
            + ` ${k('write')}, ${k('version(key)')}, ${k('saw')}, the check loop,`
            + ` ${k('ConflictException')}.`,
          `The stack: a deque of layers, ${k('absorb')}, ${k('depth()')}.`,
          `${k('CommitRule')} and its two classes; the second constructor; the`
            + ` ${k('try')} in ${k('commit')}.`,
          `${k('count()')}; then the session in ${k('CommandLoop')} and the three`
            + ` words.`,
        ]),
        cold({
          minutes: 25, stage: S, grader: 'lab/u21/drill/grade.sh',
          prompt: `Starting from a copy of unit thirteen's stage in`
            + ` ${k('prep/drills/u21')}: add transactions, nested, with both commit`
            + ` rules. No notes, no page.`,
          print: [
            'You have the cache of unit thirteen. Built with no capacity it is a'
              + ' key-value store.',
            'new Session<>(cache): get, set (with an optional time to live),'
              + ' delete, begin, commit, rollback, depth, count.',
            'Inside a transaction a session reads its own writes; nobody else'
              + ' does until COMMIT. The listener hears a write at COMMIT.',
            'COMMIT is applied whole or not at all, and nobody sees half of it.',
            'ROLLBACK drops the innermost open transaction. COMMIT or ROLLBACK'
              + ' with nothing open throws IllegalStateException("no transaction").',
            'A time to live counts from the SET. A write past its deadline at'
              + ' COMMIT never appears.',
            'If a key the transaction read or wrote has changed, expired or been'
              + ' evicted since it first saw it, COMMIT throws ConflictException,'
              + ' nothing of it is applied, and the transaction is closed.',
            'BEGIN inside BEGIN nests. new Session<>(cache) merges an inner'
              + ' COMMIT into the transaction around it.',
            'new Session<>(cache, new CommitAll<>()): one COMMIT saves every'
              + ' open transaction, an inner write winning, and closes them all.',
            'count(): the keys with a live value as this session sees them.',
            'CommandLoop: BEGIN, COMMIT, ROLLBACK; SET, GET and DEL go through'
              + ' the loop\'s session.',
          ],
        }),
        p(`Run the grader from this stage's folder,`
          + ` ${k('prep/code/stages/stage-14-transact')}. It reads your folder`
          + ` through ${k('Session')}, ${k('CacheBuilder')}, the cache's public`
          + ` methods, ${k('CommitAll')}, ${k('ConflictException')} and`
          + ` ${k('CommandLoop')}. It never looks at how a session keeps its`
          + ` writes. This is what it prints for the finished files of this stage:`),
        run({ stage: S, file: R('grade-reference.txt'),
          by: 'lab/u21/drill/grade.sh' }),
        p(`It cannot see WHERE your conflict check runs: a session that asks`
          + ` ${k('version')} and then calls ${k('applyAll')} passes all`
          + ` ${n('17', S, R('grade-reference.txt'))} checks, because they run on`
          + ` one thread. The check on that is the question you answered in step`
          + ` 5.`),
        { part: 'absorb', title: 'Fifteen minutes: an index by value, true at COMMIT',
          html:
          p(`The round's version of this unit is one sentence, late, with the clock`
            + ` running: "I also want to ask how many keys hold a given value". A`
            + ` map from a value to the keys that hold it is a`
            + ` ${t('value index')}. The catch is in the second half of the`
            + ` sentence: it must be true the moment a COMMIT returns, and show`
            + ` nothing of a transaction before that. Do it on your rebuilt stage,`
            + ` or on a copy of this stage's files.`)
          + cold({
            minutes: 15, stage: S, grader: 'lab/u21/drill/absorb.sh',
            prompt: `Add ${k('countOf(value)')} and ${k('keysOf(value)')} to the`
              + ` cache in ${k('prep/drills/u21')}. Say aloud, before you type,`
              + ` which two existing methods of the cache every entry passes`
              + ` through, coming and going.`,
            print: [
              'cache.countOf(value): how many live keys hold this value.'
                + ' cache.keysOf(value): those keys, as a Set.',
              'An overwrite moves the key from the old value to the new one. A'
                + ' delete, an expiry, an eviction and clear take it out.',
              'A transaction\'s waiting writes are not in the index. After'
                + ' COMMIT all of them are, and nobody sees half.',
              'A ROLLBACK and a refused COMMIT leave the index as it was.',
              'An entry past its deadline is not counted, even before the'
                + ' sweeper has removed it.',
              'It is one more thing kept true on a cache other threads are'
                + ' using.',
            ],
          })
          + p(`Before you start, the grader says this about the stage as it stands,`
            + ` with no such method in it. The last line is the lab's own: it`
            + ` records that the grader did refuse.`)
          + run({ stage: S, file: R('absorb-before.txt'),
            by: 'lab/u21/drill/absorb.sh' })
          + p(`And this about a reference answer, which is in the stage's lab and`
            + ` not on this page:`)
          + run({ stage: S, file: R('absorb-reference.txt'),
            by: 'lab/u21/drill/absorb.sh' })
          + check({
            q: `AFTER your attempt: did you write any code about transactions? And`
              + ` where did you update the index?`,
            a: `You should have written none. The index is updated in the two`
              + ` places every entry passes: the one write path, and the one way`
              + ` out. Both run under the lock. A transaction's writes are not in`
              + ` the cache until ${k('applyAll')}, so they are not in the index;`
              + ` ${k('applyAll')} holds the lock for the whole set, so nobody`
              + ` reads the index half way. "True at COMMIT and invisible before`
              + ` it" is answered by code that was already there. The one new`
              + ` decision is expiry: an entry past its deadline may still be in`
              + ` the map, so the count has to look at deadlines.` }) },
      ],
    },
  ],

  card: {
    one: 'A transaction is a stack of write layers outside the cache. COMMIT hands'
      + ' the cache one write-set; applyAll checks the versions the set saw and then'
      + ' applies every write, under one hold of the lock, or refuses all of it.',
    say: '"Writes wait in a layer that only the session reads, so isolation and'
      + ' rollback are free. Commit is one call: the cache compares the version of'
      + ' every key the transaction saw, and applies the whole set or none of it.'
      + ' First commit wins. Nested, an inner commit merges into its parent, or'
      + ' commits everything: that is a rule handed to the session."',
    carries: 'Decide, then mutate: the version check comes before the first write.'
      + ' The caller\'s code runs before the lock. The listener is told after it.'
      + ' A deadline is an absolute tick.',
    reverses: 'Until now every write was visible the moment it was made. Now a'
      + ' write can wait, and can be refused long after the SET that made it.',
  },
};
