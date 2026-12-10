'use strict';
// Unit 3: entries that expire, grown on unit two's cache in seven steps. Nothing is
// shown finished first: the deadline, the clock, find, the heap, the checks on a
// pair, the sweep, the expiry policy and the cache builder each arrive at the step whose
// run needed them. The stage's files come last.

const {
  c3, t, k, n, g, p, steps, table, fileBench, flow, pointedAt, diffBench, run,
  stepper, predict, check, say, defend, decisions, figure, completion, cold, ladder,
} = require('../dsl');

const S = 'stage-03-expiry';
const R = name => 'lab/u03/runs/' + name;
const STEP = (no, file) => `lab/u03/steps/s${no}/${file || 'Cache.java'}`;
const stepRun = (no, opts) => run({ stage: S, file: R(`s${no}.txt`),
  by: STEP(no, 'Run.java'), ...(opts || {}) });
const between = (a, fromA, toA, b, fromB, toB, labelA, labelB) => diffBench({
  broken: { stage: S, file: STEP(a), from: fromA, to: toA, word: `step ${a}`,
    label: labelA || `step ${a}` },
  fixed: { stage: S, file: STEP(b), from: fromB, to: toB, word: `step ${b}`,
    label: labelB || `step ${b}` } });

const SVG_G = '<g font-family="IBM Plex Sans, sans-serif" font-size="13"'
  + ' fill="currentColor">';
const MONO = 'font-family="IBM Plex Mono, monospace"';
const ARROW = id => `<defs><marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5"
 markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z"
 fill="currentColor"/></marker></defs>`;
const box = (x, y, w, h, extra) => `<rect x="${x}" y="${y}" width="${w}" height="${h}"
 rx="6" fill="none" stroke="currentColor" ${extra || ''}/>`;
const tickMark = (x, y, label) => `<line x1="${x}" y1="${y - 5}" x2="${x}" y2="${y + 5}"
 stroke="currentColor"/><text x="${x - 8}" y="${y + 22}" ${MONO} font-size="12">${label}</text>`;

// ---------------------------------------------------------------- the drawings

const figLife = figure({
  caption: 'One entry, put when the clock starts, with ten ticks to live. Until its'
    + ' deadline a read returns it. From the deadline on it is dead, but nothing'
    + ' happens at that moment: the cache is not woken by the clock. The entry stays'
    + ' in the map until something looks at it. Here that is a read two ticks later,'
    + ' which finds it dead, removes it and answers null.',
  svg: `<svg viewBox="0 0 820 190" role="img" aria-label="A time line from tick 0 to
 tick 14. A solid bar from 0 to 10 is labelled live: a read returns it. A dashed bar
 from 10 to 12 is labelled dead, still held. At tick 12 an arrow labelled get a points
 at the line: found dead, removed, null.">${ARROW('u3a')}${SVG_G}
<line x1="60" y1="120" x2="780" y2="120" stroke="currentColor"/>
${[0, 2, 4, 6, 8, 10, 12, 14].map(i => tickMark(60 + i * 50, 120, i)).join('')}
<rect x="60" y="84" width="500" height="22" rx="4" fill="none" stroke="currentColor"
 stroke-width="2" style="stroke: var(--hot)"/>
<text x="230" y="76" font-size="12" style="fill: var(--hot)">live: a read returns it</text>
<rect x="560" y="84" width="100" height="22" rx="4" fill="none" stroke="currentColor"
 stroke-dasharray="5 4" style="stroke: var(--cold)"/>
<text x="552" y="76" font-size="12" style="fill: var(--cold)">dead, still held</text>
<text x="46" y="50" ${MONO} font-size="12">put a, 10 ticks</text>
<line x1="60" y1="56" x2="60" y2="80" stroke="currentColor" marker-end="url(#u3a)"/>
<text x="610" y="30" ${MONO} font-size="12">get a</text>
<line x1="660" y1="36" x2="660" y2="80" stroke="currentColor" marker-end="url(#u3a)"/>
<text x="672" y="52" font-size="12" opacity="0.75">found dead: removed,</text>
<text x="672" y="68" font-size="12" opacity="0.75">the answer is null</text>
<text x="500" y="168" font-size="12" opacity="0.75">the deadline: expiresAt</text>
<line x1="560" y1="156" x2="560" y2="128" stroke="currentColor" stroke-dasharray="3 3"/>
</g></svg>`,
});

const figDoors = figure({
  caption: 'The three moments at which a dead entry leaves. None of them is "when its'
    + ' time runs out": the cache only acts when it is called. A read looks at one'
    + ' key. A write asks the heap for what is due, a bounded number. A sweep is the'
    + ' same question asked by the owner of the cache. All three end at the same two'
    + ' lines: out of the map, and the rule is told.',
  svg: `<svg viewBox="0 0 860 250" role="img" aria-label="Three boxes on the left: a
 read of that key, through find; any write, through the purge, at most sixteen; a
 call to sweep, as many as it is told. Each has an arrow to one box on the right: the
 entry leaves, map.remove and policy.onRemove.">${ARROW('u3b')}${SVG_G}
${[['a read or a write of THAT key', 'find(key): one map lookup, one comparison'],
    ['any write', 'expireDue(16): the heap says who is due'],
    ['a call from outside', 'sweep(maxWork): the same, as many as asked']]
    .map(([head, sub], i) => box(20, 20 + i * 76, 400, 58)
    + `<text x="36" y="${44 + i * 76}" font-weight="600">${head}</text>
<text x="36" y="${64 + i * 76}" font-size="12" opacity="0.75">${sub}</text>
<line x1="424" y1="${49 + i * 76}" x2="596" y2="125" stroke="currentColor"
 marker-end="url(#u3b)"/>`).join('')}
${box(600, 84, 240, 82, 'stroke-width="2"')}
<text x="616" y="110" font-weight="600">the entry leaves</text>
<text x="616" y="132" ${MONO} font-size="12">map.remove(key)</text>
<text x="616" y="150" ${MONO} font-size="12">policy.onRemove(node)</text>
</g></svg>`,
});

const figStale = figure({
  caption: 'A pair is a note made when the deadline was set: "look at this node at'
    + ' tick ten". The node moved on: it was written again and is good for eight'
    + ' ticks more. The pair is not searched for and corrected. When it comes to the'
    + ' top, the cache reads the node, believes the node, and pushes a new pair for'
    + ' the deadline the node has now.',
  svg: `<svg viewBox="0 0 820 210" role="img" aria-label="On the left the heap with
 one pair: deadline 10, node x. An arrow from the pair to the node x on the right,
 whose own field says expiresAt 18. Below, the two questions asked of a pair at the
 top: is this node still the one in the map, and has its deadline really passed.">
${ARROW('u3c')}${SVG_G}
${box(30, 40, 230, 90, 'stroke-dasharray="5 4"')}
<text x="44" y="62" ${MONO} font-weight="600">the heap</text>
${box(50, 76, 150, 38)}
<text x="64" y="100" ${MONO}>(10, node x)</text>
<line x1="204" y1="95" x2="476" y2="95" stroke="currentColor" marker-end="url(#u3c)"/>
<text x="270" y="86" font-size="12" opacity="0.75">points at the node itself</text>
${box(480, 60, 230, 70, 'stroke-width="2"')}
<text x="496" y="86" ${MONO} font-weight="600">node x</text>
<text x="496" y="110" ${MONO} font-size="12" style="fill: var(--hot)">expiresAt = 18</text>
<text x="30" y="168" font-size="12">at the top, two questions: is this node still the one the map holds for its key?</text>
<text x="30" y="190" font-size="12">has ITS deadline passed? If not, and it has one, push a pair for the deadline it has now.</text>
</g></svg>`,
});

const lane = (y, label, bars, reads) => `<text x="20" y="${y - 22}" font-weight="600">${label}</text>
<line x1="60" y1="${y + 30}" x2="780" y2="${y + 30}" stroke="currentColor"/>
${[0, 8, 10, 16, 18, 26].map(i => tickMark(60 + i * 26, y + 30, i)).join('')}
${bars.map(([from, to, cls]) => `<rect x="${60 + from * 26}" y="${y}" width="${(to - from) * 26}"
 height="18" rx="4" fill="none" stroke="currentColor" ${cls}/>`).join('')}
${reads.map(([at, word]) => `<text x="${60 + at * 26 - 4}" y="${y - 6}" ${MONO}
 font-size="11">${word}</text>`).join('')}`;

const figPolicies = figure({
  caption: 'The same entry, put when the clock starts with ten ticks to live, and'
    + ' read twice, eight ticks apart, under the two policies. Counted from the'
    + ' write, the first read changes nothing and the second finds it dead. Counted'
    + ' from the last use, each read starts ten ticks again.',
  svg: `<svg viewBox="0 0 820 250" role="img" aria-label="Two time lines. The upper,
 expire after write: live from 0 to 10; a read at 8 is a hit; a read at 16 is a miss.
 The lower, expire after access: live from 0 to 10, then a read at 8 extends it to
 18, then a read at 16 extends it to 26.">${SVG_G}
${lane(50, 'expire after write', [[0, 10, 'stroke-width="2" style="stroke: var(--hot)"']],
    [[8, 'get: hit'], [16, 'get: null']])}
${lane(160, 'expire after access', [[0, 8, 'stroke-width="2" style="stroke: var(--hot)"'],
    [8, 16, 'stroke-width="2" style="stroke: var(--hot)"'],
    [16, 26, 'stroke-width="2" style="stroke: var(--hot)"']],
  [[8, 'get: hit, until 18'], [16, 'get: hit, until 26']])}
</g></svg>`,
});

// ---------------------------------------------------------------- the page

module.exports = {
  repMinutes: 40,
  lede: `You hold the cache of unit two: a map, an eviction rule behind an interface,
four rules. An interviewer now says "entries should expire", then "an expired entry
must not take up room", then "expire it ten minutes after its last use". Seven small
steps put expiry INTO that cache, so that the rule, LFU's counts and the capacity all
still hold with it switched on. Every step is a program that was run, every name
arrives at the step that needed it, and the stage's files come last.`,

  sections: [
    // ------------------------------------------------------------------ 1
    {
      id: 'deadline', kind: 'mechanism', covers: ['K03', 'V3.01'],
      short: 'An entry is given a time',
      question: 'Where does a deadline live, and who reads the time?',
      parts: [
        p(`A ${t('time to live')}, ${t('TTL')}, is how long an entry may be returned`
          + ` after it is written. The caller says it at the put: this key, this`
          + ` value, ten ticks. After that the entry has ${t('expired')}: a read`
          + ` must not return it. The moment at which that happens, the time of`
          + ` the write plus the time to live, is the entry's ${t('deadline')}.`),
        say(`Expiry is a family of its own in the newer question-bank rows, and`
          + ` the form it is asked in is "an LRU cache with per-entry TTL":`
          + ` ${k('get')}, and a ${k('put')} that takes the time.`,
        { from: 'sourced', source: 'research/DELTA.md' }),
        { part: 'step1', title: 'Step 1: a deadline on the node, and a clock to read',
          html:
          p(`Start from unit two's stage as it stands and ask it for what the`
            + ` interviewer asked:`)
          + fileBench({ stage: S, file: 'lab/u03/steps/s1need/Use.java', notes: [
            { lines: '12-12', text: `A key, a value and a time to live.` },
          ] })
          + flow(`Compiled against unit two's stage, the compiler answers:`)
          + run({ stage: S, file: R('need-s1.txt'),
            by: 'lab/u03/steps/s1need/Use.java' })
          + p(`So ${k('put')} gets a third argument. Three things have to be decided`
            + ` before it can do anything with it.`)
          + steps([
            `<b>What is stored.</b> Not the time to live itself but the moment it`
              + ` ends: the deadline. Then a read needs one comparison and no`
              + ` arithmetic.`,
            `<b>Where it is stored.</b> On the node, beside the key and the value:`
              + ` a field, ${k('expiresAt')}. The map already leads to the node, so`
              + ` the deadline costs no second lookup. Unit two put LFU's count and`
              + ` CLOCK's bit there for the same reason.`,
            `<b>What "never" is.</b> An entry put with no time to live must behave`
              + ` exactly as before. Its deadline is the largest number a`
              + ` ${k('long')} holds, so the same comparison is true for ever and`
              + ` there is no second code path. The caller writes that as a time to`
              + ` live of zero, named ${k('NO_TTL')}.`,
          ])
          + predict({ id: 'p3-clock',
            q: `The cache must know what time it is. The obvious line is`
              + ` ${k('System.currentTimeMillis()')} inside ${k('get')}. Then how`
              + ` does a test show that an entry with ten minutes to live is gone`
              + ` after ten minutes?`,
            keys: 'sleep|wait|cannot|ten minutes',
            a: `It waits ten minutes, or it cannot. With a shorter time it sleeps`
              + ` and hopes the machine was not busy. A cache that reads the time`
              + ` itself can only be tested by waiting.` })
          + p(`So the cache does not fetch the time. It is HANDED something that`
            + ` tells the time, and a test hands it one that moves only when told.`
            + ` Handing an object what it depends on, instead of letting it reach`
            + ` for it, is called ${t('injection')}; here it is an`
            + ` ${t('injected clock')}.`)
          + fileBench({ stage: S, file: 'models/Clock.java', notes: [
            { lines: '8-8', text: `All the cache needs: a number that only grows.`
              + ` The unit is the caller's; the cache adds and compares.` },
            { lines: '10-10', text: `The clock a caller gets when they hand none in:`
              + ` the machine's, in milliseconds.` },
          ] })
          + flow(`And the one a demo and a test hand in:`)
          + fileBench({ stage: S, file: 'models/ManualClock.java', notes: [
            { lines: '7-7', text: `Not a plain ${k('long')}: the next unit moves`
              + ` the clock from one place while the cache reads it from another,`
              + ` and this class is ready for that. Nothing in this unit needs`
              + ` it.` },
            { lines: '13-15', text: `Time passes when this is called and at no`
              + ` other moment. A unit of it is called a tick on this page.` },
          ] })
          + flow(`Now the cache. This is unit two's ${k('Cache')} with the lines of`
            + ` this step added; each has a note.`)
          + fileBench({ stage: S, file: STEP(1), notes: [
            { lines: '20-21', text: `The caller's word for "no time to live", and`
              + ` the deadline that never comes.` },
            { lines: '26-26', text: `The clock, handed in.` },
            { lines: '32-34', text: `Unit two's constructor, kept. It hands on the`
              + ` machine's clock.` },
            { lines: '36-43', text: `New: a THIRD constructor argument. Remember`
              + ` that it is the third; step 7 comes back to it.` },
            { lines: '48-53', text: `The check, before the rule is told anything.`
              + ` A node whose deadline is not after now is dead: it leaves the map,`
              + ` the rule is told it left, and the caller gets what a miss gets.` },
            { lines: '74-76', text: `Unit two's ${k('put')}, kept: no time to`
              + ` live.` },
            { lines: '91-91', text: `An update sets a new deadline, counted from`
              + ` now.` },
            { lines: '94-94', text: `So does an insert.` },
          ] })
          + predict({ id: 'p3-s1',
            q: `Capacity ${g(3)}, the clock at ${g(0)}. Put ${k('a')} for ${g(10)}`
              + ` ticks. What does ${k('get a')} return at tick ${g(9)}, and at tick`
              + ` ${g(10)}? And what is ${k('size()')} at tick ${g(10)} BEFORE that`
              + ` read?`,
            keys: '1|null|3|still',
            a: `At tick ${g(9)} the value. At tick ${g(10)} null: the deadline is`
              + ` the first tick at which the entry is dead. Before the read,`
              + ` ${k('size()')} still counts it. Nothing happened inside the cache`
              + ` when the clock reached ${g(10)}; the read is what removed it.` })
          + predict({ id: 'p3-s1b',
            q: `Later in the same run ${k('d')} is put for ${g(5)} ticks, five`
              + ` ticks pass, and nobody reads ${k('d')}. Does ${k('keys()')}`
              + ` list it?`,
            keys: 'yes|still|listed|held',
            a: `Yes. Only a read of ${k('d')} would notice. ${k('keys()')} walks`
              + ` the rule's order and never looks at a deadline.` })
          + stepRun(1)
          + figLife
          + p(`Checking the deadline only when someone looks is called`
            + ` ${t('lazy expiry')}. Its cost is one comparison per read. Its`
            + ` weakness is the last two lines of the run: ${k('d')} is dead and`
            + ` still held, and ${k('size()')} counts it. Step 3 and step 5 are`
            + ` about that.`)
          + check({
            q: `Why does the read REMOVE the dead entry? It could just return null`
              + ` and leave it.`,
            a: `It could, and callers would see the same answers. But the node`
              + ` would stay in the map and in the rule's order, holding one of the`
              + ` capacity's places, and every later read of that key would find it`
              + ` and compare again. The read has the node in its hand and knows it`
              + ` is dead; removing it there costs two lines.` })
          + decisions({
            title: 'What step 1 has decided',
            rows: [
              [`Is an entry returned AT its deadline?`, `No. Put at ${g(0)} for`
                + ` ${g(10)}: live through tick ${g(9)}, dead from tick ${g(10)}.`,
              `step 1's run, the two reads of ${k('a')}`],
              [`What does a time to live of zero mean?`, `It never expires. So`
                + ` does a negative one.`, `step 1's run: ${k('c')}, a million`
                + ` ticks later`],
              [`What does an expired entry look like to a caller?`, `Like a key`
                + ` that was never put: null.`, `step 1's run`],
            ],
            where: `The same decision at more length, and the order "is it there,`
              + ` is it live, then tell the rule":`
              + ` ${c3('u19', 'expiry', 'an entry that expires')} and`
              + ` ${c3('u19', 'ttlfirst', 'the deadline is checked first')}.`,
          })
          + say(`The deadline is a field on the node, the time comes from a clock`
            + ` that is handed in, and a read checks the deadline before it tells`
            + ` the rule anything. In the run the entry was returned at tick`
            + ` ${n('9', S, R('s1.txt'))} and not at tick`
            + ` ${n('10', S, R('s1.txt'))}, with no waiting anywhere.`,
          { from: 'measured', stage: S, run: R('s1.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 2
    {
      id: 'find', kind: 'mechanism', covers: ['K03', 'F01'],
      short: 'A write meets a dead entry',
      nofig: 'the step is two short code changes shown side by side and a run; the'
        + ' drawing of where a dead entry leaves is in the next section',
      question: 'Is a put on an expired key an update or an insert?',
      parts: [
        { part: 'step2', title: 'Step 2: one place that says "is it live?"',
          html:
          p(`Step 1 put its check in ${k('get')}. But ${k('put')} looks the key up`
            + ` too, to tell an update from an insert, and it still uses the map`
            + ` directly. So a put on a dead key finds the dead node.`)
          + predict({ id: 'p3-s2a',
            q: `Least frequently used. ${k('a')} is put for ${g(5)} ticks and read`
              + ` twice, so its count is ${g(3)}. Five ticks pass; it is dead. Now`
              + ` ${k('put a')} again. Step 1's ${k('put')} finds the node in the`
              + ` map. What does it tell the rule, and what is ${k('a')}'s count`
              + ` afterwards?`,
            keys: 'onAccess|4|four|used',
            a: `${k('onAccess(a)')}: "this node was used". The count goes to`
              + ` ${g(4)}. A dead entry was promoted, and the new value starts life`
              + ` with a count earned by a value that no longer exists.` })
          + stepRun(2, { from: 1, to: 4 })
          + p(`The entry that was just put again, with a brand-new value, stays;`
            + ` ${k('b')}, which is younger and alive, leaves. An expired entry`
            + ` must count as ABSENT everywhere, not only in ${k('get')}. Copying`
            + ` the five lines of the check into ${k('put')} would work, and the`
            + ` next method that looks a key up would need them again.`)
          + predict({ id: 'p3-s2b',
            q: `The check is five lines inside ${k('get')}, and ${k('put')} needs`
              + ` the same five. Where do they go so that the NEXT method that`
              + ` looks a key up cannot forget them?`,
            keys: 'method|private|one place|helper|find',
            a: `Into one private method that takes a key and returns the node`
              + ` only if it is live. ${k('get')} and ${k('put')} call it instead`
              + ` of the map; so will every method a later unit adds.` })
          + p(`So the check moves into one private method, ${k('find')}, and every`
            + ` lookup of a key by a caller goes through it.`)
          + between(1, 47, 59, 2, 47, 54, 'step 1: get', 'step 2: get')
          + flow(`The method itself, placed after ${k('keys()')}:`)
          + between(1, 65, 72, 2, 60, 79, 'step 1', 'step 2: find')
          + flow(`And the one line of ${k('put')} that looked in the map:`)
          + between(1, 82, 83, 2, 89, 90, 'step 1: put', 'step 2: put')
          + p(`${k('find')} is constant time: one map lookup and one comparison,`
            + ` and when the entry is dead, one removal from the map and one from`
            + ` the rule, which unit two made constant for every rule.`)
          + predict({ id: 'p3-s2c',
            q: `The same operations on step 2's cache. What does the rule hear at`
              + ` the second ${k('put a')}, what is ${k('a')}'s count after it, and`
              + ` who leaves when ${k('b')} and ${k('c')} are put?`,
            keys: 'onRemove|onInsert|1|one|a',
            a: `${k('onRemove(a)')}, then ${k('onInsert(a)')}: the dead node`
              + ` leaves and a new one arrives with a count of one. Then ${k('a')}`
              + ` and ${k('b')} both have a count of one, and ${k('a')} is the`
              + ` older of the two, so ${k('a')} leaves.` })
          + stepRun(2, { from: 5, to: 7, caption: 'the rest of the same run' })
          + check({
            q: `${k('keys()')}, ${k('size()')} and ${k('audit()')} do not go`
              + ` through ${k('find')}. What can they show that a caller might not`
              + ` expect?`,
            a: `A dead entry that nobody has looked at yet. ${k('size()')} counts`
              + ` it and ${k('keys()')} lists it, as step 1's run showed for`
              + ` ${k('d')}. They report what is HELD, not what is live. A caller`
              + ` who needs the live count calls the sweep of step 5 first.` })
          + say(`Every lookup of a key goes through one private method, find. An`
            + ` expired entry leaves there and counts as absent, so a put on a`
            + ` dead key is an insert: in the run its LFU count went from`
            + ` ${n('4', S, R('s2.txt'))}, inherited from the dead value, to`
            + ` ${n('1', S, R('s2.txt'))}.`,
          { from: 'measured', stage: S, run: R('s2.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 3
    {
      id: 'heap', kind: 'mechanism', covers: ['V3.03', 'F02', 'S6', 'K03'],
      short: 'The dead that nobody reads',
      question: 'Who removes an expired entry that is never asked for again?',
      parts: [
        { part: 'step3', title: 'Step 3: a heap of deadlines, asked at each write',
          html:
          p(`Lazy expiry only removes what someone looks at. An entry that expires`
            + ` and is never read again stays for ever. In a full cache that is`
            + ` worse than wasted memory:`)
          + predict({ id: 'p3-s3a',
            q: `Capacity ${g(3)}, least recently used: put ${k('a')}; put ${k('b')}`
              + ` for ${g(5)} ticks; put ${k('c')}; get ${k('b')}. Five ticks pass,`
              + ` so ${k('b')} is dead. Now put ${k('d')}. Step 2's cache is full.`
              + ` Who leaves?`,
            keys: 'a',
            a: `${k('a')}. The rule's coldest node is ${k('a')}: ${k('b')} was`
              + ` read last, so it is the hottest. A live entry is evicted while a`
              + ` dead one keeps its place.` })
          + stepRun(3, { from: 1, to: 4 })
          + p(`The put needs to know which entries are dead WITHOUT being told`
            + ` their keys. Walking the whole map on every write would find them,`
            + ` at a cost that grows with the cache. What is wanted is "the entry`
            + ` with the earliest deadline", and a structure that keeps the`
            + ` smallest of many numbers at the top is a ${t('heap')}: Java's`
            + ` ${k('PriorityQueue')}. Say its costs before typing it: looking at`
            + ` the top is constant; adding one, or taking the top off, is`
            + ` logarithmic in the number of pairs.`)
          + fileBench({ stage: S, file: 'models/ExpiryHeap.java', notes: [
            { lines: '13-14', text: `What the heap holds: a deadline and the node`
              + ` it was written for. A pair, on this page.` },
            { lines: '16-17', text: `Ordered by the deadline, earliest at the`
              + ` top.` },
            { lines: '19-21', text: `Logarithmic. The deadline is COPIED out of`
              + ` the node at this moment; step 4 is about what that means.` },
            { lines: '27-31', text: `The one question the cache asks: "is anything`
              + ` due?" A constant-time look at the top; only a pair that is due`
              + ` is taken off, which is logarithmic.` },
            { lines: '33-35', text: `Nothing in the cache calls this. The lab's`
              + ` programs count pairs with it.` },
            { lines: '38-42', text: `For the invariant sheet, further down. Not`
              + ` on any path a caller uses.` },
          ] })
          + flow(`The cache gets the heap as a field, pushes a pair whenever a put`
            + ` sets a deadline, and at the START of every put removes what is`
            + ` due. Left: step 2. Right: step 3.`)
          + between(2, 20, 26, 3, 21, 30, 'step 2: the fields', 'step 3: the fields')
          + between(2, 85, 105, 3, 89, 124, 'step 2: put', 'step 3: put, and the purge')
          + predict({ id: 'p3-s3b',
            q: `The purge is at the start of ${k('put')}, before the cache asks`
              + ` whether it is full. Why before, and why does the loop stop at`
              + ` ${k('PURGE')}?`,
            keys: 'room|free|bound|one put|thousand',
            a: `Before, because every dead entry removed is a free place: the put`
              + ` may then need no eviction at all. Bounded, because a thousand`
              + ` entries can expire at the same tick, and the one caller whose`
              + ` put comes next should not pay for all of them. Each write clears`
              + ` a few; the rest wait for the next write.` })
          + stepRun(3, { from: 5, to: 11, caption: 'the rest of the same run' })
          + figDoors
          + say(`A put first clears up to sixteen entries the heap says are due,`
            + ` so a live entry is never evicted while a dead one holds a place.`
            + ` In the run one write cleared ${n('16', S, R('s3.txt'))} of a`
            + ` hundred dead entries and ${n('7', S, R('s3.txt'))} writes cleared`
            + ` them all.`, { from: 'measured', stage: S, run: R('s3.txt') }) },

        { part: 'step4', title: 'Step 4: a pair is a note from the past',
          html:
          p(`Step 3 removes whatever the heap hands it. But a pair was written`
            + ` when the deadline was set, and the entry has gone on living since.`
            + ` Three things can have happened to it by the time its pair comes to`
            + ` the top.`)
          + predict({ id: 'p3-s4a',
            q: `Put ${k('x')} for ${g(10)} ticks at tick ${g(0)}. At tick ${g(8)}`
              + ` put ${k('x')} again for ${g(10)}: it is now good until ${g(18)}.`
              + ` At tick ${g(12)} someone puts ${k('y')}. What does step 3's purge`
              + ` do, and what does ${k('get x')} return?`,
            keys: 'null|removed|remove',
            a: `The pair written at tick ${g(0)} says "${g(10)}", and ${g(10)} has`
              + ` passed. The purge removes ${k('x')}. The read returns null for an`
              + ` entry with six ticks left.` })
          + stepRun(4, { from: 1, to: 10 })
          + p(`Case C is the loudest: the entry had already left through a read,`
            + ` so the purge told the rule to forget a node it had forgotten, and`
            + ` the list threw. Cases A and B are the dangerous ones: no error,`
            + ` just a live entry gone. Case D is the quiet cost: a pair pushed on`
            + ` every write, one node, a thousand pairs.`)
          + p(`A pair that no longer says the truth about its node is`
            + ` ${t('stale')}. There are two ways to deal with them. Find the`
            + ` old pair and take it out whenever a deadline changes: a heap`
            + ` cannot find a pair without looking at all of them. Or leave it,`
            + ` and when it comes to the top, CHECK it against the node before`
            + ` believing it. The node always holds the truth, and the pair points`
            + ` at the node.`)
          + figStale
          + between(3, 113, 124, 4, 114, 134, 'step 3: the purge',
            'step 4: the purge checks the pair')
          + p(`With the checks in place, the second question is when a pair must`
            + ` be PUSHED. The purge only needs to be woken no later than the true`
            + ` deadline: if it is woken early, it pairs the node again. So a put`
            + ` pushes a pair only when the deadline moved EARLIER than the one the`
            + ` node had; a node with no deadline had "never", so its first`
            + ` deadline always counts as earlier.`)
          + between(3, 100, 111, 4, 100, 112, 'step 3: the end of put',
            'step 4: the end of put')
          + stepRun(4, { from: 11, to: 20, caption: 'the rest of the same run' })
          + check({
            q: `The first check compares NODES, ${k('map.get(node.key) != node')},`
              + ` not keys. Which of the three cases needs that?`,
            a: `Case C. The key ${k('k')} is in the map again, but as a different`
              + ` node: the old one left through a read. A check on the key alone`
              + ` would see "${k('k')} is held" and go on to judge the NEW entry by`
              + ` the old node's deadline. Comparing the node says: this pair is`
              + ` about an entry that is gone.` })
          + p(`What it costs in memory, read off the fields and not measured: each`
            + ` entry carries its deadline on the node, eight bytes, and from step`
            + ` 6 its time to live, eight more. Each entry that expires also has`
            + ` at least one pair: a small object holding a number and a reference.`
            + ` Stale pairs are extra, and they stay until their own deadline`
            + ` comes to the top. What a run can show is how many there are:`)
          + say(`Heap pairs are never searched for and removed. A pair is checked`
            + ` when it comes to the top: if its node has left it is dropped, if`
            + ` the deadline moved out it is pushed again. So a put pushes only`
            + ` when the deadline moved earlier: a thousand writes of one key left`
            + ` ${n('1', S, R('s4.txt'))} pair where pushing every time left`
            + ` ${n('1000', S, R('s4.txt'))}.`,
          { from: 'measured', stage: S, run: R('s4.txt') }) },

        { part: 'step5', title: 'Step 5: a sweep, by a call',
          html:
          p(`The purge runs inside ${k('put')}. A cache that is only read, or not`
            + ` touched at all, never runs it.`)
          + stepRun(5, { from: 1, to: 4 })
          + p(`The private method that does the work already exists and already`
            + ` takes a bound. The owner of the cache gets a public door to it and`
            + ` decides when to call it and how much work one call may do: from a`
            + ` timer, from an idle moment, before reading ${k('size()')}. It is`
            + ` called a ${t('sweep')} of the expired. The cache runs nothing in`
            + ` the background in this stage: it acts only when it is called.`)
          + between(4, 110, 114, 5, 110, 122, 'step 4', 'step 5: sweep')
          + stepRun(5, { from: 5, to: 7, caption: 'the rest of the same run' })
          + check({
            q: `Why does ${k('sweep')} take ${k('maxWork')} and return a number,`
              + ` when "clear everything" would be simpler to call?`,
            a: `Because the caller is the one who knows how long it may take. A`
              + ` sweep with no bound holds the cache for as long as there are`
              + ` dead entries; from the next unit on, nobody else can use it`
              + ` meanwhile. The number returned tells the caller whether to come back:`
              + ` a result equal to the bound means there may be more.` })
          + decisions({
            title: 'What the three steps have decided',
            rows: [
              [`When does a dead entry leave?`, `When its key is looked up, at the`
                + ` start of any put (sixteen at most), or when ${k('sweep')} is`
                + ` called.`, `the runs of step 1, step 3 and step 5`],
              [`Who leaves first from a full cache, a dead entry or the coldest`
                + ` live one?`, `The dead one.`, `step 3's run`],
              [`Does ${k('size()')} count the dead?`, `Yes, until one of the three`
                + ` moments above.`, `step 5's run, the first line`],
            ],
            where: `The three ways of removing the expired, and a sweep that is`
              + ` called on a timer:`
              + ` ${c3('u21', 'removal', 'clearing on a timer, on a write, and with a heap')}.`,
          })
          + say(`Expiry here is three things: a lazy check on every lookup, a`
            + ` bounded purge at the start of every write, and a sweep the owner`
            + ` calls. Without the sweep, three dead entries were still held a`
            + ` million ticks later; ${k('sweep(2)')} cleared`
            + ` ${n('2', S, R('s5.txt'))} and the next call the last one.`,
          { from: 'measured', stage: S, run: R('s5.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 4
    {
      id: 'policy', kind: 'mechanism', covers: ['V3.02', 'K03'],
      short: 'Counted from the last use',
      question: 'What if the time should start again at every read?',
      parts: [
        say(`"Expire an entry some time after it was last ACCESSED", as a setting`
          + ` of the cache, is in a PhonePe machine-coding brief among the newer`
          + ` question-bank rows.`, { from: 'sourced', source: 'research/DELTA.md' }),
        { part: 'step6', title: 'Step 6: three events, and who decides the deadline',
          html:
          p(`A login session should end ten minutes after the user last did`
            + ` something, not ten minutes after they logged in. Step 5's cache`
            + ` counts from the write:`)
          + stepRun(6, { from: 1, to: 3 })
          + p(`The smallest change is a boolean in the cache and an ${k('if')} in`
            + ` ${k('get')}. Unit two met this shape: one question with more than`
            + ` one answer, asked at fixed points. There the question was "who`
            + ` leaves?"; here it is "what is the deadline now?", and it is asked`
            + ` at three events.`)
          + table(['the event', 'counted from the last write', 'counted from the last use'], [
            [`the entry is created`, `now plus its time to live`,
              `now plus its time to live`],
            [`the entry is written again`, `now plus its time to live`,
              `now plus its time to live`],
            [`the entry is read`, `unchanged`, `now plus its time to live`],
          ])
          + p(`Three events, so three methods; each is handed what it could need`
            + ` and returns the new deadline. The two columns are two small`
            + ` classes. Counting from the last write is called`
            + ` ${t('expire after write')}; counting from the last use,`
            + ` ${t('expire after access')}, also known as sliding expiry.`)
          + fileBench({ stage: S, file: 'strategies/ExpiryPolicy.java', notes: [
            { lines: '9-9', text: `A new entry has no deadline yet, so there is`
              + ` nothing to hand over but the time and the time to live.` },
            { lines: '11-13', text: `An update and a read are also handed the`
              + ` deadline the entry has, so a policy can answer "leave it".` },
          ] })
          + flow(`The first column of the table is the behaviour the cache has had`
            + ` since step 1, now as a class:`)
          + fileBench({ stage: S, file: 'strategies/ExpireAfterWrite.java', notes: [
            { lines: '13-15', text: `A read changes nothing: step 5's behaviour,`
              + ` now with a name.` },
          ] })
          + flow(`The second column differs in its last method and nowhere else:`)
          + fileBench({ stage: S, file: 'strategies/ExpireAfterAccess.java', notes: [
            { lines: '13-15', text: `The one line that differs.` },
          ] })
          + predict({ id: 'p3-s6a',
            q: `At a read, the policy is handed the entry's time to live. The node`
              + ` so far holds only the DEADLINE. Where does the cache get the`
              + ` time to live from, ticks after the put that said it?`,
            keys: 'node|field|store|keep|ttl',
            a: `From the node, in a second field, ${k('ttl')}, written at the put.`
              + ` The deadline alone cannot be turned back into a time to live:`
              + ` it has been moved since.` })
          + flow(`The cache: two fields and a wider constructor; the read asks the`
            + ` policy; the write asks the policy.`)
          + between(5, 29, 47, 6, 31, 58, 'step 5: fields and constructors',
            'step 6: fields and constructors')
          + flow(`The read. An entry with no time to live skips the policy: it`
            + ` never expires, whatever the policy is.`)
          + between(5, 51, 58, 6, 62, 73, 'step 5: get', 'step 6: get')
          + flow(`The write. A put that names no time now uses the cache's`
            + ` default, so a session cache says "ten ticks" once and not at every`
            + ` put.`)
          + between(5, 85, 87, 6, 100, 102, 'step 5: put, no time given',
            'step 6: put, no time given')
          + between(5, 100, 111, 6, 115, 130, 'step 5: the end of put',
            'step 6: the end of put')
          + predict({ id: 'p3-s6b',
            q: `Under expire after access a read moves the deadline OUT. Does the`
              + ` read push a heap pair? What does a read cost?`,
            keys: 'no|nothing|constant|one field',
            a: `No pair. Step 4's rule was "push only when the deadline moved`
              + ` earlier", and a read only ever moves it later. The old pair goes`
              + ` stale; when it comes to the top the purge pairs the node again. A`
              + ` read writes one field and stays constant time.` })
          + predict({ id: 'p3-s6c',
            q: `Expire after access, ten ticks. ${k('s')} is put at tick ${g(0)}`
              + ` and read at tick ${g(8)} and tick ${g(16)}. Until when is it good`
              + ` after each read, and what does a read at tick ${g(26)} return?`,
            keys: '18|26|null',
            a: `After the first read, until ${g(18)}; after the second, until`
              + ` ${g(26)}. The read at tick ${g(26)} returns null: nobody used it`
              + ` for ten ticks.` })
          + stepRun(6, { from: 4, to: 11, caption: 'the rest of the same run' })
          + figPolicies
          + check({
            q: `Under expire after access, an entry that is read once every nine`
              + ` ticks with ten ticks to live is never removed by expiry. Is that`
              + ` a bug?`,
            a: `It is the policy: "idle for ten ticks" never becomes true. If the`
              + ` data behind it can change, that is a real risk, and the answer is`
              + ` a second, absolute limit counted from the write. This stage does`
              + ` not build one: it would be a third class behind the same`
              + ` interface, whose read answers the smaller of the two.` })
          + decisions({
            title: 'What the expiry policy has decided',
            rows: [
              [`Does an update restart the time?`, `Yes, under both policies.`,
                `step 4's run, case A`],
              [`Does a read restart it?`, `Only under expire after access.`,
                `step 6's run`],
              [`Which policy does a cache get if nobody says?`, `Expire after`
                + ` write.`, `step 6's run, the second line`],
              [`Does a read push a heap pair?`, `Never.`, `step 6's run: a`
                + ` thousand reads, one pair`],
            ],
            where: `The three events at more length, and a policy with both an`
              + ` idle and an absolute limit:`
              + ` ${c3('u20', 'tti', 'expiry counted from the last use')}.`,
          })
          + say(`The deadline is decided by an expiry policy asked at three`
            + ` events: created, updated, read. Expire after access differs from`
            + ` expire after write in one line. A read under it writes one field`
            + ` and pushes no pair: ${n('1000', S, R('s6.txt'))} reads left the`
            + ` heap with the one pair it had.`,
          { from: 'measured', stage: S, run: R('s6.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 5
    {
      id: 'builder', kind: 'mechanism', covers: ['K03'],
      short: 'Five arguments in a row',
      nofig: 'the step is one constructor call that compiles and is wrong, shown as'
        + ' a run beside the call that replaces it, and two code comparisons',
      question: 'What goes wrong when a constructor keeps growing?',
      parts: [
        { part: 'step7', title: 'Step 7: every option gets a name',
          html:
          p(`Step 1 added a third constructor argument, the clock. Step 6 added a`
            + ` fourth and a fifth. Step 6's cache has four constructors, and the`
            + ` widest takes a capacity, a rule, a clock, a time to live and an`
            + ` expiry policy, in that order. Two of the five are whole numbers.`)
          + predict({ id: 'p3-s7a',
            q: `A caller wants capacity ${g(3)} and ten ticks to live, and types`
              + ` ${k('new Cache<>(10, rule, clock, 3, policy)')}. What does the`
              + ` compiler say?`,
            keys: 'nothing|compiles|no error',
            a: `Nothing. An ${k('int')} fits where the ${k('long')} goes, and the`
              + ` other number is an ${k('int')} already. The cache it builds holds`
              + ` ten entries and kills each after three ticks.` })
          + stepRun(7, { from: 1, to: 3 })
          + p(`And a caller who wants only a clock must still pass a rule, because`
            + ` the clock is the third argument. Every new option makes both`
            + ` problems worse, and this cache will get more options in the units`
            + ` to come. The usual way out: one small object that holds every`
            + ` option under its NAME, each already set to a default that changes`
            + ` nothing, with one method per option. The cache is built from that`
            + ` object. It is called a ${t('builder')}.`)
          + predict({ id: 'p3-s7b',
            q: `One such object may be asked for two caches. If it held a rule`
              + ` OBJECT, say one ${k('LruPolicy')}, and gave it to both, what`
              + ` would the two caches share?`,
            keys: 'order|list|nodes|rule|same',
            a: `One order. A rule holds the list of one cache's nodes; two caches`
              + ` writing into one list would each evict the other's entries. So`
              + ` the object holds something that MAKES a rule, and each cache`
              + ` gets a new one.` })
          + fileBench({ stage: S, file: 'services/CacheBuilder.java', notes: [
            { lines: '19-23', text: `Every option with its neutral default: no`
              + ` capacity (nothing is ever evicted), least recently used, the`
              + ` machine's clock, no time to live, expire after write. The fields`
              + ` have no modifier: only ${k('Cache')}, in the same package, reads`
              + ` them.` },
            { lines: '25-28', text: `One method per option. Each returns`
              + ` ${k('this')}, so the calls chain.` },
            { lines: '34-37', text: `The rule is taken as something that MAKES a`
              + ` rule. A rule holds the order of one cache; a builder asked for`
              + ` two caches must not give both the same rule object.` },
            { lines: '39-43', text: `By name, through unit two's factory. The name`
              + ` is looked up once at this call, so a name nobody wrote is`
              + ` refused here and not later, inside ${k('build()')}.` },
            { lines: '54-65', text: `The two ways of saying "every entry gets this`
              + ` much time": each sets the default time to live and the policy`
              + ` together, so they cannot disagree.` },
            { lines: '67-70', text: `Any other policy, by object.` },
            { lines: '72-74', text: `The only way a cache is made from a`
              + ` builder.` },
          ] })
          + flow(`In the cache, the wide constructors go. One constructor is left`
            + ` that takes the cache builder; it has no modifier, so only the cache builder's`
            + ` package can call it. The constructors of unit one and unit two`
            + ` stay, with one line each: they fill in a builder.`)
          + between(6, 36, 58, 7, 34, 51, 'step 6: four constructors',
            'step 7: two kept, one for the cache builder')
          + predict({ id: 'p3-s7c',
            q: `${k('new Cache<>(2)')} is typed in every program written so far.`
              + ` After this step, which rule and which clock does that cache get,`
              + ` and does anything in it ever expire?`,
            keys: 'LRU|least|system|nothing|never|no',
            a: `Least recently used, the machine's clock, and nothing expires: the`
              + ` defaults of the cache builder, with only the capacity filled`
              + ` in. That is why the earlier entry files print what they`
              + ` printed.` })
          + stepRun(7, { from: 4, to: 11, caption: 'the rest of the same run' })
          + p(`Step 7's ${k('Cache')} and ${k('CacheBuilder')} are the files of`
            + ` the stage; a program compared them:`)
          + run({ stage: S, file: R('s7-same.txt'), by: 'lab/u03/run-all.sh' })
          + check({
            q: `The capacity check, "must be positive", stayed in the cache's`
              + ` constructor and did not move into ${k('capacity(int)')} of`
              + ` ${k('CacheBuilder')}. What would be lost if it moved?`,
            a: `Nothing a caller could see today: ${k('new Cache<>(0)')} goes`
              + ` through the cache builder either way. It stays because the cache is`
              + ` the thing that cannot work with a capacity of zero; the cache builder`
              + ` only carries options. A later unit adds a check on the cache builder`
              + ` for options that contradict EACH OTHER, which no single setter`
              + ` can see.` })
          + say(`The third constructor argument was the signal. Step 6's`
            + ` five-argument call compiled with two numbers swapped and built a`
            + ` cache of size ${n('4', S, R('s7.txt'))} where three was meant. A`
            + ` builder names every option and gives each a default that changes`
            + ` nothing; the two old constructors still work, in one line each.`,
          { from: 'measured', stage: S, run: R('s7.txt') }) },
      ],
    },

    // ------------------------------------------------------------------ 6
    {
      id: 'walk', kind: 'mechanism', covers: ['V3.03', 'V3.05', 'S6'],
      short: 'Eleven events, stepped',
      nofig: 'the stepper draws the nodes, their deadlines and the heap\'s pairs,'
        + ' frame by frame, from a recording',
      question: 'What do the nodes and the heap hold after each event?',
      parts: [
        p(`Say the cost of each method before you write it. These are read off`
          + ` the code of the stage; no run here timed them.`),
        table(['method', 'cost', 'why'], [
          [k('get'), `constant`, `${k('find')} is one map lookup and one`
            + ` comparison; the rule's ${k('onAccess')} is constant; under expire`
            + ` after access one field is written and the heap is not touched`],
          [k('put'), `constant, plus logarithmic when it pushes a pair`,
            `and before that the purge: at most sixteen pairs taken off the heap,`
            + ` each logarithmic in the number of pairs`],
          [k('sweep(maxWork)'), `${k('maxWork')} removals at most, each`
            + ` logarithmic`, `stale pairs it drops on the way are extra pops and`
            + ` are not counted against the bound`],
          [k('size()') + `, ` + k('keys()'), `as in unit two`, `they do not look`
            + ` at deadlines: they report what is held`],
        ]),
        p(`Now the finished cache, capacity three, least recently used, expire`
          + ` after write, through eleven events. Each box is a node with the`
          + ` tick at which it stops being live; under the boxes are the pairs`
          + ` the heap holds. Watch the pairs: twice one of them is stale.`),
        stepper({
          id: 'st-expiry',
          caption: 'Capacity three, eleven events. The clock moves only in the'
            + ' three frames that say so.',
          tracks: [{ label: 'LRU, expire after write', stage: S,
            rec: R('trace.json'), by: 'lab/u03/drivers/Trace.java' }],
          predicts: {
            3: { about: 'the clock moves to 10', keys: 'nothing|no',
              q: 'The clock is about to reach the deadline of a. What changes'
                + ' inside the cache when it does?',
              a: 'Nothing. The node stays, the pair stays. The cache does not run'
                + ' when the clock moves; it runs when it is called.' },
            5: { about: 'put a', keys: 'dropped|stale|stays|new',
              q: 'a left at the last frame, through the read, but its pair 10:a is'
                + ' still in the heap and is due. Now a is put again with no time'
                + ' to live. What does the purge at the start of this put do with'
                + ' the pair, and does the new a survive?',
              a: 'The pair comes to the top. Its node is not the node the map'
                + ' holds for a (the map holds none yet), so the pair is dropped.'
                + ' Then the new a is inserted. It never expires.' },
            8: { about: 'put d', keys: 'c|coldest',
              q: 'The cache is full and the clock is at 30. The pair 30:b is due,'
                + ' but b was written again at tick 10 and is good until 40. Who'
                + ' leaves: b, or the coldest entry?',
              a: 'The coldest entry, c. The purge finds the pair stale: the node'
                + ' says 40. It pushes a pair for 40 and removes nothing. Then the'
                + ' cache is still full, so the rule is asked.' },
            10: { about: 'put e', keys: 'b|expired|nobody|no one',
              q: 'Full again, the clock at 40, the pair 40:b at the top. Who'
                + ' leaves, and is the rule asked for a victim?',
              a: 'b leaves, by expiry: this time the pair is true. That frees a'
                + ' place, so the rule is not asked and no live entry is'
                + ' evicted.' },
          },
        }),
        check({
          q: `In the frame ${k('put b for 30 again')} the heap did not change,`
            + ` although the deadline of ${k('b')} did. Which line of ${k('put')}`
            + ` decided that?`,
          a: `The last one: a pair is pushed only if the new deadline is EARLIER`
            + ` than the one the node had. ${g(40)} is later than ${g(30)}, so the`
            + ` old pair is left to go stale, and the purge repaired it two frames`
            + ` later.` }),
        { part: 'others', title: 'Ways of timing that are not built here',
          html:
          p(`A heap is one answer to "who is due?". Two others come up in rounds.`
            + ` Neither is built on this cache; each is one class in the place of`
            + ` ${k('ExpiryHeap')}, and the cache's three lines that speak to it`
            + ` would not change.`)
          + table(['the way', 'in one line', 'what it gives up'], [
            [`a timer per key`, `schedule one task per entry that removes it at`
              + ` its deadline`, `a scheduled task per entry, each calling into the`
              + ` cache at a moment the cache did not choose; a deadline that moves must`
              + ` cancel and reschedule`],
            [c3('u38', 'beyond', 'a timer wheel'), `an array of buckets, one per`
              + ` slice of time; an entry sits in the bucket of its deadline and a`
              + ` hand advances`, `constant-time insert, but a deadline is only as`
              + ` exact as one slice, and a far deadline needs a second, coarser`
              + ` wheel`],
          ])
          + p(`Which of the three is cheapest at a given size is a measurement`
            + ` this page does not make.`) },
        say(`One recording shows all of it: a dead entry held until a read finds`
          + ` it, a stale pair dropped, a stale pair pushed again, and an expired`
          + ` entry leaving before a live one. Eleven events, one eviction, two`
          + ` expiries, and the heap empty at the end.`,
        { from: 'measured', stage: S, run: R('trace.txt') }),
      ],
    },

    // ------------------------------------------------------------------ 7
    {
      id: 'meet', kind: 'result', covers: ['F01', 'F02', 'K03'],
      short: 'Expiry meets the rule',
      nofig: 'the section is one run in five blocks; the stepper above draws the'
        + ' same meetings frame by frame',
      question: 'Does expiry hold against every rule, LFU\'s counts and its own heap?',
      parts: [
        p(`Expiry was added to a cache that already had a pluggable rule with`
          + ` four values. The steps showed each piece under one rule. A concern`
          + ` is only stacked when it holds against every value of the concerns`
          + ` under it, so each meeting is forced here, on the finished cache.`),
        predict({ id: 'p3-meet1',
          q: `An expired entry is read. The cache answers null. Under CLOCK, a read`
            + ` sets the node's bit; under LFU, it raises the count. Does either`
            + ` happen for this read? What is the rule told?`,
          keys: 'onRemove|no|neither',
          a: `Neither. ${k('find')} runs before ${k('onAccess')}, and for a dead`
            + ` node it tells the rule ${k('onRemove')} and nothing else. The same`
            + ` under all four rules: the cache, not the rule, knows about time.` }),
        predict({ id: 'p3-meet2',
          q: `Under LFU an entry earns a count of five, expires, and is put again.`
            + ` What is its count, and can it be the next to leave?`,
          keys: '1|one|yes',
          a: `One. The put went through ${k('find')}, the dead node left, and the`
            + ` new value arrived as a new node. It can be the next to leave, like`
            + ` any new entry under LFU.` }),
        run({ stage: S, file: R('interactions.txt'),
          by: 'lab/u03/drivers/Interactions.java' }),
        check({
          q: `The first two blocks print the same line four times. Why is that`
            + ` the result worth having?`,
          a: `Because it says expiry never looks inside a rule and no rule knows`
            + ` about time. The cache speaks to the rule in the four sentences of`
            + ` unit two, and an expiry is one of them: "this node has left". No`
            + ` rule file changed in this stage.` }),
        p(`What this run does not show: two callers at the same moment. A read`
          + ` under expire after access writes a field of the node, and two reads`
          + ` doing that at once is the next unit's subject.`),
      ],
    },

    // ------------------------------------------------------------------ 8
    {
      id: 'result', kind: 'result', covers: ['K03', 'V3.01', 'V3.02', 'V3.03'],
      short: 'The stage\'s files',
      nofig: 'the section is the finished files themselves, each shown whole with'
        + ' its notes; the drawings of what they hold are in the steps above',
      question: 'What do you hand over?',
      parts: [
        p(`Step 7 is the product. In the folders a reviewer expects it is three`
          + ` new files in ${k('models/')}, three in ${k('strategies/')}, one in`
          + ` ${k('services/')} and one new entry file, with changes to`
          + ` ${k('Node')}, ${k('Audit')}, ${k('Cache')} and ${k('Main')}. No rule`
          + ` file and not ${k('NodeList')} changed. Typed in this order: the`
          + ` models, the expiry policy and its two classes, the cache builder, the`
          + ` cache, the entry files. Every line came out of a step above, except`
          + ` the lines for the sheet, which the next section explains.`),
        defend({
          lead: ` Eight things have been decided. Say each one aloud, with its`
            + ` reason, as you would to someone who asked "why?":`,
          items: [
            `Why the node stores the deadline and not only the time to live.`,
            `Why the clock is handed in.`,
            `Why an expired entry is removed by the read that finds it.`,
            `Why a put on an expired key is an insert.`,
            `Why the purge is at the start of a put, and why it is bounded.`,
            `Why a stale pair is left in the heap and checked at the top.`,
            `Why a read never pushes a pair.`,
            `Why the third constructor argument brought a builder.`,
          ],
        }),
        fileBench({ stage: S, file: 'models/Node.java', notes: [
          { lines: '15-16', text: `Step 6's time to live and step 1's deadline.`
            + ` The defaults, zero and the largest number, are "never expires":`
            + ` a node made by a cache that knows nothing of expiry behaves as`
            + ` before.` },
        ] }),
        flow(`The clock, and the one a test moves:`),
        fileBench({ stage: S, file: 'models/Clock.java', notes: [
          { lines: '7-11', text: `Step 1.` },
        ] }),
        flow(`Its second implementation lives beside it, so a demo can use it`
          + ` without reaching into a test folder:`),
        fileBench({ stage: S, file: 'models/ManualClock.java', notes: [
          { lines: '6-16', text: `Step 1.` },
        ] }),
        flow(`The heap of deadlines:`),
        fileBench({ stage: S, file: 'models/ExpiryHeap.java', notes: [
          { lines: '12-31', text: `Step 3: push a pair; hand out the top if it is`
            + ` due.` },
        ] }),
        flow(`The copy of the inside that the sheet reads grows by three fields.`),
        fileBench({ stage: S, file: 'models/Audit.java', notes: [
          { lines: '17-21', text: `For the new rule of the sheet: the time, each`
            + ` live entry's deadline, and the earliest pair each key has in the`
            + ` heap.` },
        ] }),
        flow(`The models are ready. The expiry policy next, then its two classes.`),
        fileBench({ stage: S, file: 'strategies/ExpiryPolicy.java', notes: [
          { lines: '8-14', text: `Step 6: three events, each answers with a`
            + ` deadline.` },
        ] }),
        flow(`The policy a cache gets when nobody chooses one:`),
        fileBench({ stage: S, file: 'strategies/ExpireAfterWrite.java', notes: [
          { lines: '4-16', text: `Step 6: the default.` },
        ] }),
        flow(`And the one a caller asks for by name on the cache builder:`),
        fileBench({ stage: S, file: 'strategies/ExpireAfterAccess.java', notes: [
          { lines: '4-16', text: `Step 6: a read starts the time again.` },
        ] }),
        flow(`The cache builder is typed before the cache, because the cache's`
          + ` constructors are written against it.`),
        fileBench({ stage: S, file: 'services/CacheBuilder.java', notes: [
          { lines: '18-75', text: `Step 7.` },
        ] }),
        flow(`The cache. Its changed lines are marked from the recorded diff`
          + ` against unit two's stage; click a changed line to see what stood`
          + ` there.`),
        fileBench({ stage: S, file: 'services/Cache.java', notes: [
          { lines: '21-24', text: `Step 1 and step 3.` },
          { lines: '29-32', text: `Step 1, step 6 and step 3: the clock, the`
            + ` default time and the policy, the heap.` },
          { lines: '34-40', text: `Step 7: the constructors of unit one and unit`
            + ` two, one line each.` },
          { lines: '42-51', text: `Step 7: built from the cache builder.` },
          { lines: '56-56', text: `Step 2.` },
          { lines: '59-62', text: `Step 6: the read asks the policy.` },
          { lines: '83-89', text: `Step 2: the one place that says "is it`
            + ` live?"` },
          { lines: '93-95', text: `Unit two's ${k('put')}: the cache's default`
            + ` time, which is "none" unless the cache builder said otherwise.` },
          { lines: '101-102', text: `Step 3, then step 2: purge, then look the`
            + ` key up.` },
          { lines: '108-108', text: `Step 4: the deadline the node had.` },
          { lines: '112-114', text: `Step 6.` },
          { lines: '117-119', text: `Step 6.` },
          { lines: '123-123', text: `Step 4: push only when it moved earlier.` },
          { lines: '130-132', text: `Step 5.` },
          { lines: '134-154', text: `Step 3 and step 4: the purge, and the two`
            + ` checks on a pair.` },
          { lines: '178-184', text: `For the sheet: the three new fields of the`
            + ` audit are filled here.` },
        ] }),
        flow(`The entry file of this concern: the lazy check, the purge, the`
          + ` sweep, a moved deadline, the second policy, the neutral default.`),
        fileBench({ stage: S, file: 'ExpiryMain.java', notes: [
          { lines: '11-13', text: `A builder, a clock moved by hand.` },
          { lines: '15-24', text: `Step 1's run, on the product.` },
          { lines: '26-31', text: `Step 3's: the dead entry leaves, not a live`
            + ` one.` },
          { lines: '33-36', text: `Step 5's.` },
          { lines: '38-44', text: `Step 4's case A.` },
          { lines: '46-57', text: `Step 6's.` },
          { lines: '59-64', text: `No time given: it never expires.` },
        ] }),
        flow(`Run, it prints six blocks, one for each thing this unit added to`
          + ` what a caller can see:`),
        run({ stage: S, file: R('expiry.txt'), by: 'ExpiryMain.java' }),
        flow(`${k('Main')} gains a requirement and four lines of ledger. Its`
          + ` demonstration is not touched.`),
        fileBench({ stage: S, file: 'Main.java', notes: [
          { lines: '16-17', text: `Requirement seven: this unit.` },
          { lines: '27-28', text: `The ledger: the clock and the heap, marked as`
            + ` added in stage three.` },
          { lines: '31-31', text: `The cache builder.` },
          { lines: '36-36', text: `The expiry policy and its two classes.` },
        ] }),
        p(`${k('Main')} still builds its cache with ${k('new Cache<>(2)')}, and`
          + ` ${k('RulesMain')}, the entry file of unit two, was not edited at all.`
          + ` They are the test of the neutral defaults: with no time to live`
          + ` given, the stage prints what the stages before it printed.`),
        run({ stage: S, file: R('main.txt'), by: 'Main.java' }),
        flow(`And the entry file of unit two, compared with what it printed in`
          + ` unit two's stage:`),
        run({ stage: S, file: R('rules.txt'), by: 'RulesMain.java' }),
        pointedAt(S, [
          { file: 'RulesMain.java', why: 'the entry file of unit two, not edited' },
          { file: 'models/NodeList.java', why: 'the list, as unit two left it' },
          { file: 'strategies/EvictionPolicy.java', why: 'the four methods of the'
            + ' rule, untouched' },
          { file: 'strategies/LruPolicy.java', why: 'untouched' },
          { file: 'strategies/FifoPolicy.java', why: 'untouched' },
          { file: 'strategies/LfuPolicy.java', why: 'untouched' },
          { file: 'strategies/ClockPolicy.java', why: 'untouched' },
          { file: 'strategies/Policies.java', why: 'untouched; the cache builder'
            + ' calls it for a rule by name' },
        ]),
      ],
    },

    // ------------------------------------------------------------------ 9
    {
      id: 'sheet', kind: 'result', covers: ['K03', 'F01', 'F02'],
      short: 'The sheet, grown',
      nofig: 'the section is three runs and the files that made them; the heap and'
        + ' its pairs are drawn in the section on the dead that nobody reads',
      question: 'What can go wrong between the node and the heap, and what catches it?',
      parts: [
        p(`The sheet has two rules so far. ${k('I1')}: the map and the rule hold`
          + ` the same keys. ${k('I2')}: never more entries than the capacity.`
          + ` Expiry adds two. ${k('I3')}: every live entry that expires has a`
          + ` heap pair no later than its deadline. ${k('I4')}: no expired entry`
          + ` is ever returned.`),
        p(`${k('I3')} is the promise step 4 leaned on. The purge may be woken`
          + ` early, by a stale pair, and that is harmless. It must never be woken`
          + ` LATE: an entry whose earliest pair is after its deadline is dead and`
          + ` invisible to the purge.`),
        { part: 'wrong', title: 'A wrong version: a pair when the entry is created, and never again',
          html:
          p(`A design someone would write: "an entry gets its pair when it is`
            + ` created; an update only changes the node". It is step 4's rule`
            + ` with the comparison left out, and it looks tidier.`)
          + diffBench({
            broken: { stage: S, file: 'lab/u03/wrong/Cache.java', from: 107, to: 123,
              label: 'wrong: paired once, at creation' },
            fixed: { stage: S, file: 'services/Cache.java', from: 107, to: 124,
              label: 'the finished put' } })
          + predict({ id: 'p3-wrong',
            q: `Capacity ${g(2)}, the wrong version: put ${k('x')} for ${g(100)}`
              + ` ticks, put ${k('y')}, then put ${k('x')} again for ${g(5)}. Five`
              + ` ticks pass. Put ${k('z')}. Which pair does the heap hold, and`
              + ` who leaves?`,
            keys: '100|y',
            a: `One pair, for tick ${g(100)}. At tick ${g(5)} nothing is due, so`
              + ` the purge removes nothing; the cache is full; the rule's coldest`
              + ` entry, ${k('y')}, is evicted. ${k('x')} is dead and stays.` })
          + run({ stage: S, file: R('wrong.txt'),
            by: 'lab/u03/drivers/WrongRun.java' })
          + check({
            q: `The wrong version never returns an expired value: ${k('find')}`
              + ` still catches ${k('x')} on a read. So what exactly is the`
              + ` harm?`,
            a: `Step 3's harm, back again: a live entry evicted while a dead one`
              + ` holds a place, and dead entries that a sweep cannot see until`
              + ` their OLD deadline. No answer is ever wrong, which is why only`
              + ` the sheet shows it, at the update, before anything else has`
              + ` gone wrong.` }) },

        { part: 'oracle', title: 'The sheet and the oracle, with a clock',
          html:
          fileBench({ stage: S, file: 'lab/oracle/Invariants.java', notes: [
            { lines: '35-43', text: `${k('I3')}, read from one audit: for every`
              + ` entry that has a deadline, the earliest pair the heap holds for`
              + ` its key must exist and must not be later than the deadline.` },
          ] })
          + flow(`The oracle's second run, the one with every concern switched on,`
            + ` now builds its cache through the cache builder with a clock moved by`
            + ` hand, puts one entry in four with a time to live, and has two new`
            + ` operations: the clock moves, and a sweep.`)
          + fileBench({ stage: S, file: 'lab/oracle/RandomOps.java', notes: [
            { lines: '69-102', text: `The first run, untouched since unit one: the`
              + ` plain ${k('new Cache<>(CAPACITY)')} against a`
              + ` ${k('LinkedHashMap')}. It passing here is the check that expiry,`
              + ` left at its default, changes nothing.` },
            { lines: '113-117', text: `New: built by the cache builder, with a manual`
              + ` clock.` },
            { lines: '135-136', text: `New: one put in four has a time to live`
              + ` of one to twenty ticks.` },
            { lines: '144-151', text: `New: the clock moves; a sweep with a small`
              + ` bound.` },
          ] })
          + flow(`Six seeds, three thousand operations each, on both runs, the`
            + ` sheet read after every one:`)
          + run({ stage: S, file: R('oracle.txt'),
            by: 'lab/oracle/RandomOps.java' })
          + p(`${k('I4')} cannot be read off one audit: it is about what a`
            + ` ${k('get')} RETURNED. The oracle's model knows the last value`
            + ` written for each key and no deadlines, so it does not check`
            + ` ${k('I4')}. This stage's lab has a program that does: its model`
            + ` keeps each key's deadline, under both policies, and counts how`
            + ` often a dead key was asked for.`)
          + run({ stage: S, file: R('never-returned.txt'),
            by: 'lab/u03/drivers/NeverReturned.java' })
          + p(`What these runs do not show: that an entry is ever returned when`
            + ` it SHOULD be. A cache that answered null to everything would pass`
            + ` ${k('I4')}. That side is checked on small cases by the steps and`
            + ` by the grader below, and for the core by the oracle's first`
            + ` run.`) },
      ],
    },

    // ------------------------------------------------------------------ 10
    {
      id: 'names', kind: 'result', covers: ['K03'],
      short: 'Patterns and principles',
      nofig: 'a table of names against code already drawn above',
      question: 'Which patterns and principles does this stage use?',
      parts: [
        p(`"Which patterns did you use, and why?" Each name below has code behind`
          + ` it in this stage, and each was built before it was named.`),
        table(['name', 'where in the code', 'the line to say', 'what it bought here',
          'where it would be wrong'], [
          [`Builder`,
            `${k('CacheBuilder')}; ${k('Cache(CacheBuilder)')}`,
            `"The third constructor argument was the signal. Every option has a`
            + ` name and a default that changes nothing."`,
            `five positional arguments, two of them numbers that compiled when`
            + ` swapped and gave size ${n('4', S, R('s7.txt'))} for a capacity of`
            + ` three, became named calls; four constructors became three`,
            `two arguments. Units one and two had one and two, and a builder`
            + ` there would have been ceremony`],
          [`Strategy, a second time`,
            `${k('ExpiryPolicy')}, ${k('ExpireAfterWrite')},`
            + ` ${k('ExpireAfterAccess')}; ${k('Cache.expiry')}`,
            `"When the deadline moves is a strategy asked at three events:`
            + ` created, updated, read."`,
            `the second policy is one class of sixteen lines that differs from`
            + ` the first in one; the cache has no ${k('if')} on a mode`,
            `if only one policy were ever asked for. An interface with one`
            + ` implementation is a guess; here the second value is in a brief`],
          [`Dependency injection, and dependency inversion`,
            `${k('Clock')}; ${k('CacheBuilder.clock')}`,
            `"The cache depends on an interface that tells the time, not on the`
            + ` system clock. That is why every test here moves time by hand."`,
            `no run in this unit waits: a million ticks pass in step 1's run in`
            + ` one call`,
            `injecting things that have one sensible value and no test need.`
            + ` The map inside the cache is not injected`],
          [`Neutral default (null object)`,
            `${k('NO_TTL')}, ${k('Node.expiresAt')} starting at the largest`
            + ` number, ${k('Clock.SYSTEM')}, the cache builder's fields`,
            `"No time to live is not a special case. It is a deadline that never`
            + ` comes, so there is one code path."`,
            `${k('Main')} and ${k('RulesMain')} print what they printed in the`
            + ` stages before, byte for byte`,
            `when "nothing" must be told apart from "the default": a caller who`
            + ` needs to know whether a time was set cannot ask`],
          [`Single responsibility`,
            `${k('ExpiryHeap')} orders deadlines; ${k('ExpiryPolicy')} decides`
            + ` them; ${k('Cache')} is the only one that removes an entry`,
            `"The heap knows nothing about the map, and the policy nothing about`
            + ` the heap. The cache coordinates."`,
            `the wrong version of this page is wrong in one line of`
            + ` ${k('Cache')}, and the heap and policy files are the same in`
            + ` both`,
            `split further: a class per exit path would scatter the two lines`
            + ` "out of the map, tell the rule" that must stay together`],
          [`Open/closed principle`,
            `${k('strategies/')}: the four rule files and ${k('Policies')}`,
            `"Expiry was added without opening a single rule. The cache tells a`
            + ` rule that a node left; why it left is not the rule's business."`,
            `the recorded diff of this stage lists no rule file`,
            `claimed for ${k('Cache')} itself: it changed in every method that`
            + ` reads or writes. The cache is where concerns meet`],
        ]),
        p(`One technique here has a name that is not a design pattern:`
          + ` ${t('lazy deletion')}. A structure that cannot cheaply remove from`
          + ` its middle leaves the dead item in place and skips it when it`
          + ` surfaces. The heap's stale pairs are that, and so is lazy expiry`
          + ` itself.`),
        p(`Three names an interviewer may offer that this code does NOT have.`
          + ` Decorator: expiry is not a wrapper around the cache. A wrapper`
          + ` could hide a dead entry from a read, but it could not make the dead`
          + ` leave before a live victim, because the eviction happens inside.`
          + ` Observer: nobody is told that an entry expired; listeners come in a`
          + ` later unit. Singleton: the clock is an object handed in, not a`
          + ` global one, and ${k('Clock.SYSTEM')} is only a default.`),
      ],
    },

    // ------------------------------------------------------------------ 11
    {
      id: 'rebuild', kind: 'practice', covers: ['K03', 'V3.01', 'V3.02', 'V3.03'],
      short: 'Rebuild it, then absorb an average',
      nofig: 'two drills: the reader produces the code, so nothing is drawn for them',
      question: 'Can you put expiry into your own cache, and then add an aggregate?',
      parts: [
        ladder([
          { name: 'Read', text: ' the seven steps above, each with its run.' },
          { name: 'Fill in', text: ' the seven lines that carry the unit.' },
          { name: 'Cold', text: ' expiry on unit two\'s stage; then an average'
            + ' over the live entries in ten minutes.' },
        ]),
        p(`First the lines that carry the unit. Seven are blank: the test in`
          + ` ${k('find')}, the two calls that open ${k('put')}, the two lines`
          + ` about the earlier deadline, and the two checks on a pair.`),
        completion({ stage: S, file: 'services/Cache.java', from: 79, to: 154,
          blank: [85, 101, 102, 108, 123, 141, 145],
          hint: 'Live means the deadline is after now. Purge, then find. Push only'
            + ' if earlier. Same node? Really due?' }),
        p(`Then the rebuild. A follow-up reaches this stage; a round does not open`
          + ` here. So you start from unit two's stage, not from an empty folder:`
          + ` copy ${k('prep/code/stages/stage-02-rules')} (its ${k('models/')},`
          + ` ${k('services/')}, ${k('strategies/')} and the two entry files) into`
          + ` ${k('prep/drills/u03')} and grow it. The path is the one you read:`),
        steps([
          `${k('Node.expiresAt')}; ${k('models/Clock')} and ${k('ManualClock')};`
            + ` ${k('put(key, value, ttl)')}; the check in ${k('get')}. Run`
            + ` ${k('Main')}: it must print what it printed.`,
          `${k('find')}, used by ${k('get')} and ${k('put')}. Say why a put on a`
            + ` dead key is an insert.`,
          `${k('models/ExpiryHeap')}: say the cost of ${k('add')} and of`
            + ` ${k('pollDue')} before typing them. The purge at the start of`
            + ` ${k('put')}, bounded.`,
          `The two checks on a pair, and "push only if earlier". Say the three`
            + ` ways a pair goes stale.`,
          `${k('sweep(maxWork)')}.`,
          `${k('Node.ttl')}; ${k('strategies/ExpiryPolicy')} and its two classes;`
            + ` the read asks the policy.`,
          `${k('services/CacheBuilder')}; the two old constructors in one line`
            + ` each.`,
        ]),
        cold({
          minutes: 30, stage: S, grader: 'lab/u03/drill/grade.sh',
          prompt: `Starting from a copy of unit two's stage in`
            + ` ${k('prep/drills/u03')}: add a time to live per entry, expiry`
            + ` counted from the write or from the last use, a sweep, and a`
            + ` builder. No notes, no page.`,
          print: [
            'You have a working cache with a pluggable eviction rule:'
              + ' services/Cache, models/, strategies/.',
            'put(key, value, ttl): the entry is not returned from the tick'
              + ' now + ttl on. Cache.NO_TTL (0) means it never expires. put(key,'
              + ' value) keeps working.',
            'The time comes from a models.Clock handed in; models.ManualClock has'
              + ' advance(ticks).',
            'An expired entry is never returned, never promoted, and leaves a'
              + ' full cache before any live entry does. Put again, it is a new'
              + ' entry.',
            'sweep(maxWork) removes expired entries, at most maxWork, and returns'
              + ' how many.',
            'services.CacheBuilder: capacity(n), policy(name), clock(c),'
              + ' expireAfterWrite(ttl), expireAfterAccess(ttl), build(). With'
              + ' no capacity nothing is evicted.',
            'expireAfterAccess: every read starts the time again.',
            'new Cache(capacity) and new Cache(capacity, rule) still work and'
              + ' behave as before.',
            'get stays constant time. A put may do a bounded amount of clearing.',
          ],
        }),
        p(`Run the grader from this stage's folder,`
          + ` ${k('prep/code/stages/stage-03-expiry')}. It reads your folder`
          + ` through the cache builder, the two older constructors, ${k('get')},`
          + ` ${k('put')}, ${k('size')}, ${k('keys')} and ${k('sweep')} only, with`
          + ` a clock it moves by hand. This is what it prints for the finished`
          + ` files of this stage:`),
        run({ stage: S, file: R('grade-reference.txt'),
          by: 'lab/u03/drill/grade.sh' }),
        p(`It cannot see how you found the dead: a put that walks the whole map`
          + ` looking for expired entries passes every check. That part you check`
          + ` yourself: no loop over the map in ${k('get')} or ${k('put')}, and a`
          + ` bound on the purge.`),
        { part: 'absorb', title: 'Ten minutes: an average over the live entries',
          html:
          p(`The round's version of this unit is one sentence, late, with the`
            + ` clock running: "the values are numbers; add ${k('getAverage()')},`
            + ` the average of the entries that are alive". Do it on your rebuilt`
            + ` stage, or on a copy of this stage's files.`)
          + say(`An aggregate over the live entries, an average or a sum, correct`
            + ` across expiry and eviction, is asked on top of an LRU cache with a`
            + ` time to live in Confluent rounds in the newer question-bank`
            + ` rows.`, { from: 'sourced', source: 'research/DELTA.md' })
          + cold({
            minutes: 10, stage: S, grader: 'lab/u03/drill/absorb.sh',
            prompt: `Add ${k('double getAverage()')} to ${k('services/Cache')} in`
              + ` ${k('prep/drills/u03')}. Before you type, say aloud every place`
              + ` where an entry enters, changes or leaves the cache.`,
            print: [
              'The values are numbers. Add double getAverage() to the cache: the'
                + ' average of the values of the entries that are alive.',
              'An evicted entry is not counted. An expired entry is not counted,'
                + ' even if nobody has read it since it expired.',
              'An update counts the new value and not the old.',
              'An empty cache averages 0.',
              'Say its cost. Can it be constant time?',
            ],
          })
          + p(`Before you start, the grader says this about the stage as it`
            + ` stands, with no such method in it. The compiler's source lines are`
            + ` left in; the last line is the lab's own and records that the`
            + ` grader did refuse.`)
          + run({ stage: S, file: R('absorb-before.txt'),
            by: 'lab/u03/drill/absorb.sh' })
          + p(`And this about a reference answer, which is in the stage's lab`
            + ` (${k('lab/u03/drill/reference')}) and not on this page:`)
          + run({ stage: S, file: R('absorb-reference.txt'),
            by: 'lab/u03/drill/absorb.sh' })
          + check({
            q: `AFTER your attempt: how many places did you touch to keep a`
              + ` running sum right, and what does that number tell you about the`
              + ` cache?`,
            a: `Five, if you kept a sum: an insert adds, an update adjusts, and`
              + ` an entry LEAVES in three separate places, the eviction in`
              + ` ${k('put')}, ${k('find')} and the purge. Miss one and the`
              + ` average drifts without any error. The reference answer keeps a`
              + ` sum, clears everything that is due at the start of`
              + ` ${k('getAverage()')}, and divides: constant time apart from that`
              + ` clearing. Walking the map and skipping the dead is the simpler`
              + ` answer and passes too, at a cost that grows with the cache.`
              + ` Three exits that each need the same extra line is the thing to`
              + ` say aloud: a later unit gives every exit one door.` }) },
      ],
    },
  ],

  card: {
    one: 'The node carries its deadline. A lookup checks it first; a write first'
      + ' clears what the heap says is due; a pair in the heap is checked against'
      + ' its node before it is believed.',
    say: '"Expiry is lazy on a read, a bounded heap purge on a write, and a sweep'
      + ' by a call. The clock is injected. Heap pairs go stale and are checked at'
      + ' the top. When the deadline moves is an expiry policy, and the options'
      + ' are named in a builder."',
    carries: 'find, the purge at the start of a write, and the cache builder are in'
      + ' every later stage. No rule file changed, and none will for expiry.',
    reverses: 'Unit two took the rule as a constructor argument. From here on a'
      + ' new option is a method on the cache builder; the two old constructors stay'
      + ' and are never widened.',
  },
};
